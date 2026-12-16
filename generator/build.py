import sys, os, json, csv, shutil
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import topology as T
from validate import validate

CHUNK = 70   # endpoints per script (device + link lines = 140)


def w(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", newline="\n") as f:
        f.write(text)


def js(s):
    return json.dumps(s)


def main():
    t = T.build()
    errs, info = validate(t)
    print(info)
    if errs:
        print("VALIDATION FAILED"); [print(" -", e) for e in errs]; sys.exit(1)
    print("ALL CHECKS PASSED")
    S = os.path.join(ROOT, "scripts"); C = os.path.join(ROOT, "configs"); I = os.path.join(ROOT, "inventory")
    for d in (S, C):
        shutil.rmtree(d, ignore_errors=True)
    D = t.devices
    infra = [d for d in D.values() if d["kind"] in ("router", "core", "dist", "access")]
    infra += [d for d in D.values() if d["kind"] == "srv"]
    w(os.path.join(S, "01_infra_devices.js"),
      "".join("addDevice(%s, %s, %d, %d);\n" % (js(d["name"]), js(d["model"]), d["x"], d["y"]) for d in infra))
    ep_names = set(d["name"] for d in D.values() if d["kind"] in ("pc", "led", "tel"))
    infra_links = [l for l in t.links if l[0] not in ep_names and l[2] not in ep_names]
    ep_links = [l for l in t.links if l not in infra_links]
    L = lambda l: "addLink(%s, %s, %s, %s, %s);\n" % tuple(js(x) for x in l)
    w(os.path.join(S, "02_infra_links.js"), "".join(L(l) for l in infra_links))
    eps = [d for d in D.values() if d["name"] in ep_names]
    link_of = {}
    for l in ep_links:
        link_of[l[2] if l[2] in ep_names else l[0]] = l
    idx = 0
    manifest = []
    for i in range(0, len(eps), CHUNK):
        part = eps[i:i + CHUNK]
        name = "03_ep_%02d.js" % idx
        txt = "".join("addDevice(%s, %s, %d, %d);\n" % (js(d["name"]), js(d["model"]), d["x"], d["y"]) for d in part)
        txt += "".join(L(link_of[d["name"]]) for d in part)
        w(os.path.join(S, name), txt); manifest.append(name); idx += 1
    # configs
    cfgs = {}
    for n in t.sw:
        cfgs[n] = T.cfg_switch(t, n)
    cfgs["R-EDGE"] = T.cfg_router()
    for n, c in cfgs.items():
        w(os.path.join(C, n + ".txt"), c)
    groups = [("10_cfg_core_router.js", ["R-EDGE", "CORE-MLS"]),
              ("11_cfg_gf.js", [n for n in t.sw if n.startswith("GF-")]),
              ("12_cfg_f1.js", [n for n in t.sw if n.startswith("F1-")]),
              ("13_cfg_f2.js", [n for n in t.sw if n.startswith("F2-")])]
    for fn, names in groups:
        w(os.path.join(S, fn), "".join("configureIosDevice(%s, %s);\n" % (js(n), js(cfgs[n])) for n in names))
    # hosts
    w(os.path.join(S, "20_hosts_ip.js"),
      "configurePcIp(\"F1-IT-SRV\", false, \"10.10.90.10\", \"255.255.255.0\", \"10.10.90.1\");\n"
      "configurePcIp(\"F2-IT-SRV\", false, \"10.10.90.11\", \"255.255.255.0\", \"10.10.90.1\");\n")
    hosts = [d["name"] for d in eps if d["kind"] in ("pc", "led")]
    for k in range(0, len(hosts), 150):
        w(os.path.join(S, "21_dhcp_%02d.js" % (k // 150)),
          "".join("configurePcIp(%s, true);\n" % js(n) for n in hosts[k:k + 150]))
    # hardening
    hard = {n: T.cfg_harden(t, n) for n in list(t.sw) + ["R-EDGE"]}
    for fn, names in groups:
        w(os.path.join(S, fn.replace("1", "3", 1) if False else "30_harden_" + fn.split("_", 2)[2]),
          "".join("configureIosDevice(%s, %s);\n" % (js(n), js(hard[n])) for n in names))
    # inventory
    os.makedirs(I, exist_ok=True)
    with open(os.path.join(I, "devices.csv"), "w", newline="") as f:
        cw = csv.writer(f); cw.writerow(["name", "model", "kind", "x", "y"])
        for d in D.values():
            cw.writerow([d["name"], d["model"], d["kind"], d["x"], d["y"]])
    with open(os.path.join(I, "links.csv"), "w", newline="") as f:
        cw = csv.writer(f); cw.writerow(["a", "port_a", "b", "port_b", "cable"]); cw.writerows(t.links)
    with open(os.path.join(I, "ip_plan.csv"), "w", newline="") as f:
        cw = csv.writer(f); cw.writerow(["vlan", "name", "subnet", "gateway"])
        for v, n in T.VLANS.items():
            cw.writerow([v, n, "10.10.%d.0/24" % v, "10.10.%d.1" % v])
    print("generated:", sorted(os.listdir(S)))


if __name__ == "__main__":
    main()

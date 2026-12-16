import sys, os, collections
sys.path.insert(0, os.path.dirname(__file__))
import topology as T


def validate(t):
    errs = []
    chk = lambda c, m: errs.append(m) if not c else None
    D = t.devices
    kinds = collections.Counter(d["kind"] for d in D.values())
    models = collections.Counter(d["model"] for d in D.values())
    chk(kinds["pc"] == 449, "PCs %d != 449" % kinds["pc"])
    chk(kinds["tel"] == 29, "phones %d != 29" % kinds["tel"])
    chk(kinds["led"] == 37, "LEDs %d != 37" % kinds["led"])
    chk(kinds["srv"] == 2, "servers")
    chk(models["2811"] == 1, "2811 count")
    chk(models["3560-24PS"] == 6, "3560 count %d" % models["3560-24PS"])
    chk(models["2960-24TT"] == 29, "2960 count %d" % models["2960-24TT"])
    chk(len(D) == 553, "devices %d != 553" % len(D))
    chk(len(t.links) == 553, "links %d != 553" % len(t.links))
    # ports valid
    for a, pa, b, pb, c in t.links:
        for d, p in ((a, pa), (b, pb)):
            m = D[d]["model"]
            if m in ("2960-24TT", "3560-24PS"):
                ok = (p.startswith("FastEthernet0/") and 1 <= int(p.split("/")[1]) <= 24) or p in ("GigabitEthernet0/1", "GigabitEthernet0/2")
            elif m == "2811":
                ok = p in ("FastEthernet0/0", "FastEthernet0/1")
            else:
                ok = True
            chk(ok, "bad port %s %s" % (d, p))
        chk(c in ("straight", "cross"), "cable")
    # vlan sanity
    for n, s in t.sw.items():
        for p, (v, ep) in s["access"].items():
            k = D[ep]["kind"]
            chk(v in T.VLANS, "vlan %s" % v)
            if k == "tel":
                chk(v == 50 and D[n]["model"] == "3560-24PS", "phone on %s" % n)
    mg = [s["mgmt"] for s in t.sw.values()]
    chk(len(mg) == len(set(mg)), "mgmt IP duplicates")
    chk(len(t.sw) == 35, "switch count")
    # coordinates
    xs = [d["x"] for d in D.values()]; ys = [d["y"] for d in D.values()]
    return errs, dict(counts=dict(kinds), models=dict(models), links=len(t.links), maxx=max(xs), maxy=max(ys), minx=min(xs))


if __name__ == "__main__":
    t = T.build()
    e, info = validate(t)
    print(info)
    if e:
        print("FAILED:"); [print(" -", x) for x in e]; sys.exit(1)
    print("ALL CHECKS PASSED")

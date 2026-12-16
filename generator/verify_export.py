"""Verify a PTBuilder exported .js file against inventory CSVs."""
import sys, re, csv, os, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_csv(rel):
    with open(os.path.join(ROOT, rel), newline="") as f:
        return list(csv.DictReader(f))


def main(exp_path):
    txt = open(exp_path, encoding="utf-8", errors="replace").read()
    devs = {}
    for m in re.finditer(r'addDevice\("([^"]+)",\s*"([^"]+)",\s*(-?\d+),\s*(-?\d+)\);', txt):
        name, model = m.group(1), m.group(2)
        if "Power Distribution" in model:
            continue
        devs[name] = model

    links = set()
    for m in re.finditer(r'addLink\("([^"]+)",\s*"([^"]+)",\s*"([^"]+)",\s*"([^"]+)",\s*"([^"]+)"\);', txt):
        a, pa, b, pb, c = m.groups()
        links.add(tuple(sorted([(a, pa), (b, pb)])))

    ios = {}
    for m in re.finditer(r'configureIosDevice\("([^"]+)",\s*"((?:[^"\\]|\\.)*)"\);', txt):
        ios[m.group(1)] = m.group(2).replace("\\n", "\n")

    pc_ips = {}
    for m in re.finditer(r'configurePcIp\("([^"]+)",\s*(true|false)(?:,\s*"([^"]*)",\s*"([^"]*)",\s*"([^"]*)")?\);', txt):
        pc_ips[m.group(1)] = (m.group(2) == "true", m.group(3), m.group(4), m.group(5))

    exp_devs = load_csv("inventory/devices.csv")
    exp_links = load_csv("inventory/links.csv")

    print(f"Exported: {len(devs)} devices (expected {len(exp_devs)}), {len(links)} links (expected {len(exp_links)}), {len(ios)} IOS configs, {len(pc_ips)} host IPs")
    print("Models:", dict(collections.Counter(devs.values())))

    missing_devs = [d["name"] for d in exp_devs if d["name"] not in devs]
    extra_devs = [n for n in devs if n not in {d["name"] for d in exp_devs}]
    if missing_devs:
        print(f"MISSING DEVICES ({len(missing_devs)}):", missing_devs[:10])
    if extra_devs:
        print(f"EXTRA DEVICES ({len(extra_devs)}):", extra_devs[:10])

    exp_link_set = {tuple(sorted([(l["a"], l["port_a"]), (l["b"], l["port_b"])])) for l in exp_links}
    missing_links = list(exp_link_set - links)
    extra_links = list(links - exp_link_set)
    if missing_links:
        print(f"MISSING LINKS ({len(missing_links)}):", missing_links[:10])
    if extra_links:
        print(f"EXTRA LINKS ({len(extra_links)}):", extra_links[:10])

    dhcp_count = sum(1 for v in pc_ips.values() if v[0])
    static_count = sum(1 for v in pc_ips.values() if not v[0])
    print(f"Host IP modes: dhcp={dhcp_count}, static={static_count}")

    if not missing_devs and not extra_devs and not missing_links and not extra_links:
        print("TOPOLOGY_EXACT_MATCH=PASS")
    else:
        print("TOPOLOGY_EXACT_MATCH=FAIL")


if __name__ == "__main__":
    main(sys.argv[1])

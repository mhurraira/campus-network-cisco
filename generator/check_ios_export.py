"""Deep-check all 36 IOS running configs from a PTBuilder export."""
import sys, re, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "generator"))
import topology as T


def main(exp_path):
    txt = open(exp_path, encoding="utf-8", errors="replace").read()
    ios = {}
    for m in re.finditer(r'configureIosDevice\("([^"]+)",\s*"((?:[^"\\]|\\.)*)"\);', txt):
        ios[m.group(1)] = m.group(2).replace("\\n", "\n")
    t = T.build()
    errs = []
    # 1. Hostnames
    for name in list(t.sw) + ["R-EDGE"]:
        cfg = ios.get(name, "")
        if not cfg:
            errs.append(f"{name}: MISSING config")
            continue
        if f"hostname {name}" not in cfg:
            errs.append(f"{name}: hostname mismatch")
    # 2. R-EDGE checks
    rc = ios.get("R-EDGE", "")
    for needle in ["ip address 10.10.255.1 255.255.255.252", "ip address 10.10.50.1 255.255.255.0",
                   "ip route 10.10.0.0 255.255.0.0 10.10.255.2", "ip dhcp pool VOICE",
                   "option 150 ip 10.10.50.1", "telephony-service", "ip source-address 10.10.50.1 port 2000",
                   "ephone-dn 1", "ephone-dn 29", "number 1029"]:
        if needle not in rc:
            errs.append(f"R-EDGE missing: {needle}")
    pools = re.findall(r'^ip dhcp pool (\S+)', rc, re.M)
    print(f"R-EDGE DHCP pools ({len(pools)}): {pools}")
    if len(pools) != 16:
        errs.append(f"R-EDGE expected 16 DHCP pools, got {len(pools)}")
    # 3. CORE-MLS checks
    cc = ios.get("CORE-MLS", "")
    for needle in ["ip routing", "ip address 10.10.255.2 255.255.255.252",
                   "ip route 10.10.50.0 255.255.255.0 10.10.255.1",
                   "ip helper-address 10.10.255.1", "interface Vlan10", "interface Vlan90",
                   "interface Vlan99", "interface Vlan230"]:
        if needle not in cc:
            errs.append(f"CORE-MLS missing: {needle}")
    if "interface Vlan50" in cc and "10.10.50." in cc:
        errs.append("CORE-MLS should NOT have SVI 50 IP")
    # 4. Switches mgmt IP & gateway
    for name, s in t.sw.items():
        if s["role"] == "core":
            continue
        sc = ios.get(name, "")
        if f"ip address {s['mgmt']} 255.255.255.0" not in sc:
            errs.append(f"{name}: missing mgmt IP {s['mgmt']}")
        if "ip default-gateway 10.10.99.1" not in sc:
            errs.append(f"{name}: missing default-gateway")
        if "switchport mode trunk" not in sc:
            errs.append(f"{name}: missing trunk")
    if errs:
        print(f"IOS CHECK FAILED ({len(errs)} errors):")
        for e in errs[:30]:
            print(" -", e)
        sys.exit(1)
    print("ALL 36 IOS CONFIGS VERIFIED: PASS")


if __name__ == "__main__":
    main(sys.argv[1])

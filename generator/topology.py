"""Single source of truth for the campus network (PLAN.md sections 4-8).
Pure data + config text generation. No I/O here."""
from collections import OrderedDict

# ---- probe-dependent constants (MEMORY.md section 6) -------------------
LED_MODEL = "PC-PT"          # decided by Phase 0 probe
LED_PORT = "FastEthernet0"
PHONE_MODEL = "7960"
PHONE_PORT = "Switch"        # confirmed by Phase 0 probe
STEP_X = 300                 # canvas spacing, see PLAN 7.6
FLOORS = ["F1", "F2"]

FA = lambda n: "FastEthernet0/%d" % n
GI = lambda n: "GigabitEthernet0/%d" % n

VLANS = OrderedDict()
VLANS[10] = "GF-ADMIN"; VLANS[20] = "GF-FACULTY"; VLANS[30] = "GF-DISPLAY"
VLANS[50] = "VOICE"; VLANS[90] = "SERVERS"; VLANS[99] = "MGMT"
for _b, _f in ((100, "F1"), (200, "F2")):
    for _i in range(1, 5):
        VLANS[_b + 9 + _i] = "%s-LAB%d" % (_f, _i)
    VLANS[_b + 14] = "%s-RESEARCH" % _f
    VLANS[_b + 30] = "%s-DISPLAY" % _f
DHCP_VLANS = [v for v in VLANS if v not in (50, 90, 99)]   # served via CORE helper


class Topo:
    def __init__(self):
        self.devices = OrderedDict()   # name -> dict
        self.links = []                # (a, pa, b, pb, cable)
        self.sw = OrderedDict()        # name -> switch info
        self.used = {}                 # name -> set(ports)

    def add_dev(self, name, model, x, y, kind):
        assert name not in self.devices, name
        self.devices[name] = dict(name=name, model=model, x=x, y=y, kind=kind)
        self.used[name] = set()

    def link(self, a, pa, b, pb, cable):
        for d, p in ((a, pa), (b, pb)):
            assert p not in self.used[d], "port reuse %s %s" % (d, p)
            self.used[d].add(p)
        self.links.append((a, pa, b, pb, cable))

    def add_switch(self, name, model, x, y, mgmt, role):
        self.add_dev(name, model, x, y, role)
        self.sw[name] = dict(name=name, model=model, mgmt=mgmt, role=role,
                             access={}, trunks={}, uplink=None, extra=[])

    def attach(self, swname, port_idx, ep, kind, vlan, slot):
        s = self.devices[swname]
        x = s["x"] - 100 + (slot % 6) * 45
        y = s["y"] + 90 + (slot // 6) * 45
        model, port = {"pc": ("PC-PT", "FastEthernet0"), "led": (LED_MODEL, LED_PORT),
                       "tel": (PHONE_MODEL, PHONE_PORT), "srv": ("Server-PT", "FastEthernet0")}[kind]
        self.add_dev(ep, model, x, y, kind)
        self.link(swname, FA(port_idx), ep, port, "straight")
        self.sw[swname]["access"][FA(port_idx)] = (vlan, ep)


def build():
    t = Topo()
    cx = 1900
    t.add_dev("R-EDGE", "2811", cx, 40, "router")
    t.add_switch("CORE-MLS", "3560-24PS", cx, 160, "10.10.99.1", "core")
    t.link("R-EDGE", "FastEthernet0/0", "CORE-MLS", FA(1), "straight")
    t.link("R-EDGE", "FastEthernet0/1", "CORE-MLS", FA(2), "straight")

    def dist(name, top, core_port, mgmt, access):
        n = len(access)
        width = n * STEP_X
        x0 = cx - width // 2 + STEP_X // 2
        t.add_switch(name, "3560-24PS", cx, top, mgmt, "dist")
        t.link("CORE-MLS", core_port, name, GI(1), "cross")
        t.sw["CORE-MLS"]["trunks"][core_port] = "TO-%s-Gi0/1" % name
        t.sw[name]["trunks"][GI(1)] = "TO-CORE-MLS-%s" % core_port
        for i, (sname, model, mgmt_ip, eps) in enumerate(access):
            t.add_switch(sname, model, x0 + i * STEP_X, top + 150, mgmt_ip, "access")
            dp = FA(i + 1)
            t.link(name, dp, sname, GI(1), "cross")
            t.sw[name]["trunks"][dp] = "TO-%s-Gi0/1" % sname
            t.sw[sname]["trunks"][GI(1)] = "TO-%s-%s" % (name, dp.replace("FastEthernet", "Fa"))
            for slot, (kind, ep, vlan) in enumerate(eps):
                t.attach(sname, slot + 1, ep, kind, vlan, slot)

    # ---------------- Ground floor ----------------
    adm = []
    for i in (1, 2, 3):
        adm.append(("pc", "GF-DEAN%d-PC" % i, 10))
    adm += [("pc", "GF-HOD-PC", 10), ("pc", "GF-DIR-PC", 10)]
    for n in ("GF-CONF1-LED", "GF-CONF2-LED", "GF-MEET1-LED", "GF-MEET2-LED", "GF-HOD-LED",
              "GF-DIR-LED1", "GF-DIR-LED2", "GF-DIR-LED3", "GF-COMMON-LED"):
        adm.append(("led", n, 30))
    fac1 = [("pc", "GF-FAC%02d-PC%d" % (k, p), 20) for k in range(1, 11) for p in (1, 2)]
    fac2 = [("pc", "GF-FAC%02d-PC%d" % (k, p), 20) for k in range(11, 21) for p in (1, 2)]
    tel1 = [("tel", n, 50) for n in ("GF-CONF1-TEL", "GF-CONF2-TEL", "GF-DEAN1-TEL", "GF-DEAN2-TEL",
            "GF-DEAN3-TEL", "GF-MEET1-TEL", "GF-MEET2-TEL", "GF-HOD-TEL", "GF-DIR-TEL")]
    tel1 += [("tel", "GF-FAC%02d-TEL" % k, 50) for k in range(1, 7)]
    tel2 = [("tel", "GF-FAC%02d-TEL" % k, 50) for k in range(7, 21)]
    dist("GF-DIST", 300, FA(3), "10.10.99.2", [
        ("GF-ADM-SW", "2960-24TT", "10.10.99.11", adm),
        ("GF-FAC-SW1", "2960-24TT", "10.10.99.12", fac1),
        ("GF-FAC-SW2", "2960-24TT", "10.10.99.13", fac2),
        ("GF-VOC-SW1", "3560-24PS", "10.10.99.14", tel1),
        ("GF-VOC-SW2", "3560-24PS", "10.10.99.15", tel2)])

    # ---------------- Upper floors ----------------
    for f in FLOORS:
        b = 100 if f == "F1" else 200
        mg = 21 if f == "F1" else 41
        top = 1100 if f == "F1" else 2000
        core_port = GI(1) if f == "F1" else GI(2)
        dmg = "10.10.99.3" if f == "F1" else "10.10.99.4"
        lab = lambda n, a, z: [("pc", "%s-L%d-PC%02d" % (f, n, i), b + 9 + n) for i in range(a, z + 1)]
        led = lambda nm, v=b + 30: [("led", nm, v)]
        spec = [
            ("L1-SW1", lab(1, 1, 24)), ("L1-SW2", lab(1, 25, 48)),
            ("L1-SW3", lab(1, 49, 50) + led(f + "-L1-LED")),
            ("L2-SW1", lab(2, 1, 24)), ("L2-SW2", lab(2, 25, 40) + led(f + "-L2-LED")),
            ("L3-SW1", lab(3, 1, 24)), ("L3-SW2", lab(3, 25, 30) + led(f + "-L3-LED")),
            ("L4-SW1", lab(4, 1, 24)), ("L4-SW2", lab(4, 25, 48)),
            ("L4-SW3", lab(4, 49, 52) + led(f + "-L4-LED")),
            ("CLS-SW", [("led", "%s-CR%d-LED" % (f, i), b + 30) for i in range(1, 9)]),
            ("RL1-SW", [("pc", "%s-RL1-PC%02d" % (f, i), b + 14) for i in range(1, 11)] + led(f + "-RL1-LED")),
            ("RL2-SW", [("pc", "%s-RL2-PC%02d" % (f, i), b + 14) for i in range(1, 21)] + led(f + "-RL2-LED")),
        ]
        access = [("%s-%s" % (f, n), "2960-24TT", "10.10.99.%d" % (mg + i), eps)
                  for i, (n, eps) in enumerate(spec)]
        dname = f + "-DIST"
        dist(dname, top, core_port, dmg, access)
        # IT server on DIST Fa0/24, VLAN 90
        srv = f + "-IT-SRV"
        d = t.devices[dname]
        t.add_dev(srv, "Server-PT", d["x"] + 300, d["y"], "srv")
        t.link(dname, FA(24), srv, "FastEthernet0", "straight")
        t.sw[dname]["access"][FA(24)] = (90, srv)
    return t


# ---------------------------- IOS config text ------------------------------
def _vlan_block():
    return "".join("vlan %d\n name %s\nexit\n" % (v, n) for v, n in VLANS.items())


def _ranges(ports):
    """ports: list of FastEthernet ints -> 'interface range' lines"""
    out, ps = [], sorted(ports)
    i = 0
    while i < len(ps):
        j = i
        while j + 1 < len(ps) and ps[j + 1] == ps[j] + 1:
            j += 1
        out.append(ps[i:j + 1]); i = j + 1
    return out


def unused_ports(t, name):
    used = t.used[name]
    fa = [n for n in range(1, 25) if FA(n) not in used]
    gi = [n for n in (1, 2) if GI(n) not in used]
    return fa, gi


def cfg_switch(t, name):
    s = t.sw[name]
    m = s["model"]
    l3 = (m == "3560-24PS")
    o = "enable\nconfigure terminal\nhostname %s\nno ip domain-lookup\n" % name
    if s["role"] == "core":
        o += "ip routing\n"
    o += _vlan_block()
    if s["role"] == "core":
        o += ("interface FastEthernet0/1\n description TO-R-EDGE-Fa0/0\n no switchport\n"
              " no ip helper-address 10.10.255.1\n no spanning-tree portfast\n"
              " ip address 10.10.255.2 255.255.255.252\n no shutdown\nexit\n"
              "interface FastEthernet0/2\n description TO-R-EDGE-Fa0/1-VOICE\n switchport mode access\n"
              " switchport access vlan 50\n spanning-tree portfast\nexit\n")
    for port, desc in s["trunks"].items():
        pass
    trunk_ports = list(s["trunks"].items())
    # Fa trunk ranges on dist (contiguous), singles otherwise
    for port, desc in trunk_ports:
        o += "interface %s\n description %s\n" % (port, desc)
        if l3:
            o += " switchport trunk encapsulation dot1q\n"
        o += " switchport mode trunk\nexit\n"
    # access ports grouped by vlan
    byv = OrderedDict()
    for port, (v, ep) in s["access"].items():
        byv.setdefault(v, []).append(int(port.split("/")[1]))
    for v, ps in byv.items():
        for r in _ranges(ps):
            if len(r) > 1:
                o += "interface range FastEthernet0/%d - %d\n" % (r[0], r[-1])
            else:
                o += "interface FastEthernet0/%d\n" % r[0]
            if v == 50 and l3:
                o += " switchport mode access\n switchport access vlan 1\n switchport voice vlan 50\n spanning-tree portfast\nexit\n"
            else:
                o += " switchport mode access\n switchport access vlan %d\n spanning-tree portfast\nexit\n" % v
    if s["role"] == "core":
        for v in VLANS:
            if v == 50:
                continue
            o += "interface Vlan%d\n ip address 10.10.%d.1 255.255.255.0\n" % (v, v)
            if v in DHCP_VLANS:
                o += " ip helper-address 10.10.255.1\n"
            o += " no shutdown\nexit\n"
        o += "ip route 10.10.50.0 255.255.255.0 10.10.255.1\n"
    else:
        o += "interface Vlan99\n ip address %s 255.255.255.0\n no shutdown\nexit\nip default-gateway 10.10.99.1\n" % s["mgmt"]
    o += "end\nwrite memory\n"
    return o


def cfg_router():
    o = ("enable\nconfigure terminal\nhostname R-EDGE\nno ip domain-lookup\n"
         "interface FastEthernet0/0\n description TO-CORE-MLS-Fa0/1\n ip address 10.10.255.1 255.255.255.252\n no shutdown\nexit\n"
         "interface FastEthernet0/1\n description VOICE-GW-VLAN50\n ip address 10.10.50.1 255.255.255.0\n no shutdown\nexit\n"
         "ip route 10.10.0.0 255.255.0.0 10.10.255.2\n")
    for v in DHCP_VLANS + [50]:
        o += "ip dhcp excluded-address 10.10.%d.1 10.10.%d.20\n" % (v, v)
    for v in DHCP_VLANS + [50]:
        o += "ip dhcp pool %s\n network 10.10.%d.0 255.255.255.0\n default-router 10.10.%d.1\n" % (VLANS[v], v, v)
        o += " dns-server 10.10.90.10\n"
        if v == 50:
            o += " option 150 ip 10.10.50.1\n"
        o += "exit\n"
    o += ("telephony-service\n max-ephones 30\n max-dn 30\n ip source-address 10.10.50.1 port 2000\n"
          " auto assign 1 to 29\nexit\n")
    for i in range(1, 30):
        o += "ephone-dn %d\n number %d\nexit\n" % (i, 1000 + i)
    o += "end\nwrite memory\n"
    return o


def cfg_harden(t, name):
    o = "enable\nconfigure terminal\nservice password-encryption\nbanner motd #Authorized access only - Campus Network#\n"
    o += "line console 0\n password Console@123\n login\nexit\nline vty 0 4\n password Vty@123\n login\n transport input telnet\nexit\n"
    if name != "R-EDGE":
        fa, gi = unused_ports(t, name)
        for r in _ranges(fa):
            o += ("interface range FastEthernet0/%d - %d\n shutdown\nexit\n" % (r[0], r[-1])) if len(r) > 1 \
                else "interface FastEthernet0/%d\n shutdown\nexit\n" % r[0]
        for n in gi:
            o += "interface GigabitEthernet0/%d\n shutdown\nexit\n" % n
    o += "enable secret Cisco@123\nend\nwrite memory\n"
    return o

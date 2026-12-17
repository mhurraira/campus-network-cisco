#!/usr/bin/env python3
"""Zero-dependency localhost web server for the Campus Network GUI."""

from __future__ import annotations

import argparse
import csv
import json
import mimetypes
import re
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

REPO_ROOT = Path(__file__).resolve().parent.parent
GUI_DIR = Path(__file__).resolve().parent
INVENTORY_DIR = REPO_ROOT / "inventory"
CONFIGS_DIR = REPO_ROOT / "configs"


def classify_floor(name: str) -> str:
    if name in ("R-EDGE", "CORE-MLS"):
        return "CORE"
    if name.startswith("GF-"):
        return "GF"
    if name.startswith("F1-"):
        return "F1"
    if name.startswith("F2-"):
        return "F2"
    return "CORE"


def classify_room(name: str) -> tuple[str, str]:
    """Return (zone_key, human_room_label) for a device."""
    if name in ("R-EDGE", "CORE-MLS"):
        return ("CORE-BACKBONE", "Core & Edge Backbone")

    floor = classify_floor(name)
    if floor == "GF":
        if name in ("GF-DIST", "GF-ADM-SW"):
            return ("GF-ADMIN", "GF Admin & Offices")
        if name.startswith("GF-CONF"):
            idx = name.split("-")[1].replace("CONF", "")
            return ("GF-CONF", f"GF Conference Room {idx}")
        if name.startswith("GF-MEET"):
            idx = name.split("-")[1].replace("MEET", "")
            return ("GF-MEET", f"GF Meeting Room {idx}")
        if name.startswith("GF-DEAN"):
            idx = name.split("-")[1].replace("DEAN", "")
            return ("GF-ADMIN", f"GF Dean Office {idx}")
        if name.startswith("GF-HOD"):
            return ("GF-ADMIN", "GF HOD Office")
        if name.startswith("GF-DIR"):
            return ("GF-ADMIN", "GF Director Office")
        if name.startswith("GF-COMM"):
            return ("GF-COMMON", "GF Common Room")
        if name.startswith("GF-FAC-SW"):
            return ("GF-FAC-1-10", "GF Faculty Switches")
        if name.startswith("GF-VOC-SW"):
            return ("GF-VOICE", "GF Voice PoE Switches")
        m = re.match(r"^GF-FAC(\d+)-", name)
        if m:
            num = int(m.group(1))
            zone = "GF-FAC-1-10" if num <= 10 else "GF-FAC-11-20"
            return (zone, f"GF Faculty Room {num}")
        return ("GF-ADMIN", "Ground Floor")

    # Floor 1 and Floor 2 share identical structure
    m_lab = re.match(r"^(F[12])-L([1-4])-", name)
    if m_lab:
        fl, lab = m_lab.group(1), m_lab.group(2)
        return (f"{fl}-L{lab}", f"{fl} Computer Lab {lab}")
    m_rl = re.match(r"^(F[12])-RL([12])-", name)
    if m_rl:
        fl, rl = m_rl.group(1), m_rl.group(2)
        return (f"{fl}-RL{rl}", f"{fl} Research Lab {rl}")
    if "-CLS" in name:
        m_c = re.match(r"^(F[12])-CLS(\d+)-", name)
        if m_c:
            return (f"{floor}-CLS", f"{floor} Classroom {m_c.group(2)}")
        return (f"{floor}-CLS", f"{floor} Classrooms 1-8")
    if "-IT-" in name or name.endswith("-DIST"):
        return (f"{floor}-IT", f"{floor} IT Room & Dist")
    return (f"{floor}-IT", f"{floor} Infrastructure")


def parse_ios_ips() -> dict[str, dict[str, str]]:
    """Extract management/primary IPv4 details from configs/*.txt."""
    result: dict[str, dict[str, str]] = {}
    if not CONFIGS_DIR.exists():
        return result
    for cfg_path in CONFIGS_DIR.glob("*.txt"):
        name = cfg_path.stem
        text = cfg_path.read_text(encoding="utf-8", errors="ignore")
        ips = re.findall(r"ip address (\d+\.\d+\.\d+\.\d+) (\d+\.\d+\.\d+\.\d+)", text)
        gw_match = re.search(r"ip default-gateway (\d+\.\d+\.\d+\.\d+)", text)
        gw = gw_match.group(1) if gw_match else ""
        if name == "R-EDGE":
            result[name] = {
                "ip": "10.10.255.1",
                "mask": "255.255.255.252",
                "gateway": "—",
                "vlan": "255 (Uplink) / 50 (Voice)",
            }
        elif name == "CORE-MLS":
            result[name] = {
                "ip": "10.10.99.1",
                "mask": "255.255.255.0",
                "gateway": "10.10.255.1",
                "vlan": "99 (MGMT) + 18 SVIs",
            }
        elif ips:
            # Prefer VLAN 99 management IP if present
            mgmt = [pair for pair in ips if pair[0].startswith("10.10.99.")]
            ip, mask = mgmt[0] if mgmt else ips[0]
            result[name] = {
                "ip": ip,
                "mask": mask,
                "gateway": gw or "10.10.99.1",
                "vlan": "99",
            }
    return result


def compute_layout(devices: list[dict]) -> tuple[list[dict], list[dict]]:
    """Compute crisp, non-overlapping SVG coordinates and room zone boxes."""
    # Zone definitions: (zone_key, title, floor, color, x, y, cols, cell_w, cell_h)
    zone_specs = [
        ("CORE-BACKBONE", "Core & Edge Backbone", "CORE", "#6366f1", 1040, 30, 2, 180, 75),
        # Ground Floor
        ("GF-ADMIN", "GF Admin (Dean 1-3, HOD, Director)", "GF", "#0ea5e9", 60, 180, 6, 84, 72),
        ("GF-CONF", "GF Conference Rooms (1-2)", "GF", "#14b8a6", 610, 180, 4, 84, 72),
        ("GF-MEET", "GF Meeting Rooms (1-2)", "GF", "#10b981", 980, 180, 4, 84, 72),
        ("GF-COMMON", "GF Common Room", "GF", "#84cc16", 1350, 180, 2, 84, 72),
        ("GF-VOICE", "GF Voice PoE Switches", "GF", "#f59e0b", 1560, 180, 2, 110, 72),
        ("GF-FAC-1-10", "GF Faculty Rooms 1–10 (PCs & Phones)", "GF", "#3b82f6", 60, 410, 10, 82, 72),
        ("GF-FAC-11-20", "GF Faculty Rooms 11–20 (PCs & Phones)", "GF", "#2563eb", 930, 410, 10, 82, 72),
        # Floor 1
        ("F1-IT", "Floor 1 IT Room & Distribution", "F1", "#a855f7", 60, 740, 4, 100, 72),
        ("F1-CLS", "Floor 1 Classrooms 1–8 (LEDs)", "F1", "#ec4899", 510, 740, 5, 84, 72),
        ("F1-RL1", "Floor 1 Research Lab 1 (10 PCs + LED)", "F1", "#f97316", 980, 740, 6, 76, 68),
        ("F1-RL2", "Floor 1 Research Lab 2 (20 PCs + LED)", "F1", "#ef4444", 1490, 740, 8, 74, 68),
        ("F1-L1", "Floor 1 Lab 1 (50 PCs + LED)", "F1", "#06b6d4", 60, 1020, 10, 70, 62),
        ("F1-L2", "Floor 1 Lab 2 (40 PCs + LED)", "F1", "#0891b2", 810, 1020, 9, 70, 62),
        ("F1-L3", "Floor 1 Lab 3 (30 PCs + LED)", "F1", "#0284c7", 1490, 1020, 8, 70, 62),
        ("F1-L4", "Floor 1 Lab 4 (52 PCs + LED)", "F1", "#0d9488", 60, 1460, 14, 70, 62),
        # Floor 2
        ("F2-IT", "Floor 2 IT Room & Distribution", "F2", "#8b5cf6", 1120, 1460, 4, 100, 72),
        ("F2-CLS", "Floor 2 Classrooms 1–8 (LEDs)", "F2", "#d946ef", 1560, 1460, 5, 84, 72),
        ("F2-RL1", "Floor 2 Research Lab 1 (10 PCs + LED)", "F2", "#fb923c", 60, 1820, 6, 76, 68),
        ("F2-RL2", "Floor 2 Research Lab 2 (20 PCs + LED)", "F2", "#f43f5e", 570, 1820, 8, 74, 68),
        ("F2-L1", "Floor 2 Lab 1 (50 PCs + LED)", "F2", "#14b8a6", 1210, 1820, 11, 70, 62),
        ("F2-L2", "Floor 2 Lab 2 (40 PCs + LED)", "F2", "#10b981", 60, 2240, 10, 70, 62),
        ("F2-L3", "Floor 2 Lab 3 (30 PCs + LED)", "F2", "#22c55e", 810, 2240, 8, 70, 62),
        ("F2-L4", "Floor 2 Lab 4 (52 PCs + LED)", "F2", "#65a30d", 1420, 2240, 11, 70, 62),
    ]

    by_zone: dict[str, list[dict]] = {z[0]: [] for z in zone_specs}
    for dev in devices:
        zkey, _ = classify_room(dev["name"])
        by_zone.setdefault(zkey, []).append(dev)

    # Sort infra switches/servers/routers first inside each zone
    kind_rank = {"router": 0, "core": 1, "dist": 2, "access": 3, "srv": 4, "led": 5, "tel": 6, "pc": 7}
    zones_out: list[dict] = []

    for zkey, title, floor, color, zx, zy, cols, cw, ch in zone_specs:
        items = sorted(by_zone.get(zkey, []), key=lambda d: (kind_rank.get(d["kind"], 9), d["name"]))
        rows = max(1, (len(items) + cols - 1) // cols)
        pad_x, pad_top, pad_bot = 24, 46, 20
        box_w = max(180, cols * cw + pad_x * 2)
        box_h = pad_top + rows * ch + pad_bot

        for idx, dev in enumerate(items):
            r, c = divmod(idx, cols)
            dev["x"] = zx + pad_x + c * cw + cw // 2
            dev["y"] = zy + pad_top + r * ch + ch // 2

        zones_out.append({
            "key": zkey,
            "title": title,
            "floor": floor,
            "color": color,
            "x": zx,
            "y": zy,
            "w": box_w,
            "h": box_h,
            "count": len(items),
        })

    return devices, zones_out


def build_topology_payload() -> dict:
    """Load CSVs and IOS configs into a single JSON-serializable dictionary."""
    static_ips: dict[str, dict] = {}
    with (INVENTORY_DIR / "host_static_ips.csv").open(encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            static_ips[row["name"]] = row

    vlans: list[dict] = []
    with (INVENTORY_DIR / "ip_plan.csv").open(encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            vlans.append(row)

    ios_ips = parse_ios_ips()

    devices: list[dict] = []
    tel_counter = 0
    with (INVENTORY_DIR / "devices.csv").open(encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            name = row["name"]
            kind = row["kind"]
            floor = classify_floor(name)
            zone_key, room_label = classify_room(name)

            ip_info = {"ip": "—", "mask": "—", "gateway": "—", "dns": "—", "vlan": "—", "ext": ""}
            if name in static_ips:
                s = static_ips[name]
                ip_info = {
                    "ip": s["ip"],
                    "mask": s["mask"],
                    "gateway": s["gateway"],
                    "dns": s["dns"],
                    "vlan": s["vlan"],
                    "ext": "",
                }
            elif kind == "srv":
                srv_ip = "10.10.90.10" if name.startswith("F1") else "10.10.90.11"
                ip_info = {
                    "ip": srv_ip,
                    "mask": "255.255.255.0",
                    "gateway": "10.10.90.1",
                    "dns": "10.10.90.10",
                    "vlan": "90",
                    "ext": "",
                }
            elif kind == "tel":
                tel_counter += 1
                ip_info = {
                    "ip": f"10.10.50.{10 + tel_counter} (DHCP)",
                    "mask": "255.255.255.0",
                    "gateway": "10.10.50.1",
                    "dns": "10.10.90.10",
                    "vlan": "50",
                    "ext": str(1000 + tel_counter),
                }
            elif name in ios_ips:
                i = ios_ips[name]
                ip_info = {
                    "ip": i["ip"],
                    "mask": i["mask"],
                    "gateway": i["gateway"],
                    "dns": "—",
                    "vlan": i["vlan"],
                    "ext": "",
                }

            devices.append({
                "name": name,
                "model": row["model"],
                "kind": kind,
                "floor": floor,
                "zone": zone_key,
                "room": room_label,
                "pt_x": int(float(row["x"])),
                "pt_y": int(float(row["y"])),
                **ip_info,
            })

    links: list[dict] = []
    with (INVENTORY_DIR / "links.csv").open(encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            links.append(row)

    devices, zones = compute_layout(devices)

    stats = {
        "total_devices": len(devices),
        "total_links": len(links),
        "total_vlans": len(vlans),
        "pcs": sum(1 for d in devices if d["kind"] == "pc"),
        "leds": sum(1 for d in devices if d["kind"] == "led"),
        "phones": sum(1 for d in devices if d["kind"] == "tel"),
        "servers": sum(1 for d in devices if d["kind"] == "srv"),
        "switches_routers": sum(1 for d in devices if d["kind"] in ("router", "core", "dist", "access")),
    }

    return {"devices": devices, "links": links, "vlans": vlans, "zones": zones, "stats": stats}


TOPOLOGY_CACHE = build_topology_payload()


class CampusGuiHandler(BaseHTTPRequestHandler):
    """Serve static GUI files and JSON API endpoints."""

    def log_message(self, format: str, *args) -> None:  # noqa: A002
        return  # Keep console clean

    def _send_json(self, payload: dict, status: int = HTTPStatus.OK) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _send_file(self, path: Path) -> None:
        if not path.exists() or not path.is_file():
            self.send_error(HTTPStatus.NOT_FOUND, "File not found")
            return
        mime, _ = mimetypes.guess_type(str(path))
        data = path.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", f"{mime or 'application/octet-stream'}; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        req_path = unquote(parsed.path)

        if req_path == "/api/health":
            self._send_json({"status": "ok", **TOPOLOGY_CACHE["stats"]})
            return

        if req_path == "/api/topology":
            self._send_json(TOPOLOGY_CACHE)
            return

        if req_path.startswith("/api/config/"):
            dev_name = Path(req_path.removeprefix("/api/config/")).name
            cfg_file = CONFIGS_DIR / f"{dev_name}.txt"
            if cfg_file.exists():
                self._send_json({"name": dev_name, "config": cfg_file.read_text(encoding="utf-8", errors="ignore")})
            else:
                self._send_json({"name": dev_name, "config": None}, status=HTTPStatus.NOT_FOUND)
            return

        if req_path == "/" or req_path == "":
            self._send_file(GUI_DIR / "index.html")
            return

        safe_rel = req_path.lstrip("/")
        target = (GUI_DIR / safe_rel).resolve()
        if GUI_DIR not in target.parents:
            self.send_error(HTTPStatus.FORBIDDEN, "Forbidden")
            return
        self._send_file(target)


def main() -> None:
    parser = argparse.ArgumentParser(description="Campus Network GUI Localhost Server")
    parser.add_argument("--host", default="127.0.0.1", help="Bind host (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8080, help="Bind port (default: 8080)")
    args = parser.parse_args()

    server = ThreadingHTTPServer((args.host, args.port), CampusGuiHandler)
    print(f"Campus Network GUI running at http://{args.host}:{args.port}")
    print(f"Loaded {TOPOLOGY_CACHE['stats']['total_devices']} devices, "
          f"{TOPOLOGY_CACHE['stats']['total_links']} links, "
          f"{TOPOLOGY_CACHE['stats']['total_vlans']} VLANs.")
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()

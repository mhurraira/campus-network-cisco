# Campus Network (Cisco Packet Tracer + Localhost Web GUI)

Complete 3-floor campus network built and verified in **Cisco Packet Tracer 9.0.1**, paired with a zero-dependency **localhost Web GUI** for interactive topology exploration, IP/VLAN lookup, IOS config inspection, and animated PDU path tracing.

## Network Summary
- **Total Devices:** `553` (`449` PCs, `37` LEDs, `29` Cisco 7960 IP Phones, `2` IT Servers, `1` Cisco 2811 Router, `6` Cisco 3560-24PS MLS, `29` Cisco 2960-24TT Access Switches)
- **Total Links:** `553` (`0` down ports)
- **VLANs:** `18` (`10.10.0.0/16`) with inter-VLAN routing on `CORE-MLS`
- **Verification:** `486/486` PCs & LEDs ping-verified, `2/2` IT Servers reachable, `36/36` switches & router hardened and reachable, `29/29` IP phones registered (`1001–1029`)

## Run the GUI on Localhost (from GitHub)

Requires only **Python 3.10+** (no Node.js or `pip install` needed):

```bash
git clone https://github.com/<your-username>/campus-network-cisco.git
cd campus-network-cisco
python gui/server.py
```

Then open **`http://127.0.0.1:8080`** in your browser (or double-click `start_gui.bat` on Windows).

## Repository Contents
- `Campus_Network.pkt` — Verified Cisco Packet Tracer topology
- `gui/` — Zero-dependency localhost web GUI (`server.py`, `index.html`, `styles.css`, `app.js`, `sim.js`)
- `inventory/` — Single-source-of-truth CSVs (`devices.csv`, `links.csv`, `ip_plan.csv`, `host_static_ips.csv`)
- `configs/` — Hardened IOS running configs for all 36 switches & router
- `docs/` — Project reports and Packet Tracer testing guide (`FINAL_REPORT.md`, `TEST_GUIDE.md`)

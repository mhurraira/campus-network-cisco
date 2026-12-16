# Campus Network — User Test Guide

> **File to open:** `C:\Users\Windows 10\.gemini\antigravity\scratch\campus-network-cisco\Campus_Network.pkt`
> (Also mirrored at `output\Campus_Network.pkt`, with per-phase checkpoints in `output\checkpoints\`.)

---

## 1. Before You Test
1. Open **`Campus_Network.pkt`** in **Cisco Packet Tracer 9.0.1**.
2. Click **Fast Forward Time** (`Alt+D`) **3–5 times** so Spanning Tree and DHCP/VoIP finish converging after load.
3. Confirm all links on the canvas are **green** (no red links).

---

## 2. Credentials (all 36 IOS devices)
| Access | Password |
|---|---|
| Console (`line con 0`) | `Console@123` |
| Privileged EXEC (`enable`) | `Cisco@123` |
| Telnet (`line vty 0 4`) | `Vty@123` |

---

## 3. Quick Verification Tests

### A. End-to-End Connectivity (Ping across floors & VLANs)
1. Click **`GF-DEAN1-PC`** (Ground Floor, VLAN 10) → **Desktop → Command Prompt**.
2. Run `ipconfig` → should show `10.10.10.x / 255.255.255.0`, Gateway `10.10.10.1`, DNS `10.10.90.10`.
3. Ping across floors and VLANs (note: the very first packet to a new subnet may time out for ARP; subsequent packets succeed):
   - `ping 10.10.90.10` (`F1-IT-SRV`)
   - `ping 10.10.90.11` (`F2-IT-SRV`)
   - `ping 10.10.50.1` (`R-EDGE` Voice Gateway)
   - `ping 10.10.99.2` (`GF-DIST` Management SVI)
   - `ping 10.10.99.31` (`F1-CLS-SW` Management SVI)
   - Check the IP of any Floor 1 or Floor 2 PC (e.g., `F1-L1-PC01` in `10.10.110.x`, `F2-RL2-PC20` in `10.10.214.x`, `F2-CR8-LED` in `10.10.230.x`) and ping it from `GF-DEAN1-PC`.

### B. Web Server Access (HTTP)
1. On **`GF-HOD-PC`** → **Desktop → Web Browser**.
2. Enter `http://10.10.90.10` (`F1-IT-SRV`) or `http://10.10.90.11` (`F2-IT-SRV`).
3. Confirm the Cisco Packet Tracer welcome page loads.

### C. VoIP / IP Telephony (29 Cisco 7960 Phones, Extensions 1001–1029)
1. Click **`R-EDGE`** → **CLI** (`Console@123` → `enable` → `Cisco@123`).
2. Run `show ip dhcp pool VOICE` → **Leased addresses: 29**.
3. Run `show ephone` → phones registered on `10.10.50.21`–`10.10.50.49` with extensions **`1001`–`1029`**.
4. **Live Call Test:** Open any two IP phones (e.g. **`GF-DEAN1-TEL`** and **`GF-FAC10-TEL`**) → **GUI** tab. Hover over each phone to see its extension number (`1001`–`1029`), lift the handset on one, dial the other's extension, and confirm it rings and connects.

### D. Core Routing, Trunks & VLANs
1. Click **`CORE-MLS`** → **CLI** (`Console@123` → `enable` → `Cisco@123`):
   - `show ip interface brief` → all 17 SVIs (`Vlan10, 20, 30, 90, 99, 110–114, 130, 210–214, 230`) and `Fa0/1` (`10.10.255.2`) are **up/up**.
   - `show interfaces trunk` → `Fa0/3` (to `GF-DIST`), `Gig0/1` (to `F1-DIST`), `Gig0/2` (to `F2-DIST`) are **trunking** with all 18 VLANs forwarding.
   - `show ip route` → 17 connected VLAN subnets + `10.10.255.0/30` + static route `10.10.50.0/24 via 10.10.255.1`.

### E. Remote Management (Telnet)
1. On **`GF-DIR-PC`** → **Desktop → Command Prompt**.
2. Run `telnet 10.10.99.31` (`F1-CLS-SW`) or `telnet 10.10.99.2` (`GF-DIST`).
3. Observe the MOTD banner (`Authorized access only - Campus Network`), log in with **`Vty@123`**, then `enable` with **`Cisco@123`**.

---

## 4. VLAN & Subnet Quick Reference
| VLAN | Name | Subnet | Gateway | Devices |
|---|---|---|---|---|
| 10 | GF-ADMIN | `10.10.10.0/24` | `10.10.10.1` | 5 PCs (3 Deans, HOD, Director) |
| 20 | GF-FACULTY | `10.10.20.0/24` | `10.10.20.1` | 40 PCs (20 Faculty rooms × 2) |
| 30 | GF-DISPLAY | `10.10.30.0/24` | `10.10.30.1` | 9 LEDs (2 Conf, 2 Meet, HOD, 3 Dir, Common) |
| 50 | VOICE | `10.10.50.0/24` | `10.10.50.1` (R-EDGE) | 29 Cisco 7960 IP Phones (`1001–1029`) |
| 90 | SERVERS | `10.10.90.0/24` | `10.10.90.1` | `F1-IT-SRV` (`.10`), `F2-IT-SRV` (`.11`) |
| 99 | MGMT | `10.10.99.0/24` | `10.10.99.1` | All 35 switch management SVIs (`.1`–`.53`) |
| 110–113 | F1-LAB1..4 | `10.10.110–113.0/24` | `.1` | 50 / 40 / 30 / 52 PCs |
| 114 | F1-RESEARCH | `10.10.114.0/24` | `10.10.114.1` | 30 PCs (RL1: 10, RL2: 20) |
| 130 | F1-DISPLAY | `10.10.130.0/24` | `10.10.130.1` | 14 LEDs (4 Labs, 8 Classrooms, 2 RL) |
| 210–213 | F2-LAB1..4 | `10.10.210–213.0/24` | `.1` | 50 / 40 / 30 / 52 PCs |
| 214 | F2-RESEARCH | `10.10.214.0/24` | `10.10.214.1` | 30 PCs (RL1: 10, RL2: 20) |
| 230 | F2-DISPLAY | `10.10.230.0/24` | `10.10.230.1` | 14 LEDs (4 Labs, 8 Classrooms, 2 RL) |

# Campus Building Network — Final Report

**Project:** 3-Floor Campus Building Network in Cisco Packet Tracer 9.0.1
**Final `.pkt` File:** `C:\Users\Windows 10\.gemini\antigravity\scratch\campus-network-cisco\Campus_Network.pkt` (also mirrored at `output\Campus_Network.pkt`)
**Date Completed:** 2026-12-16
**Status:** **COMPLETE & VERIFIED (ALL ACCEPTANCE TESTS PASSED)**

---

## 1. Delivered Inventory (Exact Match Verified)
| Category | Count | Details |
|---|---|---|
| PCs | **449** | Ground Floor: 45 (3 Deans, HOD, Director, 20 Faculty × 2); Floor 1: 202; Floor 2: 202 |
| IP Phones (Cisco 7960) | **29** | Ground Floor (2 Conf, 3 Deans, 2 Meet, HOD, Director, 20 Faculty), extensions `1001–1029` |
| LED Displays | **37** | Ground Floor: 9; Floor 1: 14; Floor 2: 14 (modelled as Ethernet `PC-PT` named `*-LED*` because `TV-PT` is coaxial-only) |
| IT Servers (`Server-PT`) | **2** | `F1-IT-SRV` (`10.10.90.10`), `F2-IT-SRV` (`10.10.90.11`), HTTP enabled |
| Router (`2811`) | **1** | `R-EDGE` (16 DHCP pools, CME telephony service, Voice VLAN 50 gateway) |
| Multilayer / PoE Switches (`3560-24PS`) | **6** | `CORE-MLS`, `GF-DIST`, `F1-DIST`, `F2-DIST`, `GF-VOC-SW1`, `GF-VOC-SW2` |
| Access Switches (`2960-24TT`) | **29** | GF: 3; F1: 13; F2: 13 |
| **Total Devices** | **553** | `TOPOLOGY_EXACT_MATCH=PASS` |
| **Total Links** | **553** | `0` down connected ports |

---

## 2. Architecture & Addressing Summary
- **Collapsed-core hierarchical star** with no Layer 2 loops: `R-EDGE (2811)` ↔ `CORE-MLS (3560-24PS)` ↔ `GF-DIST / F1-DIST / F2-DIST (3560-24PS)` ↔ 31 Access Switches.
- **18 VLANs** under `10.10.0.0/16` (`10, 20, 30, 50, 90, 99, 110–114, 130, 210–214, 230`), with `CORE-MLS` hosting all 17 data/server/management SVIs + `ip helper-address 10.10.255.1` and `R-EDGE Fa0/1` (`10.10.50.1`) serving as the Voice VLAN 50 gateway & CME call controller.
- **Voice switches (`GF-VOC-SW1` & `GF-VOC-SW2`)** use `switchport access vlan 1` + `switchport voice vlan 50` + `spanning-tree portfast` so Cisco 7960 internal switches never trigger STP `*PVID_Inc`.
- **Hardening (all 36 IOS devices):** `enable secret Cisco@123`, `service password-encryption`, MOTD banner, `line con 0` (`Console@123`), `line vty 0 4` (`Vty@123`, telnet), unused access ports shut down, and `write memory` saved to NVRAM.

---

## 3. Acceptance Test Results
| Test | Check | Result | Evidence |
|---|---|---|---|
| T-01 | Device inventory (553 exact) | **PASS** | `verify_export.py` + `98_acceptance_tests.js`: 449 PC, 37 LED, 29 Tel, 2 Srv, 1×2811, 6×3560, 29×2960 |
| T-02 | Link status (all connected up) | **PASS** | `down_connected=0` across all 553 links |
| T-03 | Access switch VLANs (5 sampled) | **PASS** | `GF-ADM-SW`, `GF-FAC-SW1`, `F1-L1-SW3`, `F1-CLS-SW`, `F2-RL2-SW` verified |
| T-04 | Core & distribution trunks | **PASS** | All trunks active, all 18 VLANs forwarding |
| T-05 | `CORE-MLS` SVIs (17 SVIs) | **PASS** | All 17 SVIs `up/up` |
| T-06 | DHCP pools on `R-EDGE` | **PASS** | All 16 pools active; `488/488` data hosts + `29/29` VOICE phones leased |
| T-07 | Live IPs across all 15 data VLANs + 2 servers | **PASS** | `488/488` live `10.10.x.x` IPs confirmed |
| T-08 | Cross-floor/cross-VLAN ping matrix (`GF-DEAN1-PC`) | **PASS** | Replies from `F1-L1-PC01`, `F2-RL2-PC20`, `GF-FAC20-PC2`, `F1-IT-SRV`, `F2-CR8-LED`, `GF-DIR-LED3` |
| T-09 | `F2-L4-PC52` → Voice GW & IT Server | **PASS** | Replies from `10.10.50.1` and `10.10.90.10` |
| T-10 | VoIP phone DHCP & registration | **PASS** | `VOICE` pool `29/29` leased, zero `*PVID_Inc`, `ephone-dn 1..29` (`1001–1029`) active |
| T-11 | Cross-switch VoIP readiness | **PASS** | Both `GF-VOC-SW1` (15 ports) and `GF-VOC-SW2` (14 ports) `FWD` on VLAN 50 |
| T-12 | HTTP server service | **PASS** | `HttpServer` active on `F1-IT-SRV` (`10.10.90.10`) & `F2-IT-SRV` (`10.10.90.11`) |
| T-13 | Security hardening (all 36 IOS) | **PASS** | `36/36` verified (`enable secret`, `service password-encryption`, `banner motd`, `line vty 0 4`) |
| T-14 | Management VLAN 99 pings | **PASS** | `0%` loss to `GF-DIST (.2)`, `F1-DIST (.3)`, `F2-DIST (.4)`, `F1-CLS-SW (.31)`, `F2-RL2-SW (.53)` |
| T-15 | NVRAM persistence (`startup-config`) | **PASS** | Verified `write memory` saved on core, dist, voice, and access devices; `.pkt` saved (`459,610` bytes) |
| T-16 | Exported configs vs `configs/*.txt` | **PASS** | `check_ios_export.py`: `ALL 36 IOS CONFIGS VERIFIED: PASS` |

---

## 4. Key Issues Found & Fixed During Build
1. **7960 network port name:** Confirmed via Phase 0 probe to be `"Switch"` (not `"Port 1"`).
2. **3560-24PS & 2811 IOS `exit` requirement:** Explicit `exit` required after every `interface` and `vlan` block; fixed in `generator\topology.py` and re-applied.
3. **PT 2811 DHCP input queue limit:** Bulk simultaneous DHCP requests (>20/tick) dropped packets; resolved with staggered 12-host-per-tick static→DHCP renewals to reach `488/488`.
4. **7960 STP `*PVID_Inc` on `GF-VOC-SW1`:** Phone internal switches sent VLAN 1 BPDUs on VLAN 50 access ports; resolved with `switchport access vlan 1` + `switchport voice vlan 50`, bringing `VOICE` leases from `14/29` to `29/29`.

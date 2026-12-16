# PLAN — Campus Building Network (Cisco Packet Tracer 9.0.1)

> **Audience:** the executing agent (e.g. Claude Sonnet). Plan written by Opus on 2026-12-16. **Nothing in this plan has been executed yet.**
> **Before you start:** read `MEMORY.md` first, then this file top to bottom. Log every action in `LOG.md` (format in §14). Update `MEMORY.md` at the end of every phase.
> **Golden rule:** the user tests only the final result. Do not finish until every acceptance test in §12 passes and the `.pkt` file reopens with all configs intact.

---

## 0. Table of contents
1. Requirements and device inventory
2. Assumptions (must be logged; change only with the user's approval)
3. Environment facts (checked on the user's PC)
4. Architecture
5. Naming conventions
6. VLAN and IP addressing plan
7. Physical/port map (every cable)
8. IOS configuration templates
9. Build method and tooling (how to drive Packet Tracer)
10. Execution phases (step by step, with exit criteria)
11. Error-handling catalog
12. Verification and acceptance tests
13. Deliverables and repository layout
14. Logging protocol
15. Memory protocol

---

## 1. Requirements and device inventory

### 1.1 Ground floor (GF), unique layout
| Room | Qty | PC | Telephone | LED (TV) | Totals (PC / Tel / LED) |
|---|---|---|---|---|---|
| Conference room | 2 | 0 | 1 each | 1 each | 0 / 2 / 2 |
| Dean office | 3 | 1 each | 1 each | 0 | 3 / 3 / 0 |
| Meeting room | 2 | 0 | 1 each | 1 each | 0 / 2 / 2 |
| HOD office | 1 | 1 | 1 | 1 | 1 / 1 / 1 |
| Director office | 1 | 1 | 1 | 3 | 1 / 1 / 3 |
| Faculty room | 20 | 2 each | 1 each | 0 | 40 / 20 / 0 |
| Common room | 1 | 0 | 0 | 1 | 0 / 0 / 1 |
| **GF total** | | | | | **45 PC / 29 Tel / 9 LED** |

### 1.2 Floor 1 (F1) and Floor 2 (F2): identical layout (per floor)
| Room | PC | LED | Notes |
|---|---|---|---|
| Lab 1 | 50 | 1 | |
| Lab 2 | 40 | 1 | |
| Lab 3 | 30 | 1 | |
| Lab 4 | 52 | 1 | |
| Classrooms ×8 | 0 | 8 (1 each) | |
| IT room | 0 | 0 | 1 server (+ floor distribution switch; the F1 IT room also holds the core) |
| Research Lab 1 | 10 | 1 | |
| Research Lab 2 | 20 | 1 | |
| **Per floor** | **202** | **14** | + 1 server |

### 1.3 Grand totals (the validator in Phase 1 must reproduce these exact numbers)
| Item | Count |
|---|---|
| PCs | 45 + 202 + 202 = **449** |
| IP phones | **29** (GF only) |
| LED displays | 9 + 14 + 14 = **37** |
| Servers | **2** (F1-IT-SRV, F2-IT-SRV) |
| End devices total | **517** |
| Router (2811) | **1** (R-EDGE) |
| Multilayer switches 3560-24PS | **6** (CORE-MLS, GF-DIST, F1-DIST, F2-DIST, GF-VOC-SW1, GF-VOC-SW2) |
| Access switches 2960-24TT | **29** (GF 3 + F1 13 + F2 13) |
| Total network devices | **36** (1 router + 35 switches) |
| Total devices | **553** |
| Total cables | **517 + 31 access uplinks + 3 distribution uplinks + 2 router links = 553** |

---

## 2. Assumptions (log them in LOG.md step P0-01; record in MEMORY.md)
- **A-1:** "Both floors have the following" means **each** of Floor 1 and Floor 2 has 4 labs, 8 classrooms, 1 IT room and 2 research labs. If the user says otherwise, regenerate with the generator (`FLOORS = ["F1"]`). The data model makes this a one-line change.
- **A-2:** Packet Tracer's `TV-PT` has only a **coaxial** port, so it cannot join an Ethernet LAN. Each **LED** is modelled as an Ethernet end device named `*-LED*` (digital-signage display). Model choice order (Phase 0 probe decides): (1) any TV/Display model that has an Ethernet port, (2) `PC-PT` renamed `…-LED…`. Record the chosen model string in MEMORY.md.
- **A-3:** Telephones are **Cisco IP Phone 7960** (VoIP), registered to **CME** on router R-EDGE (2811). They get power over Ethernet from **3560-24PS** switches, so no power adapters are needed.
- **A-4:** There is no Internet/ISP connection (not requested). This is an optional stretch goal in §10 Phase 10, done only after everything else passes.
- **A-5:** One server per IT room (F1 and F2). Server-PT has HTTP enabled by default. DNS is optional (§10 Phase 6.4).
- **A-6:** Logical topology only. The physical workspace (building/floor drawing) is optional.

---

## 3. Environment facts (checked on 2026-12-16; re-check in Phase 0)
| Item | Value |
|---|---|
| OS | Windows 10, PowerShell 5.1 (no `&&`; use `;`) |
| Packet Tracer | **9.0.1.0858** → `C:\Program Files\Cisco Packet Tracer 9.0.1\bin\PacketTracer.exe` |
| PT user dir | `C:\Users\Windows 10\Cisco Packet Tracer 9.0.1\` (has `extensions\`, `saves\`, `logs\`) |
| PTBuilder | **NOT installed** (user `extensions\` folder is empty) |
| Python | 3.11.9 (`python`) |
| Node | not installed (not needed) |
| Git | 2.56.1 |
| Repo | `C:\Users\Windows 10\.gemini\antigravity\scratch\campus-network-cisco\` |

---

## 4. Architecture

### 4.1 Design summary
- **Hierarchical, collapsed-core star with no loops**, so STP stays simple and every link forwards.
- **R-EDGE (2811):** DHCP server for all VLANs, CME/VoIP call control, and voice gateway for VLAN 50.
- **CORE-MLS (3560-24PS):** inter-VLAN routing (SVIs) for every data VLAN, DHCP relay (`ip helper-address`), routed /30 link to R-EDGE.
- **One distribution switch per floor (3560-24PS, Layer 2 only):** trunks to the core and to every access switch.
- **Access switches:** 2960-24TT for PCs and LEDs; **3560-24PS** (PoE) for IP phones.
- **Static routing:** CORE → 10.10.50.0/24 via R-EDGE; R-EDGE → 10.10.0.0/16 via CORE. This is deterministic and needs no routing protocol.
- **Voice VLAN 50 is Layer 2 up to R-EDGE Fa0/1.** R-EDGE is the phones' gateway, DHCP server and CME. This is the most reliable CME pattern in Packet Tracer.

```mermaid
flowchart TD
  R["R-EDGE 2811 (DHCP + CME)"]
  C["CORE-MLS 3560-24PS (Inter-VLAN routing)"]
  R -- "Fa0/0 to Fa0/1 routed 10.10.255.0/30" --- C
  R -- "Fa0/1 to Fa0/2 access VLAN 50" --- C
  C -- "Fa0/3 trunk" --- GD["GF-DIST 3560-24PS"]
  C -- "Gi0/1 trunk" --- F1D["F1-DIST 3560-24PS"]
  C -- "Gi0/2 trunk" --- F2D["F2-DIST 3560-24PS"]
  GD --- GADM["GF-ADM-SW 2960"]
  GD --- GFAC["GF-FAC-SW1/2 2960"]
  GD --- GVOC["GF-VOC-SW1/2 3560-24PS PoE"]
  F1D --- F1L["F1 Lab switches x10"]
  F1D --- F1C["F1-CLS-SW"]
  F1D --- F1R["F1-RL1-SW / F1-RL2-SW"]
  F1D --- F1S["F1-IT-SRV"]
  F2D --- F2L["F2 Lab switches x10"]
  F2D --- F2C["F2-CLS-SW"]
  F2D --- F2R["F2-RL1-SW / F2-RL2-SW"]
  F2D --- F2S["F2-IT-SRV"]
```

### 4.2 Network device list (36)
| Name | Model | Role | Location |
|---|---|---|---|
| R-EDGE | 2811 | DHCP, CME, voice GW | F1 IT room |
| CORE-MLS | 3560-24PS | L3 core | F1 IT room |
| GF-DIST | 3560-24PS | GF distribution | GF |
| GF-ADM-SW | 2960-24TT | Admin PCs + all GF LEDs | GF |
| GF-FAC-SW1, GF-FAC-SW2 | 2960-24TT | Faculty PCs | GF |
| GF-VOC-SW1, GF-VOC-SW2 | 3560-24PS | IP phones (PoE) | GF |
| F1-DIST / F2-DIST | 3560-24PS | Floor distribution | IT rooms |
| Fx-L1-SW1..3 | 2960-24TT | Lab 1 (51 ports) | Fx |
| Fx-L2-SW1..2 | 2960-24TT | Lab 2 (41) | Fx |
| Fx-L3-SW1..2 | 2960-24TT | Lab 3 (31) | Fx |
| Fx-L4-SW1..3 | 2960-24TT | Lab 4 (53) | Fx |
| Fx-CLS-SW | 2960-24TT | 8 classroom LEDs | Fx |
| Fx-RL1-SW | 2960-24TT | Research Lab 1 (11) | Fx |
| Fx-RL2-SW | 2960-24TT | Research Lab 2 (21) | Fx |

3560-24PS count: CORE + 3 DIST + 2 VOC = **6**. 2960 count: GF 3 + F1 13 + F2 13 = **29**. Total switches: **35**. The validator must assert **6 × 3560-24PS, 29 × 2960-24TT, 1 × 2811**.

---

## 5. Naming conventions (Packet Tracer display name = IOS hostname for network devices)
- Prefix = floor: `GF-`, `F1-`, `F2-`. Max 20 chars. Uppercase. No spaces.
- PCs: `GF-DEAN1-PC`, `GF-HOD-PC`, `GF-DIR-PC`, `GF-FAC01-PC1`, `GF-FAC01-PC2` … `GF-FAC20-PC2`, `F1-L1-PC01` … `F1-L1-PC50`, `F1-RL2-PC20`.
- Phones: `GF-CONF1-TEL`, `GF-DEAN2-TEL`, `GF-MEET1-TEL`, `GF-HOD-TEL`, `GF-DIR-TEL`, `GF-FAC07-TEL`.
- LEDs: `GF-CONF1-LED`, `GF-MEET2-LED`, `GF-HOD-LED`, `GF-DIR-LED1..3`, `GF-COMMON-LED`, `F1-L3-LED`, `F1-CR5-LED`, `F1-RL1-LED`.
- Servers: `F1-IT-SRV`, `F2-IT-SRV`.
- Interface descriptions: `TO-<peer>-<peerPort>` on every uplink/trunk.

---

## 6. VLAN and IP addressing plan (supernet 10.10.0.0/16)

| VLAN | Name | Subnet | Gateway (SVI) | Hosts | DHCP excluded |
|---|---|---|---|---|---|
| 10 | GF-ADMIN | 10.10.10.0/24 | 10.10.10.1 (CORE) | 5 PCs | .1–.20 |
| 20 | GF-FACULTY | 10.10.20.0/24 | 10.10.20.1 | 40 PCs | .1–.20 |
| 30 | GF-DISPLAY | 10.10.30.0/24 | 10.10.30.1 | 9 LEDs | .1–.20 |
| 50 | VOICE | 10.10.50.0/24 | **10.10.50.1 (R-EDGE Fa0/1)** | 29 phones | .1–.20 |
| 90 | SERVERS | 10.10.90.0/24 | 10.10.90.1 | 2 servers (static) | n/a |
| 99 | MGMT | 10.10.99.0/24 | 10.10.99.1 | switch SVIs (static) | n/a |
| 110 | F1-LAB1 | 10.10.110.0/24 | 10.10.110.1 | 50 | .1–.20 |
| 111 | F1-LAB2 | 10.10.111.0/24 | 10.10.111.1 | 40 | .1–.20 |
| 112 | F1-LAB3 | 10.10.112.0/24 | 10.10.112.1 | 30 | .1–.20 |
| 113 | F1-LAB4 | 10.10.113.0/24 | 10.10.113.1 | 52 | .1–.20 |
| 114 | F1-RESEARCH | 10.10.114.0/24 | 10.10.114.1 | 30 | .1–.20 |
| 130 | F1-DISPLAY | 10.10.130.0/24 | 10.10.130.1 | 14 LEDs | .1–.20 |
| 210 | F2-LAB1 | 10.10.210.0/24 | 10.10.210.1 | 50 | .1–.20 |
| 211 | F2-LAB2 | 10.10.211.0/24 | 10.10.211.1 | 40 | .1–.20 |
| 212 | F2-LAB3 | 10.10.212.0/24 | 10.10.212.1 | 30 | .1–.20 |
| 213 | F2-LAB4 | 10.10.213.0/24 | 10.10.213.1 | 52 | .1–.20 |
| 214 | F2-RESEARCH | 10.10.214.0/24 | 10.10.214.1 | 30 | .1–.20 |
| 230 | F2-DISPLAY | 10.10.230.0/24 | 10.10.230.1 | 14 LEDs | .1–.20 |
| — | P2P R-EDGE↔CORE | 10.10.255.0/30 | R-EDGE .1, CORE .2 | — | — |

**Static IPs**
| Device | IP | Mask | GW | DNS |
|---|---|---|---|---|
| F1-IT-SRV | 10.10.90.10 | 255.255.255.0 | 10.10.90.1 | 10.10.90.10 |
| F2-IT-SRV | 10.10.90.11 | 255.255.255.0 | 10.10.90.1 | 10.10.90.10 |

**Management SVI (VLAN 99), GW 10.10.99.1 (CORE SVI)**
| Switch | IP | | Switch | IP |
|---|---|---|---|---|
| GF-DIST | 10.10.99.2 | | F1-DIST | 10.10.99.3 |
| F2-DIST | 10.10.99.4 | | GF-ADM-SW | 10.10.99.11 |
| GF-FAC-SW1 | 10.10.99.12 | | GF-FAC-SW2 | 10.10.99.13 |
| GF-VOC-SW1 | 10.10.99.14 | | GF-VOC-SW2 | 10.10.99.15 |
| F1 access (13, in §7 order) | 10.10.99.21 – .33 | | F2 access (13, same order) | 10.10.99.41 – .53 |

**Telephony:** CME source 10.10.50.1 port 2000. Extensions **1001–1029** (auto-assigned). DHCP option 150 = 10.10.50.1.

**Credentials (applied last, in Phase 7):** enable secret `Cisco@123`, console password `Console@123`, VTY password `Vty@123` (telnet). Record them in MEMORY.md and the final report.

---

## 7. Physical/port map (single source of truth; the generator encodes exactly this)

Cable types: switch↔switch = `cross`; router↔switch, switch↔end device = `straight`.

### 7.1 Core and distribution
| A device | A port | B device | B port | Cable | Mode |
|---|---|---|---|---|---|
| R-EDGE | FastEthernet0/0 | CORE-MLS | FastEthernet0/1 | straight | routed /30 |
| R-EDGE | FastEthernet0/1 | CORE-MLS | FastEthernet0/2 | straight | CORE: access VLAN 50 |
| CORE-MLS | FastEthernet0/3 | GF-DIST | GigabitEthernet0/1 | cross | trunk |
| CORE-MLS | GigabitEthernet0/1 | F1-DIST | GigabitEthernet0/1 | cross | trunk |
| CORE-MLS | GigabitEthernet0/2 | F2-DIST | GigabitEthernet0/1 | cross | trunk |

### 7.2 GF-DIST downlinks (all trunk, `cross`, access side uses GigabitEthernet0/1)
| GF-DIST port | → Switch |
|---|---|
| Fa0/1 | GF-ADM-SW Gi0/1 |
| Fa0/2 | GF-FAC-SW1 Gi0/1 |
| Fa0/3 | GF-FAC-SW2 Gi0/1 |
| Fa0/4 | GF-VOC-SW1 Gi0/1 |
| Fa0/5 | GF-VOC-SW2 Gi0/1 |

### 7.3 F1-DIST / F2-DIST downlinks (identical, replace Fx)
| Dist port | → Switch (Gi0/1) | Mgmt IP F1 / F2 |
|---|---|---|
| Fa0/1 | Fx-L1-SW1 | .21 / .41 |
| Fa0/2 | Fx-L1-SW2 | .22 / .42 |
| Fa0/3 | Fx-L1-SW3 | .23 / .43 |
| Fa0/4 | Fx-L2-SW1 | .24 / .44 |
| Fa0/5 | Fx-L2-SW2 | .25 / .45 |
| Fa0/6 | Fx-L3-SW1 | .26 / .46 |
| Fa0/7 | Fx-L3-SW2 | .27 / .47 |
| Fa0/8 | Fx-L4-SW1 | .28 / .48 |
| Fa0/9 | Fx-L4-SW2 | .29 / .49 |
| Fa0/10 | Fx-L4-SW3 | .30 / .50 |
| Fa0/11 | Fx-CLS-SW | .31 / .51 |
| Fa0/12 | Fx-RL1-SW | .32 / .52 |
| Fa0/13 | Fx-RL2-SW | .33 / .53 |
| Fa0/24 | Fx-IT-SRV (FastEthernet0), **access VLAN 90**, `straight` | — |

### 7.4 GF access ports
**GF-ADM-SW (2960)**
| Port | Device | VLAN |
|---|---|---|
| Fa0/1–3 | GF-DEAN1-PC, GF-DEAN2-PC, GF-DEAN3-PC | 10 |
| Fa0/4 | GF-HOD-PC | 10 |
| Fa0/5 | GF-DIR-PC | 10 |
| Fa0/6–7 | GF-CONF1-LED, GF-CONF2-LED | 30 |
| Fa0/8–9 | GF-MEET1-LED, GF-MEET2-LED | 30 |
| Fa0/10 | GF-HOD-LED | 30 |
| Fa0/11–13 | GF-DIR-LED1, LED2, LED3 | 30 |
| Fa0/14 | GF-COMMON-LED | 30 |
| Fa0/15–24 | unused (shutdown in Phase 7) | — |

**GF-FAC-SW1:** Fa0/(2k−1) = `GF-FACk-PC1`, Fa0/(2k) = `GF-FACk-PC2` for k = 01..10 → Fa0/1–20, VLAN 20.
**GF-FAC-SW2:** same pattern for k = 11..20 → Fa0/1–20, VLAN 20.

**GF-VOC-SW1 (3560-24PS, PoE)** all VLAN 50
| Port | Phone |
|---|---|
| Fa0/1–2 | GF-CONF1-TEL, GF-CONF2-TEL |
| Fa0/3–5 | GF-DEAN1-TEL … GF-DEAN3-TEL |
| Fa0/6–7 | GF-MEET1-TEL, GF-MEET2-TEL |
| Fa0/8 | GF-HOD-TEL |
| Fa0/9 | GF-DIR-TEL |
| Fa0/10–15 | GF-FAC01-TEL … GF-FAC06-TEL |

**GF-VOC-SW2:** Fa0/1–14 = GF-FAC07-TEL … GF-FAC20-TEL, VLAN 50.

### 7.5 Floor access ports (Fx = F1 → VLAN base 110/130; F2 → 210/230)
| Switch | Ports → devices | VLAN |
|---|---|---|
| Fx-L1-SW1 | Fa0/1–24 → Fx-L1-PC01..24 | x10 |
| Fx-L1-SW2 | Fa0/1–24 → PC25..48 | x10 |
| Fx-L1-SW3 | Fa0/1–2 → PC49..50; **Fa0/3 → Fx-L1-LED** | x10; LED x30 |
| Fx-L2-SW1 | Fa0/1–24 → Fx-L2-PC01..24 | x11 |
| Fx-L2-SW2 | Fa0/1–16 → PC25..40; **Fa0/17 → Fx-L2-LED** | x11; LED x30 |
| Fx-L3-SW1 | Fa0/1–24 → Fx-L3-PC01..24 | x12 |
| Fx-L3-SW2 | Fa0/1–6 → PC25..30; **Fa0/7 → Fx-L3-LED** | x12; LED x30 |
| Fx-L4-SW1 | Fa0/1–24 → Fx-L4-PC01..24 | x13 |
| Fx-L4-SW2 | Fa0/1–24 → PC25..48 | x13 |
| Fx-L4-SW3 | Fa0/1–4 → PC49..52; **Fa0/5 → Fx-L4-LED** | x13; LED x30 |
| Fx-CLS-SW | Fa0/1–8 → Fx-CR1-LED..Fx-CR8-LED | x30 |
| Fx-RL1-SW | Fa0/1–10 → Fx-RL1-PC01..10; **Fa0/11 → Fx-RL1-LED** | x14; LED x30 |
| Fx-RL2-SW | Fa0/1–20 → Fx-RL2-PC01..20; **Fa0/21 → Fx-RL2-LED** | x14; LED x30 |

End-device port names: PC-PT/Server-PT = `FastEthernet0`. IP Phone 7960 = **confirm in the Phase 0 probe** (expected `Switch`, the network-facing port; the other port is `PC`). LED model = as decided by the probe.

### 7.6 Canvas layout (logical workspace coordinates)
- Core zone: R-EDGE (1900, 40), CORE-MLS (1900, 160).
- Floor bands: **GF y=300–1000, F1 y=1100–1900, F2 y=2000–2800**. Floor DIST at (1900, band_top). Access switches on one row at band_top+150, x = 150 + i×300.
- Endpoints under their switch: 6 columns × 45 px, rows of 45 px starting at switch_y+90.
- If the probe shows the canvas cannot reach x≈4000 / y≈2800: reduce the step to 220 px and the grid to 35 px. Log the change in MEMORY.md.

---

## 8. IOS configuration templates
> The generator produces one block per device, writes it to `configs/<NAME>.txt`, and sends it with `configureIosDevice`. Every block **ends with `end` + `write memory`**: PT reloads **startup-config** when a .pkt is reopened. **Do not** put `enable secret` in these blocks (see §11 E-07); it is added in Phase 7.

### 8.1 R-EDGE (2811)
```
enable
configure terminal
hostname R-EDGE
no ip domain-lookup
interface FastEthernet0/0
 description TO-CORE-MLS-Fa0/1
 ip address 10.10.255.1 255.255.255.252
 no shutdown
interface FastEthernet0/1
 description VOICE-GW-VLAN50
 ip address 10.10.50.1 255.255.255.0
 no shutdown
exit
ip route 10.10.0.0 255.255.0.0 10.10.255.2
! one excluded-address line per DHCP VLAN: 10,20,30,50,110-114,130,210-214,230
ip dhcp excluded-address 10.10.10.1 10.10.10.20
...
ip dhcp pool GF-ADMIN
 network 10.10.10.0 255.255.255.0
 default-router 10.10.10.1
 dns-server 10.10.90.10
! ...repeat for every DHCP VLAN (pool name = VLAN name)...
ip dhcp pool VOICE
 network 10.10.50.0 255.255.255.0
 default-router 10.10.50.1
 option 150 ip 10.10.50.1
exit
telephony-service
 max-ephones 30
 max-dn 30
 ip source-address 10.10.50.1 port 2000
 auto assign 1 to 30
exit
ephone-dn 1
 number 1001
exit
! ...ephone-dn 2..29 → 1002..1029...
end
write memory
```
Notes: set `max-dn` **before** creating ephone-dn entries. If `max-ephones 30` is rejected, run `max-ephones ?` and use the highest allowed value ≥ 29.

### 8.2 CORE-MLS (3560-24PS)
```
enable
configure terminal
hostname CORE-MLS
no ip domain-lookup
ip routing
vlan 10
 name GF-ADMIN
! ...all 18 VLANs from §6 (incl. 50, 90, 99)...
exit
interface FastEthernet0/1
 description TO-R-EDGE-Fa0/0
 no switchport
 ip address 10.10.255.2 255.255.255.252
 no shutdown
interface FastEthernet0/2
 description TO-R-EDGE-Fa0/1-VOICE
 switchport mode access
 switchport access vlan 50
 spanning-tree portfast
interface FastEthernet0/3
 description TO-GF-DIST-Gi0/1
 switchport trunk encapsulation dot1q
 switchport mode trunk
interface GigabitEthernet0/1
 description TO-F1-DIST-Gi0/1
 switchport trunk encapsulation dot1q
 switchport mode trunk
interface GigabitEthernet0/2
 description TO-F2-DIST-Gi0/1
 switchport trunk encapsulation dot1q
 switchport mode trunk
interface Vlan10
 ip address 10.10.10.1 255.255.255.0
 ip helper-address 10.10.255.1
 no shutdown
! ...SVI + helper for 20,30,110-114,130,210-214,230...
interface Vlan90
 ip address 10.10.90.1 255.255.255.0
 no shutdown
interface Vlan99
 ip address 10.10.99.1 255.255.255.0
 no shutdown
exit
! NO SVI for VLAN 50 (R-EDGE is the voice gateway)
ip route 10.10.50.0 255.255.255.0 10.10.255.1
end
write memory
```

### 8.3 Distribution (GF-DIST / F1-DIST / F2-DIST), Layer 2 only (no `ip routing`)
```
enable
configure terminal
hostname F1-DIST
no ip domain-lookup
! all 18 VLANs
interface GigabitEthernet0/1
 description TO-CORE-MLS
 switchport trunk encapsulation dot1q
 switchport mode trunk
interface range FastEthernet0/1 - 13
 switchport trunk encapsulation dot1q
 switchport mode trunk
interface FastEthernet0/24
 description TO-F1-IT-SRV
 switchport mode access
 switchport access vlan 90
 spanning-tree portfast
interface Vlan99
 ip address 10.10.99.3 255.255.255.0
 no shutdown
exit
ip default-gateway 10.10.99.1
end
write memory
```
GF-DIST: range `FastEthernet0/1 - 5`, no Fa0/24 server port.

### 8.4 Access 2960-24TT (example Fx-L1-SW3)
```
enable
configure terminal
hostname F1-L1-SW3
no ip domain-lookup
! all 18 VLANs (simple and consistent)
interface GigabitEthernet0/1
 description TO-F1-DIST-Fa0/3
 switchport mode trunk
interface range FastEthernet0/1 - 2
 switchport mode access
 switchport access vlan 110
 spanning-tree portfast
interface FastEthernet0/3
 switchport mode access
 switchport access vlan 130
 spanning-tree portfast
interface Vlan99
 ip address 10.10.99.23 255.255.255.0
 no shutdown
exit
ip default-gateway 10.10.99.1
end
write memory
```
**2960 does NOT accept `switchport trunk encapsulation dot1q`.** The generator must emit it only for 3560 models.

### 8.5 Voice access 3560-24PS (GF-VOC-SW1/2)
Same as 8.4, plus `switchport trunk encapsulation dot1q` on Gi0/1, and phone ports:
```
interface range FastEthernet0/1 - 15
 switchport mode access
 switchport access vlan 50
 spanning-tree portfast
```
(Phones are alone on their ports, so untagged access VLAN 50 is used. Alternative if needed: `switchport voice vlan 50`; see E-15.)

### 8.6 Hardening block (Phase 7, all 36 IOS devices)
```
enable
configure terminal
service password-encryption
banner motd #Authorized access only - Campus Network#
line console 0
 password Console@123
 login
line vty 0 4
 password Vty@123
 login
 transport input telnet
exit
interface range <unused access ports>
 shutdown
exit
enable secret Cisco@123
end
write memory
```

---

## 9. Build method and tooling

### 9.1 Primary: PTBuilder (Kim Knight) script module
- Source: https://github.com/kimmknight/PTBuilder → `Builder.pts`. Download with `BypassSandbox: true` (network) **after asking the user's permission**. Save to `tools\Builder.pts` in the repo.
- Install: PT → **Extensions > Scripting > Configure PT Script Modules > Add… → Builder.pts → Start**. Open the editor: **Extensions > Builder Code Editor**.
- API (JavaScript, runs inside PT):
  - `addDevice(name, model, x, y)`
  - `addLink(dev1, port1, dev2, port2, type)` with type `"straight"` | `"cross"`
  - `addModule(dev, slot, module)`
  - `configureIosDevice(name, "multi\nline\ncommands")` (template literals OK)
  - `configurePcIp(name, dhcpBool, ip, mask, gw)`
  - `getDevices([...types])`
- **PT 9 compatibility is unverified.** The Phase 0 probe must confirm it. If it fails, use §9.3 fallback B.

### 9.2 Driving the GUI (the agent must do this; the user only tests)
Order of preference:
1. **An available MCP/bridge for PTBuilder** (e.g. a "packet-tracer-mcp" HTTP bridge). Use it only if it installs cleanly and the user approves the network/port access.
2. **PowerShell UI automation:** `Start-Process` PacketTracer.exe → `System.Windows.Automation` / `WScript.Shell.AppActivate` + `SendKeys` to open menus → `Set-Clipboard -Path scripts\NN.js` content → focus editor → `^a`, `^v` → click **Run**. **Verify every action with a screenshot** (`System.Drawing` CopyFromScreen → `scratch\shots\NN.png`, then `read_file` the PNG).
3. **Human assist (last resort):** if automation is impossible, stop, explain exactly why, and ask the user to paste specific script files. Log this as a deviation.
- **Sign-in:** PT 9 may require a Cisco Networking Academy / Skills for All login. **Never bypass or automate the login.** If a login screen appears, stop and ask the user to sign in.
- GUI launch may need `BypassSandbox: true` if the sandboxed launch fails (try the sandbox first; rule 1).

### 9.3 Fallbacks
- **B (PTBuilder broken on PT 9):** use PT's native script engine (Extensions > Scripting) with a custom `.pts` module calling `ipc.appWindow().getActiveWorkspace().getLogicalWorkspace().addDevice(type, model, x, y)` / `createLink(...)`, and `device.getCommandLine().enterCommand(cmd)`. Write and test a 1-device probe first.
- **C (no scripting at all):** build via GUI automation of drag-and-drop (very slow, last resort). Ask the user before starting.
- Do **not** attempt to hand-craft or decrypt `.pkt` binaries.

### 9.4 Generator (single source of truth), Python 3.11
`generator/topology.py` holds the data model (devices, ports, VLANs, IPs, coordinates) exactly as in §4–§7. `generator/build.py` emits:
- `scripts/00_probe.js`, `01_infra_devices.js`, `02_infra_links.js`, `03_gf_endpoints.js`, `04_f1_endpoints.js`, `05_f2_endpoints.js`, `10_cfg_core_router.js`, `11_cfg_gf.js`, `12_cfg_f1.js`, `13_cfg_f2.js`, `20_hosts_ip.js`, `21_dhcp_retry.js`, `30_hardening.js`
- `configs/<NAME>.txt` (one IOS config per device, for docs and backup)
- `inventory/devices.csv`, `inventory/links.csv`, `inventory/ip_plan.csv`
- `generator/validate.py` **must pass before anything touches PT**: unique names; every (device, port) used at most once; port exists on the model; counts = §1.3 / §4.2 (449/29/37/2/29×2960/6×3560/1×2811/553 links); each access port's VLAN matches the device type; trunk encapsulation lines only for 3560; IP plan has no overlaps; mgmt IPs unique.
- **Chunk rule:** ≤ 150 devices or ≤ 150 links per script file. Endpoint scripts per floor may be split as `04a`, `04b`, and so on.

---

## 10. Execution phases
> After every phase: (1) save the .pkt checkpoint `output\checkpoints\Campus_P<N>.pkt`, (2) `git add -A; git commit -m "Phase N: ..."`, (3) append to LOG.md, (4) update MEMORY.md "Current state" and "Next action".

### Phase 0: Preflight and probe
0.1 Re-check §3 environment facts; log versions.
0.2 Log assumptions A-1..A-6 (LOG step P0-01).
0.3 Ask the user's permission → download Builder.pts → install into PT → Start.
0.4 Launch PT. Handle the sign-in screen per §9.2 and any "What's new"/update dialogs (close them; do not update PT).
0.5 Run `00_probe.js` (hand-written, tiny): add one each of `2811`, `3560-24PS`, `2960-24TT`, `PC-PT`, `Server-PT`, `7960`, candidate LED models (`TV-PT` and any display model); add 1 link of each type; run `configureIosDevice` on 2811 with `no` (setup dialog) + `enable\nconfigure terminal\nhostname PROBE\nend` and confirm the hostname changed; `configurePcIp` static and DHCP; place a device at (4000, 2800).
0.6 Record in MEMORY.md: exact model strings that worked, the IP phone network port name, the LED model decision, whether the 2811 setup dialog needed handling, whether multi-line strings work, the canvas limits, and whether script output/feedback is readable.
0.7 Delete probe devices (File > New, don't save).
**Exit:** all probe items green, or a documented fallback chosen.

### Phase 1: Generator and validation
1.1 Write `generator/topology.py`, `build.py`, `validate.py` per §9.4.
1.2 `python generator\validate.py` → must print `ALL CHECKS PASSED` with the counts.
1.3 Generate scripts/configs/inventory. Spot-check 3 configs against §8.
**Exit:** validator passes; files committed.

### Phase 2: Infrastructure devices and links
2.1 New PT file → save as `output\Campus_Network.pkt` immediately.
2.2 Run `01_infra_devices.js` (36 network devices + 2 servers).
2.3 Run `02_infra_links.js` (38 links = 31 access uplinks + 3 distribution uplinks + 2 router links + 2 server links).
2.4 Screenshot; confirm 38 devices and that no link is missing.
**Exit:** checkpoint P2.

### Phase 3: Endpoints (per floor, chunked)
3.1 `03_gf_endpoints.js` (83 devices + 83 links) → save.
3.2 `04*_f1_endpoints.js` (216 devices + links) → save after each chunk.
3.3 `05*_f2_endpoints.js` (216) → save after each chunk.
3.4 Verify the device count = 553 (use a probe script with `getDevices()` length, or screenshot plus inventory comparison).
**Exit:** checkpoint P3. If PT becomes slow, save, restart PT, reopen and continue (log it).

### Phase 4: IOS configuration
4.1 `10_cfg_core_router.js` (R-EDGE, CORE-MLS). Handle the 2811 setup dialog per the probe result.
4.2 `11_cfg_gf.js`, `12_cfg_f1.js`, `13_cfg_f2.js`.
4.3 Spot-verify on CORE-MLS: `show ip interface brief` (all SVIs up/up except unused), `show interfaces trunk`. On a random access switch: `show vlan brief`.
4.4 Use **Fast Forward Time** (Realtime bar) a few times so STP converges.
**Exit:** checkpoint P4.

### Phase 5: Host addressing
5.1 `20_hosts_ip.js`: servers static (§6); **all** PCs, LEDs and phones → DHCP (`configurePcIp(name, true)`; phones get DHCP automatically).
5.2 Fast-forward time; run `21_dhcp_retry.js`: for any endpoint whose IP is empty or 169.254.x.x, re-apply DHCP (loop at most 3 times). If reading IPs from script is impossible, re-apply DHCP to all hosts once more after convergence.
5.3 On R-EDGE: `show ip dhcp binding`. Target ≥ **515** bindings (486 data + 29 voice).
**Exit:** checkpoint P5.

### Phase 6: Voice and services
6.1 R-EDGE `show ephone registered` / `show ephone` → 29 phones registered with DNs 1001–1029.
6.2 Record a phone directory (name → extension → MAC) in `inventory/phone_directory.csv` (from `show ephone` + phone MACs).
6.3 Test call GF-DEAN1-TEL ↔ GF-FAC10-TEL (dial the extension; check it rings and connects). Screenshot.
6.4 (Optional) DNS on F1-IT-SRV: A records `www.campus.local → 10.10.90.10`, `files.campus.local → 10.10.90.11`. Enable HTTP on both (on by default). Edit `index.html` title "Campus Network – F1/F2 IT Server".
**Exit:** checkpoint P6.

### Phase 7: Hardening and persistence
7.1 Run `30_hardening.js` (§8.6). Unused ports come from inventory (never touch uplinks or used ports).
7.2 `write memory` everywhere (already in the block).
**Exit:** checkpoint P7.

### Phase 8: Full verification (§12) and the reopen test
8.1 Run every test in §12; record PASS/FAIL with evidence (screenshot path or CLI output) in LOG.md.
8.2 Save → close PT → reopen `output\Campus_Network.pkt` → fast-forward → re-run tests T-04, T-06, T-08, T-10.
8.3 Any FAIL → fix via §11 → re-test → log.
**Exit:** 100% PASS.

### Phase 9: Handover
9.1 Write `docs/TEST_GUIDE.md` (how the user tests: device names, credentials, expected outputs).
9.2 Write `docs/FINAL_REPORT.md` (topology, VLAN table, inventory counts, test results, known limitations/assumptions).
9.3 Final `MEMORY.md` state = DONE; final git commit; tell the user the .pkt path.

### Phase 10 (optional, only if the user asks): ISP/Internet simulation, SSH, wireless APs, redundant core links.

---

## 11. Error-handling catalog (symptom → cause → fix). Log every occurrence.
| ID | Symptom | Likely cause | Fix |
|---|---|---|---|
| E-01 | PT login screen | NetAcad sign-in needed | Stop. Ask the user to sign in. Never bypass. |
| E-02 | Builder menu missing | Module not started / PT 9 incompatible | Configure PT Script Modules → Start; else fallback B (§9.3) |
| E-03 | `addDevice` does nothing | Wrong model string | Use the probe-confirmed string from MEMORY.md |
| E-04 | `addLink` fails / red link | Wrong port name, port in use, wrong cable | Check inventory; use `cross` for switch↔switch; confirm port names via probe |
| E-05 | Link amber for ~30 s | STP listening/learning | Fast Forward Time; portfast is on access ports |
| E-06 | Router config garbage | 2811 initial setup dialog | Send `no` + Enter (and Enter for "Press RETURN") before `enable` |
| E-07 | Commands after `enable` fail | `enable secret` already set → password prompt | Hardening is last; if re-config is needed, send `enable\nCisco@123\n` |
| E-08 | `% Invalid input` on trunk encapsulation | 2960 doesn't support it | Generator omits it for 2960 |
| E-09 | 3560 trunk won't form | Missing `encapsulation dot1q` before `mode trunk` | Order: encapsulation, then mode trunk |
| E-10 | SVI down/down | VLAN not created or no active port in VLAN | Create the VLAN on CORE; check trunks carry it (`show int trunk`) |
| E-11 | PC gets 169.254.x.x | DHCP before convergence / helper missing / pool wrong | Check helper on SVI, route on R-EDGE, pool network; re-run `21_dhcp_retry.js` |
| E-12 | PC IP OK, can't ping other VLAN | Wrong GW, `ip routing` missing on CORE | `show ip route` on CORE; fix GW in pool |
| E-13 | DHCP works on CORE VLANs but replies are lost | R-EDGE has no route back to the giaddr | `ip route 10.10.0.0 255.255.0.0 10.10.255.2` |
| E-14 | Phones show "Configuring IP"/no DN | No power, VLAN 50 not reaching R-EDGE, option 150 missing | Check PoE switch model; `show vlan` on CORE (Fa0/2 in VLAN 50); `show ip dhcp binding`; `option 150` |
| E-15 | Phones get IP but don't register | CME source address/`auto assign` / max-dn order | Re-apply telephony-service; `max-dn` before ephone-dn; try `switchport voice vlan 50` on phone ports |
| E-16 | Phone has no power | Not on PoE port | Connect to 3560-24PS; else add power adapter (Physical tab) and log it |
| E-17 | Config lost after reopen | No `write memory` | Re-run config scripts; confirm `show startup-config` |
| E-18 | PT freezes on a big script | Chunk too large | Kill only if not responding > 5 min; reopen last checkpoint; halve the chunk size |
| E-19 | Duplicate device name `X0` | Script re-run without cleanup | Reopen the previous checkpoint and re-run the chunk (scripts are not idempotent) |
| E-20 | Devices overlap / off-canvas | Coordinates out of range | Compress the layout per §7.6 |
| E-21 | Clipboard paste empty | Clipboard set from a sandboxed process / focus lost | Re-set clipboard; AppActivate PT; screenshot to confirm |
| E-22 | Save dialog path issues | Spaces in path | Type the full quoted path; verify with `Test-Path` + LastWriteTime |
| E-23 | `interface range` rejected | Syntax | Use `interface range FastEthernet0/1 - 24` (spaces around `-`) |
| E-24 | `max-ephones 30` rejected | Platform limit | `max-ephones ?` → use the allowed value ≥ 29 |
| E-25 | Gi↔Fa link red | Speed/duplex | Set `speed 100`/`duplex full` on both ends, or move the uplink to Fa0/24 on the access switch (update the generator + inventory) |
| E-26 | Validator count mismatch | Data model bug | Fix topology.py; never patch generated scripts by hand |

General rules: one fix at a time → re-test → log. Never delete the checkpoint history. Never alter the addressing plan without updating `topology.py`, regenerating, and logging a decision in MEMORY.md.

---

## 12. Verification and acceptance tests (all must PASS)
| ID | Test | Expected |
|---|---|---|
| T-01 | Device inventory | 553 devices; counts per §1.3 / §4.2 |
| T-02 | Link status | No red links; all green after fast-forward |
| T-03 | `show vlan brief` on 5 random access switches | Ports in the VLANs of §7 |
| T-04 | `show interfaces trunk` on CORE + 3 DIST | All uplinks trunking, VLANs allowed |
| T-05 | `show ip interface brief` on CORE | SVIs 10,20,30,90,99,110–114,130,210–214,230 up/up; Fa0/1 up |
| T-06 | `show ip dhcp binding` on R-EDGE | ≥ 515 bindings |
| T-07 | `ipconfig` on 1 PC per VLAN (15) | Correct subnet/GW/DNS |
| T-08 | Ping matrix: GF-DEAN1-PC → F1-L1-PC01, F2-RL2-PC20, GF-FAC20-PC2, F1-IT-SRV, F2-CR8-LED, GF-DIR-LED3 | All succeed (the first ping may time out due to ARP) |
| T-09 | Ping from F2-L4-PC52 → 10.10.50.1 and → F1-IT-SRV | Success |
| T-10 | `show ephone registered` | 29 registered, DN 1001–1029 |
| T-11 | Phone call (2 pairs, cross-switch) | Rings + connects |
| T-12 | Browser on GF-HOD-PC → http://10.10.90.10 (and www.campus.local if DNS done) | Page loads |
| T-13 | Telnet from GF-DIR-PC → 10.10.99.31 (F1-CLS-SW) | Password prompt; login with Vty@123 |
| T-14 | Mgmt ping CORE → every 10.10.99.x | All 34 respond |
| T-15 | Reopen test (Phase 8.2) | T-04/06/08/10 still PASS |
| T-16 | `show running-config` vs `configs/<NAME>.txt` (3 devices) | Match |

---

## 13. Deliverables and repository layout
```
campus-network-cisco/
├── PLAN.md                ← this file
├── LOG.md                 ← every step, append-only
├── MEMORY.md              ← project brain/state, updated each phase
├── generator/ topology.py build.py validate.py        (Phase 1)
├── scripts/   00_probe.js … 30_hardening.js           (Phase 1)
├── configs/   <DEVICE>.txt ×36                        (Phase 1)
├── inventory/ devices.csv links.csv ip_plan.csv phone_directory.csv
├── tools/     Builder.pts
├── output/    Campus_Network.pkt  checkpoints/Campus_P2..P8.pkt
├── scratch/   shots/*.png (evidence screenshots)
└── docs/      TEST_GUIDE.md FINAL_REPORT.md            (Phase 9)
```
Final deliverable: **`output\Campus_Network.pkt`** + `docs\TEST_GUIDE.md`.

---

## 14. Logging protocol (LOG.md)
- Append only, never rewrite history. One entry per action (script run, config, fix, test, decision).
- Entry format:
```
### <PHASE>-<NN> | <YYYY-MM-DD HH:MM> | <STATUS: OK|FAIL|FIXED|SKIPPED|DEVIATION>
- Action: what was done
- Command/Script: exact command or file
- Result: observed output (short) / evidence path
- Error: (if any) + catalog ID (E-xx)
- Fix: (if any)
- Next: next step ID
```

## 15. Memory protocol (MEMORY.md)
- Read it before every session/phase. Update it at the end of every phase and after every decision or discovered fact (model strings, port names, quirks).
- Keep "Current state", "Next action", "Discovered facts" and "Decisions" accurate. Executors must resume from "Next action" after any interruption.

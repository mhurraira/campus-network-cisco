# MEMORY — Campus Building Network (Cisco Packet Tracer)

> The project's brain. **Read this first, every session.** Update it at the end of every phase and whenever you discover a fact or make a decision. Keep it short and true; details live in PLAN.md and the history in LOG.md.

---

## 1. Current state
- **Status:** PAUSED BY USER during Phase 5/6 (staggered DHCP). Everything saved and committed.
- **Last completed step:** P5-02 (all 553 devices/links + all 36 IOS configs + all 18 VLANs verified; 300/488 hosts leased; 14/29 phones leased; Campus_Network.pkt saved)
- **Next action:** Open Campus_Network.pkt (if PT closed) -> finish staggered DHCP for remaining ~188 hosts (12-15 hosts/tick, or use static-to-DHCP batches of 12 with ffwd 2 between batches) -> power-cycle 29 phones in 3 batches of 10 (confirm 29/29 registered) -> run Phase 7 hardening (tools\run_phase7.ps1) -> Phase 8 tests T-01..T-16 + reopen test -> Phase 9 docs.
- **Current .pkt:** `C:\Users\Windows 10\.gemini\antigravity\scratch\campus-network-cisco\Campus_Network.pkt` (and checkpoints in `output\checkpoints\`)
- **Last checkpoint:** output\checkpoints\Campus_P5_paused.pkt (identical to Campus_Network.pkt)
- **Blockers:** none known. A possible blocker is the PT 9 sign-in screen (the user must sign in; never bypass it).

## 2. One-paragraph project summary
Build in Cisco Packet Tracer 9.0.1 a fully working campus network for one building: a Ground Floor (admin/faculty: 45 PCs, 29 IP phones, 9 LEDs) and two identical upper floors (each with 4 labs of 50/40/30/52 PCs, 8 classrooms, an IT room with a server, and 2 research labs of 10/20 PCs, plus an LED in each lab, classroom and research lab). Design: R-EDGE 2811 (DHCP + CME) → CORE-MLS 3560-24PS (inter-VLAN routing) → per-floor DIST 3560-24PS → access 2960-24TT (PoE 3560-24PS for phones). 18 VLANs on 10.10.0.0/16. Built by a Python generator that outputs PTBuilder JavaScript run inside PT. The user only tests the final .pkt.

## 3. Key numbers (validator must match)
| Item | Count |
|---|---|
| PCs | 449 (GF 45, F1 202, F2 202) |
| IP phones (7960) | 29 (GF) |
| LEDs | 37 (GF 9, F1 14, F2 14) |
| Servers | 2 (10.10.90.10, .11) |
| 2811 / 3560-24PS / 2960-24TT | 1 / 6 / 29 |
| Total devices / links | 553 / 553 |
| DHCP bindings expected | ≥ 515 |
| Phone extensions | 1001–1029 |

## 4. Addressing cheat-sheet
- VLAN n → 10.10.n.0/24, GW 10.10.n.1 on CORE-MLS (**except VLAN 50: GW 10.10.50.1 on R-EDGE Fa0/1, no SVI on CORE**).
- VLANs: 10 GF-ADMIN, 20 GF-FACULTY, 30 GF-DISPLAY, 50 VOICE, 90 SERVERS, 99 MGMT, 110–114 F1 LAB1-4/RESEARCH, 130 F1-DISPLAY, 210–214 F2 LAB1-4/RESEARCH, 230 F2-DISPLAY.
- P2P: R-EDGE Fa0/0 10.10.255.1/30 ↔ CORE Fa0/1 10.10.255.2/30 (routed, `no switchport`).
- Routes: CORE `ip route 10.10.50.0/24 → 10.10.255.1`; R-EDGE `ip route 10.10.0.0/16 → 10.10.255.2`.
- DHCP: all pools on R-EDGE; CORE SVIs use `ip helper-address 10.10.255.1`; excluded .1–.20; DNS 10.10.90.10; voice pool option 150 = 10.10.50.1.
- Mgmt: CORE .99.1, GF-DIST .2, F1-DIST .3, F2-DIST .4, GF access .11–.15, F1 access .21–.33, F2 access .41–.53.
- Credentials (Phase 7): enable `Cisco@123`, console `Console@123`, vty `Vty@123`.

## 5. Decisions (ID | decision | reason)
- D-01 | Star topology without redundant links | No STP loops, deterministic, fewer failure modes in PT.
- D-02 | DHCP + CME on R-EDGE 2811 | Router-based pools are scriptable via CLI; server DHCP needs the GUI.
- D-03 | Voice VLAN 50 is L2 to R-EDGE Fa0/1 | The most reliable CME registration pattern in PT.
- D-04 | LEDs = Ethernet end devices named `*-LED*` (`TV-PT` is coax-only) | They must be pingable network endpoints. Final model chosen by the Phase 0 probe.
- D-05 | Phones on 3560-24PS (PoE) as untagged access VLAN 50 | No power adapters needed; phones are alone on their ports.
- D-06 | Static routing instead of OSPF | Only 2 L3 devices; deterministic.
- D-07 | All 18 VLANs created on every switch | Consistent; no VTP risk.
- D-08 | Enable secret applied LAST (Phase 7) | Prevents the scripted `enable` from hanging on a password prompt.
- D-09 | Every config block ends with `write memory` | PT loads startup-config when a .pkt is reopened.
- D-10 | Python generator = single source of truth; never hand-edit generated scripts | Avoids drift; the validator checks counts and ports.
- D-11 | Assumption A-1: each upper floor has the full set (4 labs, 8 classrooms, IT room, 2 research labs) | From "Both floor have following"; change via `FLOORS` in topology.py if the user disagrees.

## 6. Discovered facts (executor: fill these in during Phase 0)
| Fact | Value | Source/step |
|---|---|---|
| PT version | 9.0.1.0858 | PLAN-02 |
| PT exe | C:\Program Files\Cisco Packet Tracer 9.0.1\bin\PacketTracer.exe | PLAN-02 |
| PT user dir | C:\Users\Windows 10\Cisco Packet Tracer 9.0.1\ | PLAN-02 |
| Python | 3.11.9 | PLAN-02 |
| PTBuilder installed? | Yes (2026.12.15.1) | P0-04 |
| PTBuilder works on PT 9? | Yes (Builder Code Editor CWebView) | P0-04 |
| Sign-in required at launch? | Yes (user signed in) | P0-03/04 |
| Model string: router | `2811` (confirmed) | P0-04 |
| Model string: MLS | `3560-24PS` (confirmed) | P0-04 |
| Model string: access | `2960-24TT` (confirmed) | P0-04 |
| Model string: PC / Server | `PC-PT` / `Server-PT` (confirmed) | P0-04 |
| Model string: IP phone | `7960` (confirmed) | P0-04 |
| IP phone network port name | `Switch` (confirmed; `Port 1` failed) | P0-04 |
| LED model chosen | `PC-PT` (`TV-PT` is coax-only) | P0-04 |
| 2811 setup dialog must be answered? | No (PTBuilder auto-handles it) | P0-04 |
| Multi-line configureIosDevice works? | Yes (`\n` separated) | P0-04 |
| Can scripts read back IPs/CLI output? | Export button reads full topology+running-config+PC IPs | P0-04 |
| Canvas reaches (4000,2800)? | Yes (confirmed at 3999,2800) | P0-04 |
| Gi↔Fa copper link comes up? | Yes (cross cable confirmed) | P0-04 |
| GUI automation method that worked | UIA (`tools\pt_ctrl.ps1`) + real mouse clicks on WebView buttons | P0-04 |

## 7. Known gotchas (learned and anticipated)
1. 2960 rejects `switchport trunk encapsulation dot1q`; 3560 **requires** it before `switchport mode trunk`.
2. The 2811 may show "initial configuration dialog?" → answer `no`.
3. After `enable secret` exists, `enable` prompts for a password; this breaks scripts.
4. Hosts set to DHCP before STP convergence get 169.254.x.x; fast-forward time and re-apply DHCP.
5. `max-dn` must be set before creating `ephone-dn`s.
6. Use `interface range FastEthernet0/1 - 24` (spaces around the dash).
7. Scripts are NOT idempotent: re-running an addDevice chunk creates duplicates. Reopen the previous checkpoint instead.
8. Large scripts can freeze PT: keep ≤150 devices/links per chunk and save after each.
9. Never bypass the PT/NetAcad login; never decrypt or hand-craft .pkt files.
10. PowerShell 5.1: no `&&`; paths contain spaces (`Windows 10`), so always quote them.

## 8. Phase checklist (tick as completed; mirror LOG.md)
- [x] PLAN: Plan, log, memory, repo created (Opus)
- [x] P0: Preflight and probe (PTBuilder 2026.12.15.1 verified, probe passed)
- [x] P1: Generator + validator pass
- [x] P2: Infrastructure devices + links
- [x] P3: Endpoints GF / F1 / F2
- [x] P4: IOS configuration (all 36 devices verified, all 18 VLANs forwarding, 0 down links)
- [ ] P5: Host addressing (DHCP ≥ 515 bindings)
- [ ] P6: Voice (29 registered) + services
- [ ] P7: Hardening + write memory
- [ ] P8: All tests T-01..T-16 PASS + reopen test
- [ ] P9: Handover docs, final commit

## 9. Resume protocol (after any interruption)
1. Read §1 "Current state" and the last 5 LOG.md entries.
2. Open the last checkpoint `.pkt` (never rebuild from scratch unless no checkpoint exists).
3. Continue from "Next action". Log `DEVIATION` if anything differs from the plan.

## 10. Quick Q&A (for fast recall)
- *Where are DHCP pools?* R-EDGE. *Who routes between VLANs?* CORE-MLS (except voice → R-EDGE).
- *Why no SVI 50?* R-EDGE Fa0/1 is the voice gateway and CME.
- *Where do servers plug in?* Fx-DIST Fa0/24, VLAN 90.
- *Lab LED ports?* L1-SW3 Fa0/3, L2-SW2 Fa0/17, L3-SW2 Fa0/7, L4-SW3 Fa0/5, RL1-SW Fa0/11, RL2-SW Fa0/21 → VLAN x30.
- *What does the user test?* `output\Campus_Network.pkt` using `docs\TEST_GUIDE.md`.

## 11. Execution-time notes (Sonnet)
- Links total = 553 (31 access uplinks incl. 2 voice 3560s + 3 dist + 2 router + 517 endpoint links). PLAN math was right; validator corrected.
- Script names differ slightly from PLAN 9.4: 03_ep_00..07 (endpoints, 70 per chunk), 21_dhcp_00..03, 30_harden_{core_router,gf,f1,f2}.js. Run order: 01,02,03_ep_*,10,11,12,13,20,21_*,(wait/ffwd),30_*.
- Sandbox has an isolated desktop: screenshots/GUI control of PT only work with BypassSandbox:true. Screenshot helper: System.Drawing CopyFromScreen to scratch\shots\*.png (screen is 1280x720).
- Constants still guesses: PHONE_PORT='Port 1', LED_MODEL='PC-PT'.


## 12. Critical PT 9 + IPC discoveries (from P4-P5)
- **3560-24PS & 2811 IOS syntax:** MUST put explicit `exit` after every `vlan X / name Y` block AND after every `interface ...` block. Already fixed in `generator\topology.py`.
- **Direct PT IPC access:** PTBuilder scripts can call `ipc.network()`, `dev.getCommandLine()`, `dev.getPort("FastEthernet0").getIpAddress()`, and write results via `ipc.systemFileManager().writePlainTextToFile(...)`.
- **PT 2811 DHCP queue limit:** Sending >15-20 DHCP Discovers in the same simulation tick drops excess packets. Always enable DHCP in batches of 12-15 hosts with `ffwd 2` between batches; for phones, power-cycle in 3 batches of 10 (`setPower(false)` -> `ffwd 2` -> `setPower(true)` in batches of 10 -> `ffwd 5`).
- **Static->DHCP toggle:** Must be separated by at least 1 `ffwd` tick (same-tick toggle is a no-op).
- **Save path:** User requested active file directly at `C:\Users\Windows 10\.gemini\antigravity\scratch\campus-network-cisco\Campus_Network.pkt` (checkpoints also mirrored in `output\checkpoints\`).

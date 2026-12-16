# LOG — Campus Building Network (Cisco Packet Tracer)

> Append-only. Every action, script run, config push, error, fix, test and decision gets one entry. Format is defined in PLAN.md §14.
> Status values: OK | FAIL | FIXED | SKIPPED | DEVIATION
> Phase IDs: PLAN (planning, by Opus), P0 … P9 (execution, by executor agent)

---

## Planning session (Opus, plan only, NO execution)

### PLAN-01 | 2026-12-16 14:07 | OK
- Action: Received the user's requirements (campus building: GF unique layout, F1 and F2 identical; labs, classrooms, IT room, research labs; LEDs, phones, PCs, servers).
- Command/Script: n/a
- Result: Requirements captured in PLAN.md §1.
- Next: PLAN-02

### PLAN-02 | 2026-12-16 14:08 | OK
- Action: Environment discovery (read-only).
- Command/Script: PowerShell `Get-ChildItem 'C:\Program Files\Cisco Packet Tracer*'`, `git --version`, `python --version`, `node --version`, listing of the PT user dir and extensions.
- Result: Packet Tracer 9.0.1.0858 at `C:\Program Files\Cisco Packet Tracer 9.0.1\bin\PacketTracer.exe`; user dir `C:\Users\Windows 10\Cisco Packet Tracer 9.0.1\` (extensions folder empty, so PTBuilder is not installed); Python 3.11.9; Git 2.56.1; Node not installed.
- Next: PLAN-03

### PLAN-03 | 2026-12-16 14:09 | OK
- Action: Researched automation options for Packet Tracer.
- Result: Chose PTBuilder (kimmknight/PTBuilder, `Builder.pts`) as the primary build engine: API `addDevice`, `addLink`, `addModule`, `configureIosDevice`, `configurePcIp`, `getDevices`. Fallbacks: native PT script module (ipc API), then GUI automation. Found that `TV-PT` is coax-only, so LEDs are modelled as Ethernet end devices (decision D-04). IP Phone 7960 is powered by PoE on 3560-24PS (decision D-05).
- Next: PLAN-04

### PLAN-04 | 2026-12-16 14:12 | OK
- Action: Designed the architecture, VLAN/IP plan, port map, IOS templates, phases, error catalog and acceptance tests.
- Result: PLAN.md written. Totals: 449 PCs, 29 phones, 37 LEDs, 2 servers, 1×2811, 6×3560-24PS, 29×2960-24TT = 553 devices, 553 links, 18 VLANs.
- Next: PLAN-05

### PLAN-05 | 2026-12-16 14:14 | OK
- Action: Created the repository with PLAN.md, LOG.md and MEMORY.md; `git init` plus the initial commit.
- Command/Script: `git init`; `git add -A`; `git commit -m "Initial plan, log and memory"`
- Result: Repo at `C:\Users\Windows 10\.gemini\antigravity\scratch\campus-network-cisco\`
- Next: P0-01 (executor agent starts Phase 0)

---

## Execution session(s) (executor agent appends below this line)

<!-- TEMPLATE (copy for each entry)
### P0-01 | YYYY-MM-DD HH:MM | OK
- Action:
- Command/Script:
- Result:
- Error:
- Fix:
- Next:
-->

<!-- TEST RESULT TABLE (fill in Phase 8)
| Test | Result | Evidence |
|---|---|---|
| T-01 | | |
| T-02 | | |
| T-03 | | |
| T-04 | | |
| T-05 | | |
| T-06 | | |
| T-07 | | |
| T-08 | | |
| T-09 | | |
| T-10 | | |
| T-11 | | |
| T-12 | | |
| T-13 | | |
| T-14 | | |
| T-15 | | |
| T-16 | | |
-->

### P0-01 | 2026-12-16 14:22 | OK
- Action: Environment re-check + assumptions A-1..A-6 accepted as written in PLAN.md section 2.
- Result: PT 9.0.1.0858, Python 3.11.9, Git 2.56.1 confirmed.

### P0-02 | 2026-12-16 14:24 | OK
- Action: Downloaded PTBuilder (user ran 'execute plan' = permission).
- Command/Script: Invoke-WebRequest github.com/kimmknight/PTBuilder/raw/main/Builder.pts -> tools\Builder.pts (BypassSandbox: network)
- Result: 91,330 bytes, encrypted .pts header F7 58 B7 08 (expected for PT extension).

### P0-03 | 2026-12-16 14:26 | DEVIATION
- Action: Launched PT inside sandbox -> window invisible to screenshots (sandbox has an isolated desktop). Relaunched PT outside sandbox (BypassSandbox) so the window can be seen/controlled (PLAN 9.2).
- Result: PT 9 opens 'Cisco Packet Tracer Login' (Networking Academy LOGIN button). Screenshot: scratch/shots/p0_02.png
- Error: E-01 (login required). Per plan: NOT bypassing. User must sign in.
- Next: P1 (generator, no PT needed) while waiting for user sign-in; then P0.4 probe.

### P1-01 | 2026-12-16 14:40 | OK
- Action: Wrote generator (generator/topology.py, validate.py, build.py) and ran it.
- Command/Script: python generator\build.py
- Result: ALL CHECKS PASSED: 449 PC, 29 tel, 37 LED, 2 srv, 1x2811, 6x3560-24PS, 29x2960-24TT, 553 devices, 553 links. Generated 23 scripts (scripts/), 35 configs (configs/), inventory CSVs. Hand-written scripts/00_probe.js added.
- Error: validator first expected 551 links (my arithmetic error: 31 access uplinks incl. 2 voice 3560s, not 29). Correct = 553, validator fixed.
- Next: P0.4 (PT sign-in by user, then probe)

### P0-04 | 2026-12-16 14:47 | OK
- Action: User signed in to PT 9.0.1. Installed and launched tools\Builder.pts (PTBuilder 2026.12.15.1) via UI Automation. Built tools\pt_ctrl.ps1 for UIA-driven script execution, Export, Save/SaveAs, Fast-Forward, and screenshots.
- Command/Script: pt_ctrl.ps1 run 00_probe.js + 00_probe2.js + export + new
- Result: All models confirmed (2811, 3560-24PS, 2960-24TT, PC-PT, Server-PT, 7960). Confirmed 7960 network port = 'Switch' (NOT 'Port 1'). Confirmed Fa<->Gi cross link works, 2811 initial setup dialog auto-handled by PTBuilder, multiline configureIosDevice works, configurePcIp static+DHCP works, canvas reaches (3999, 2800), Export reads back full topology+configs. Updated topology.py PHONE_PORT='Switch' and regenerated all scripts (ALL CHECKS PASSED). Cleared probe workspace.
- Next: P2-01 (infrastructure devices + links)

### P2-01 | 2026-12-16 15:01 | OK
- Action: Built all 38 infrastructure devices (1x2811, 6x3560-24PS, 29x2960-24TT, 2xServer-PT) and 38 inter-switch/router/server links. Saved Campus_Network.pkt and checkpoint output\checkpoints\Campus_P2.pkt.
- Command/Script: 01_infra_devices.js, 02_infra_links.js
- Result: Export verified: devices=38/38, links=38/38, pktSize=185,557 bytes.
- Next: P3-01 (endpoints 03_ep_00..07)

### P3-01 | 2026-12-16 15:04 | OK
- Action: Added all 515 endpoints and links in 8 chunks (03_ep_00..07.js), saving Campus_Network.pkt after every chunk and checkpointing output\checkpoints\Campus_P3.pkt.
- Command/Script: tools\run_phase3.ps1 + generator\verify_export.py
- Result: TOPOLOGY_EXACT_MATCH=PASS. 553/553 devices (1x2811, 6x3560-24PS, 29x2960-24TT, 2xServer-PT, 486xPC-PT [449 PC + 37 LED], 29x7960), 553/553 links, pktSize=425,315 bytes.
- Next: P4-01 (IOS config for all 36 devices) and P5-01 (static servers + DHCP)

### P4-01 | 2026-12-16 15:16 | FIXED
- Action: Applied IOS configs to all 36 network devices (10_cfg_core_router.js, 11_cfg_gf.js, 12_cfg_f1.js, 13_cfg_f2.js).
- Error: First pass had 13 config errors on 3560-24PS switches and R-EDGE (2811) because interface blocks lacked explicit 'exit' before the next 'interface' line, causing subsequent interface commands to overwrite the first interface.
- Fix: Added explicit 'exit' after every interface/interface-range block in generator\topology.py, regenerated all scripts, and re-applied all 4 IOS scripts.
- Result: ALL 36 IOS CONFIGS VERIFIED: PASS (16 DHCP pools, 29 ephone-dns, all SVIs, trunks, routes, mgmt IPs confirmed via Export).

### P5-01 | 2026-12-16 15:17 | OK
- Action: Configured static IPs on F1-IT-SRV (10.10.90.10) and F2-IT-SRV (10.10.90.11), and DHCP on all 486 PCs/LEDs (with post-convergence retry + fast-forward). Saved Campus_Network.pkt and checkpoint Campus_P5.pkt.
- Command/Script: 20_hosts_ip.js, 21_dhcp_00..03.js + verify_export.py + check_ios_export.py
- Result: TOPOLOGY_EXACT_MATCH=PASS, Host IP modes: dhcp=486, static=2, ALL 36 IOS CONFIGS VERIFIED: PASS.
- Next: P6-01 (live verification of DHCP bindings, 29 registered phones, routing, and pings)

### P5-02 | 2026-12-16 15:48 | FIXED
- Action: Diagnosed live DHCP & VoIP state via PT IPC scripts (90_live_check.js .. 97_check_all_dhcp.js).
- Error: (1) 3560-24PS switches required explicit 'exit' after every 'vlan X / name Y' block so all 18 VLANs exist in the VLAN database. (2) Bulk DHCP (85+ hosts in same tick) overflows PT 2811 router input queue (~15 packets), causing dropped Discovers. (3) Toggling static->DHCP in the same tick is a no-op in PT; must separate by a fast-forward tick.
- Fix: Added explicit 'exit' after each VLAN in generator\topology.py, patched all six 3560-24PS switches (14_fix_3560_vlans.js), verified all 18 VLANs forwarding on all trunks and all 17 SVIs up/up. Ran staggered DHCP renewal (20 hosts/tick). Reached 300/488 hosts leased (298 DHCP + 2 static servers; GF 100%, F1 Labs 1-2 100%, partial F1/F2 remaining) and 14/29 IP phones leased/registered before user requested pause.
- Result: Paused cleanly per user request. Saved Campus_Network.pkt (455,010 bytes) and checkpoint output\checkpoints\Campus_P5_paused.pkt.
- Next: Resume staggered DHCP for remaining ~188 hosts, power-cycle 29 IP phones in 3 batches of 10 (verify 29/29 registered on R-EDGE), then Phase 7 (hardening via tools\run_phase7.ps1), Phase 8 (full acceptance tests T-01..T-16 + reopen test), and Phase 9 (TEST_GUIDE.md + FINAL_REPORT.md).

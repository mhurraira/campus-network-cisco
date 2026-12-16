$r = 'C:\Users\Windows 10\.gemini\antigravity\scratch\campus-network-cisco'
$pkt = "$r\Campus_Network.pkt"
$ctrl = "$r\tools\pt_ctrl.ps1"

# Phase 4: IOS Configuration
$cfgScripts = @('10_cfg_core_router.js', '11_cfg_gf.js', '12_cfg_f1.js', '13_cfg_f2.js')
foreach ($s in $cfgScripts) {
    Write-Host "=== Running $s ==="
    powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action run -Arg "$r\scripts\$s" -WaitSec 6
    powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action save
    Write-Host "Saved after $s : pktSize=$((Get-Item $pkt).Length) at $(Get-Date -Format 'HH:mm:ss')"
}
powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action ffwd -Count 5
powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action save
Copy-Item -Force $pkt "$r\output\checkpoints\Campus_P4.pkt"
Write-Host "=== Phase 4 checkpoint saved ==="

# Phase 5: Host Addressing (static servers + DHCP all PCs & LEDs)
$hostScripts = @('20_hosts_ip.js', '21_dhcp_00.js', '21_dhcp_01.js', '21_dhcp_02.js', '21_dhcp_03.js')
foreach ($s in $hostScripts) {
    Write-Host "=== Running $s ==="
    powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action run -Arg "$r\scripts\$s" -WaitSec 5
    powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action save
    Write-Host "Saved after $s : pktSize=$((Get-Item $pkt).Length) at $(Get-Date -Format 'HH:mm:ss')"
}
powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action ffwd -Count 6
# Second DHCP pass after convergence (per PLAN 10 Phase 5.2)
foreach ($s in @('21_dhcp_00.js', '21_dhcp_01.js', '21_dhcp_02.js', '21_dhcp_03.js')) {
    Write-Host "=== DHCP Retry $s ==="
    powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action run -Arg "$r\scripts\$s" -WaitSec 4
}
powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action ffwd -Count 5
powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action save
Copy-Item -Force $pkt "$r\output\checkpoints\Campus_P5.pkt"
Write-Host "=== Phase 5 checkpoint saved ==="

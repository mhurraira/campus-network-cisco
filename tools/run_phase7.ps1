$r = 'C:\Users\Windows 10\.gemini\antigravity\scratch\campus-network-cisco'
$pkt = "$r\Campus_Network.pkt"
$ctrl = "$r\tools\pt_ctrl.ps1"

$hardScripts = @('30_harden_core_router.js', '30_harden_gf.js', '30_harden_f1.js', '30_harden_f2.js')
foreach ($s in $hardScripts) {
    Write-Host "=== Hardening $s ==="
    powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action run -Arg "$r\scripts\$s" -WaitSec 5
    powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action save
    Write-Host "Saved after $s : pktSize=$((Get-Item $pkt).Length) at $(Get-Date -Format 'HH:mm:ss')"
}
Copy-Item -Force $pkt "$r\output\checkpoints\Campus_P7.pkt"
Copy-Item -Force $pkt "$r\output\Campus_Network.pkt"
Write-Host "=== Phase 7 complete ==="

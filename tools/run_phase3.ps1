$r = 'C:\Users\Windows 10\.gemini\antigravity\scratch\campus-network-cisco'
$pkt = "$r\Campus_Network.pkt"
$ctrl = "$r\tools\pt_ctrl.ps1"

$chunks = Get-ChildItem "$r\scripts\03_ep_*.js" | Sort-Object Name
foreach ($c in $chunks) {
    Write-Host "=== Running $($c.Name) ==="
    powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action run -Arg $c.FullName -WaitSec 5
    powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action save
    Write-Host "Saved $($c.Name): pktSize=$((Get-Item $pkt).Length) at $(Get-Date -Format 'HH:mm:ss')"
}
Copy-Item -Force $pkt "$r\output\checkpoints\Campus_P3.pkt"
powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action export -Arg "$r\scratch\exp_p3.js" -WaitSec 8
python "$r\generator\verify_export.py" "$r\scratch\exp_p3.js"

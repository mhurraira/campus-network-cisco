$r = 'C:\Users\Windows 10\.gemini\antigravity\scratch\campus-network-cisco'
$pkt = "$r\Campus_Network.pkt"
$ctrl = "$r\tools\pt_ctrl.ps1"

Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Windows.Forms, System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class SpU {
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
    [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int cx, int cy, uint f);
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] public static extern void mouse_event(int f, int x, int y, int d, int e);
}
"@
[SpU]::SetProcessDPIAware() | Out-Null

# 0. Start Packet Tracer cleanly if not running
$existing = Get-Process PacketTracer -ErrorAction SilentlyContinue
if (-not $existing) {
    Start-Process 'C:\Program Files\Cisco Packet Tracer 9.0.1\bin\PacketTracer.exe' -ArgumentList "`"$pkt`""
    Start-Sleep -Seconds 25
}

$root = [System.Windows.Automation.AutomationElement]::RootElement
$ptPids = (Get-Process PacketTracer).Id

function Find-Win($cls) {
    foreach ($w in $root.FindAll([System.Windows.Automation.TreeScope]::Children, [System.Windows.Automation.Condition]::TrueCondition)) {
        if (($ptPids -contains $w.Current.ProcessId) -and ($w.Current.ClassName -eq $cls -or $w.Current.Name -eq $cls)) { return $w }
    }
    return $null
}

function Click-El($el) {
    $rc = $el.Current.BoundingRectangle
    $cx = [int]($rc.Left + $rc.Width / 2); $cy = [int]($rc.Top + $rc.Height / 2)
    [SpU]::SetCursorPos($cx, $cy) | Out-Null
    Start-Sleep -Milliseconds 60
    [SpU]::mouse_event(2,0,0,0,0); Start-Sleep -Milliseconds 30; [SpU]::mouse_event(4,0,0,0,0)
}

function Drag-Rect($x1, $y1, $x2, $y2) {
    [SpU]::SetCursorPos([int]$x1, [int]$y1) | Out-Null
    Start-Sleep -Milliseconds 70
    [SpU]::mouse_event(2,0,0,0,0)
    Start-Sleep -Milliseconds 80
    [SpU]::SetCursorPos([int]$x2, [int]$y2) | Out-Null
    Start-Sleep -Milliseconds 80
    [SpU]::mouse_event(4,0,0,0,0)
    Start-Sleep -Milliseconds 100
}

# 1. Clear old shifted rectangles (all 553 devices & 28 clean notes are ALREADY saved in Campus_Network.pkt!)
powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action run -Arg "$r\scripts\99_clear_rects.js" -WaitSec 3

# 2. Minimize Builder (NEVER close!) + Zoom Reset + take a 100% closeup screenshot of F1 Lab 1 first!
$wv = Find-Win 'CWebView'
if ($wv) { [SpU]::ShowWindow([IntPtr]$wv.Current.NativeWindowHandle, 6) | Out-Null }
$pt = Find-Win 'CAppWindow'
[SpU]::SetForegroundWindow([IntPtr]$pt.Current.NativeWindowHandle) | Out-Null
Start-Sleep -Milliseconds 300

# Zoom Reset + Zoom Out 11 times (fits ~8400x3550 cleanly inside 1920x634!)
$zr = $pt.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Zoom Reset')))
$zo = $pt.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Zoom Out')))
$zr.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke()
Start-Sleep -Milliseconds 300
for ($i = 0; $i -lt 11; $i++) {
    $zo.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke()
    Start-Sleep -Milliseconds 180
}
Start-Sleep -Milliseconds 400

# Exact measured transform at Zoom Out 11x (10.000% exact zoom):
$scale = 0.100000; $offX = 757.5; $offY = 296.0
Write-Host "Using exact calibrated transform: scale=$scale offX=$offX offY=$offY"

# 3. Open Palette Dialog via Tools -> Drawing Palette ...
$pd = Find-Win 'Palette Dialog'
if (-not $pd) {
    $toolsMenu = $pt.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.AndCondition(
        (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::MenuItem)),
        (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Tools'))
    )))
    $toolsMenu.GetCurrentPattern([System.Windows.Automation.ExpandCollapsePattern]::Pattern).Expand()
    Start-Sleep -Milliseconds 350
    $dp = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.AndCondition(
        (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::MenuItem)),
        (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Drawing Palette ...'))
    )))
    Click-El $dp
    Start-Sleep -Milliseconds 700
    $pd = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Palette Dialog')))
}
# Dock Palette Dialog at bottom-right out of the way (1420, 740)
[SpU]::SetWindowPos([IntPtr]$pd.Current.NativeWindowHandle, [IntPtr](-1), 1420, 740, 0, 0, 1) | Out-Null
Start-Sleep -Milliseconds 250

foreach ($nm in @('Fill Color', 'Rectangle')) {
    $el = $pd.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, $nm)))
    Click-El $el
    Start-Sleep -Milliseconds 120
}

function Set-FillHex($hex) {
    $h = $hex.TrimStart('#')
    $rr = [Convert]::ToInt32($h.Substring(0,2), 16).ToString()
    $gg = [Convert]::ToInt32($h.Substring(2,2), 16).ToString()
    $bb = [Convert]::ToInt32($h.Substring(4,2), 16).ToString()
    $sfc = $pd.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Select Fill Color')))
    [SpU]::SetForegroundWindow([IntPtr]$pd.Current.NativeWindowHandle) | Out-Null
    Start-Sleep -Milliseconds 80
    Click-El $sfc
    Start-Sleep -Milliseconds 350
    $cd = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Select Color')))
    if (-not $cd) { Start-Sleep -Milliseconds 350; $cd = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Select Color'))) }
    [SpU]::SetForegroundWindow([IntPtr]$cd.Current.NativeWindowHandle) | Out-Null
    Start-Sleep -Milliseconds 120
    foreach ($pair in @(@('Red:',$rr), @('Green:',$gg), @('Blue:',$bb))) {
        $sp = $cd.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, $pair[0])))
        $rs = $sp.Current.BoundingRectangle
        [SpU]::SetCursorPos([int]($rs.Left + 15), [int]($rs.Top + $rs.Height / 2)) | Out-Null
        [SpU]::mouse_event(2,0,0,0,0); [SpU]::mouse_event(4,0,0,0,0)
        Start-Sleep -Milliseconds 50
        [Windows.Forms.SendKeys]::SendWait('^a')
        Start-Sleep -Milliseconds 40
        [Windows.Forms.SendKeys]::SendWait($pair[1])
        Start-Sleep -Milliseconds 60
    }
    $okBtn = $cd.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'OK')))
    Click-El $okBtn
    Start-Sleep -Milliseconds 180
}

# 4. Draw all 28 boxes from scratch/room_boxes.json!
$json = Get-Content "$r\scratch\room_boxes.json" -Raw | ConvertFrom-Json
foreach ($b in $json.boxes) {
    $lbl = $b[0]; $hex = $b[1]
    $sx1 = [Math]::Max(5, [int]($b[2] * $scale + $offX))
    $sy1 = [Math]::Max(188, [int]($b[3] * $scale + $offY))
    $sx2 = [Math]::Min(1910, [int]($b[4] * $scale + $offX))
    $sy2 = [Math]::Min(808, [int]($b[5] * $scale + $offY))
    Set-FillHex $hex
    Drag-Rect $sx1 $sy1 $sx2 $sy2
    Write-Host "Drew $lbl ($hex) -> ($sx1,$sy1)-($sx2,$sy2)"
}

# Close Palette Dialog & press Esc
$closePd = $pd.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Close')))
if ($closePd) { Click-El $closePd }
Start-Sleep -Milliseconds 250
[Windows.Forms.SendKeys]::SendWait('{ESC}')
Start-Sleep -Milliseconds 300

# Save Campus_Network.pkt + mirror
powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action save | Out-Null
Copy-Item -Force $pkt "$r\output\Campus_Network.pkt"
Copy-Item -Force $pkt "$r\output\checkpoints\Campus_P9_spacious.pkt"

# Capture overview screenshot
$sc = [Windows.Forms.Screen]::PrimaryScreen.Bounds
$bmp2 = New-Object Drawing.Bitmap $sc.Width, $sc.Height
$g2 = [Drawing.Graphics]::FromImage($bmp2); $g2.CopyFromScreen($sc.Left, $sc.Top, 0, 0, $bmp2.Size)
$bmp2.Save("$r\scratch\shots\spacious_overview.png")
Write-Host "DONE! Saved Campus_Network.pkt ($((Get-Item $pkt).Length) bytes) & spacious_overview.png!"

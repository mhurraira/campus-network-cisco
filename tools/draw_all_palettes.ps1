Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Windows.Forms, System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class DrawP {
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int cx, int cy, uint f);
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] public static extern void mouse_event(int f, int x, int y, int d, int e);
}
"@
[DrawP]::SetProcessDPIAware() | Out-Null

$r = 'C:\Users\Windows 10\.gemini\antigravity\scratch\campus-network-cisco'
$pkt = "$r\Campus_Network.pkt"
$ctrl = "$r\tools\pt_ctrl.ps1"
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
    [DrawP]::SetCursorPos($cx, $cy) | Out-Null
    Start-Sleep -Milliseconds 60
    [DrawP]::mouse_event(2,0,0,0,0); Start-Sleep -Milliseconds 30; [DrawP]::mouse_event(4,0,0,0,0)
}

function Drag-Rect($x1, $y1, $x2, $y2) {
    [DrawP]::SetCursorPos([int]$x1, [int]$y1) | Out-Null
    Start-Sleep -Milliseconds 70
    [DrawP]::mouse_event(2,0,0,0,0)
    Start-Sleep -Milliseconds 80
    [DrawP]::SetCursorPos([int]$x2, [int]$y2) | Out-Null
    Start-Sleep -Milliseconds 80
    [DrawP]::mouse_event(4,0,0,0,0)
    Start-Sleep -Milliseconds 100
}

$pt = Find-Win 'CAppWindow'
[DrawP]::SetForegroundWindow([IntPtr]$pt.Current.NativeWindowHandle) | Out-Null
Start-Sleep -Milliseconds 300

# 0. Dismiss any open #32770 confirmation dialog
$msg = Find-Win '#32770'
if ($msg) {
    $yes = $msg.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Yes')))
    if ($yes) { Click-El $yes } else { [Windows.Forms.SendKeys]::SendWait('{ENTER}') }
    Start-Sleep -Milliseconds 300
}
# 1. Remove the stray blue test rectangle using Delete tool at (700, 315)
[Windows.Forms.SendKeys]::SendWait('{DEL}')
Start-Sleep -Milliseconds 250
[DrawP]::SetCursorPos(700, 315) | Out-Null
Start-Sleep -Milliseconds 80
[DrawP]::mouse_event(2,0,0,0,0); Start-Sleep -Milliseconds 30; [DrawP]::mouse_event(4,0,0,0,0)
Start-Sleep -Milliseconds 300
$msg2 = Find-Win '#32770'
if ($msg2) {
    $yes2 = $msg2.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Yes')))
    if ($yes2) { Click-El $yes2 } else { [Windows.Forms.SendKeys]::SendWait('{ENTER}') }
    Start-Sleep -Milliseconds 300
}
[Windows.Forms.SendKeys]::SendWait('{ESC}')
Start-Sleep -Milliseconds 250

# 2. Open Palette Dialog (only click Draw Rectangle if not already open!) & dock at bottom-right (1420, 620)
$pd = Find-Win 'CPaletteDialog'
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
    if ($dp) { Click-El $dp }
    Start-Sleep -Milliseconds 700
    $pd = Find-Win 'CPaletteDialog'
    if (-not $pd) { $pd = Find-Win 'Palette Dialog' }
    if (-not $pd) {
        $pd = $pt.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Palette Dialog')))
    }
}
if (-not $pd) { throw "Palette Dialog did not open" }
[DrawP]::SetWindowPos([IntPtr]$pd.Current.NativeWindowHandle, [IntPtr](-1), 1420, 620, 0, 0, 1) | Out-Null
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
    [DrawP]::SetForegroundWindow([IntPtr]$pd.Current.NativeWindowHandle) | Out-Null
    Start-Sleep -Milliseconds 80
    Click-El $sfc
    Start-Sleep -Milliseconds 350
    $cd = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Select Color')))
    if (-not $cd) { Start-Sleep -Milliseconds 350; $cd = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Select Color'))) }
    [DrawP]::SetForegroundWindow([IntPtr]$cd.Current.NativeWindowHandle) | Out-Null
    Start-Sleep -Milliseconds 120
    foreach ($pair in @(@('Red:',$rr), @('Green:',$gg), @('Blue:',$bb))) {
        $sp = $cd.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, $pair[0])))
        $rs = $sp.Current.BoundingRectangle
        [DrawP]::SetCursorPos([int]($rs.Left + 15), [int]($rs.Top + $rs.Height / 2)) | Out-Null
        [DrawP]::mouse_event(2,0,0,0,0); [DrawP]::mouse_event(4,0,0,0,0)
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

# Exact calibrated transform for Zoom Out 8x on 1920x1080
$scale = 0.2165
$offX  = 524.0
$offY  = 113.0

# 28 boxes: [Label, HexColor, x1, y1, x2, y2] — distinct, clearly visible colors for every floor & room!
$boxes = @(
    # Outer Floor Bands (3 distinct floor colors)
    @('GROUND FLOOR BAND',    '#fff2cc',   10,  255, 2740,  735),
    @('FLOOR 1 BAND',         '#d9f2e6',  -40, 1050, 3920, 1565),
    @('FLOOR 2 BAND',         '#e2dcf7',  -40, 1950, 3920, 2465),

    # Core / Edge Zone
    @('CORE & EDGE',          '#9ec5e8', 1760,  340, 2080,  420),

    # Ground Floor Rooms (8 distinct room colors)
    @('GF DEAN OFFICES',      '#ff9e8a',   40,  485,  295,  700),
    @('GF HOD OFFICE',        '#ffc278',  320,  485,  515,  700),
    @('GF DIRECTOR OFFICE',   '#ffe066',  540,  485,  805,  700),
    @('GF CONFERENCE ROOMS',  '#f497b6',  830,  485, 1030,  700),
    @('GF MEETING ROOMS',     '#cfa0e8', 1055,  485, 1255,  700),
    @('GF COMMON ROOM',       '#b8e986', 1280,  485, 1445,  700),
    @('GF FACULTY ROOMS',     '#8fd3f4', 1470,  405, 2085,  720),
    @('GF VoIP TELEPHONY',    '#7ee8d8', 2105,  405, 2715,  720),

    # Floor 1 Rooms (8 distinct room colors)
    @('F1 IT ROOM',           '#b0c4de', 1810, 1060, 2290, 1175),
    @('F1 LAB 1',             '#99ccff',  -25, 1200,  765, 1540),
    @('F1 LAB 2',             '#b3b3ff',  870, 1200, 1475, 1540),
    @('F1 LAB 3',             '#ffbb99', 1485, 1200, 2075, 1540),
    @('F1 LAB 4',             '#ff99c2', 2085, 1200, 2945, 1540),
    @('F1 CLASSROOMS 1-8',    '#ffeb80', 2965, 1200, 3270, 1455),
    @('F1 RESEARCH LAB 1',    '#80e5ff', 3285, 1200, 3570, 1455),
    @('F1 RESEARCH LAB 2',    '#85e0a3', 3585, 1200, 3895, 1540),

    # Floor 2 Rooms (8 distinct room colors)
    @('F2 IT ROOM',           '#c2c2d6', 1810, 1960, 2290, 2075),
    @('F2 LAB 1',             '#80d4f0',  -25, 2100,  765, 2440),
    @('F2 LAB 2',             '#d699f0',  870, 2100, 1475, 2440),
    @('F2 LAB 3',             '#ffcc80', 1485, 2100, 2075, 2440),
    @('F2 LAB 4',             '#ffa399', 2085, 2100, 2945, 2440),
    @('F2 CLASSROOMS 1-8',    '#d4f080', 2965, 2100, 3270, 2355),
    @('F2 RESEARCH LAB 1',    '#7ce8cf', 3285, 2100, 3570, 2355),
    @('F2 RESEARCH LAB 2',    '#9ed998', 3585, 2100, 3895, 2440)
)

foreach ($b in $boxes) {
    $lbl = $b[0]; $hex = $b[1]
    $sx1 = [int]($b[2] * $scale + $offX); $sy1 = [Math]::Max(188, [int]($b[3] * $scale + $offY))
    $sx2 = [int]($b[4] * $scale + $offX); $sy2 = [Math]::Max(195, [int]($b[5] * $scale + $offY))
    Set-FillHex $hex
    Drag-Rect $sx1 $sy1 $sx2 $sy2
    Write-Host "Drew $lbl ($hex) -> ($sx1,$sy1)-($sx2,$sy2)"
}

# Close Palette Dialog & switch back to Select tool
$closePd = $pd.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Close')))
if ($closePd) { Click-El $closePd }
Start-Sleep -Milliseconds 250
[Windows.Forms.SendKeys]::SendWait('{ESC}')
Start-Sleep -Milliseconds 300

# Save Campus_Network.pkt + mirror
powershell -NoProfile -ExecutionPolicy Bypass -File $ctrl -Action save | Out-Null
Copy-Item -Force $pkt "$r\output\Campus_Network.pkt"
Copy-Item -Force $pkt "$r\output\checkpoints\Campus_P9_palette.pkt"

# Capture final screenshot
$sc = [Windows.Forms.Screen]::PrimaryScreen.Bounds
$bmp = New-Object Drawing.Bitmap $sc.Width, $sc.Height
$g = [Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($sc.Left, $sc.Top, 0, 0, $bmp.Size)
$bmp.Save("$r\scratch\shots\palette_final.png")
Write-Host "DONE! Saved Campus_Network.pkt ($((Get-Item $pkt).Length) bytes) & palette_final.png"

param(
    [Parameter(Mandatory=$true)][ValidateSet('run','code','export','save','saveas','new','ffwd','shot')]
    [string]$Action,
    [string]$Arg = "",
    [int]$Count = 1,
    [int]$WaitSec = 3
)
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Windows.Forms, System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class Win32 {
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] public static extern void mouse_event(int f, int x, int y, int d, int e);
    [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
}
"@
[Win32]::SetProcessDPIAware() | Out-Null

$root = [System.Windows.Automation.AutomationElement]::RootElement
$ptPids = (Get-Process PacketTracer -ErrorAction SilentlyContinue).Id
if (-not $ptPids) { throw "PacketTracer is not running" }

function Find-Win($className, $nameLike = "*") {
    foreach ($w in $root.FindAll([System.Windows.Automation.TreeScope]::Children, [System.Windows.Automation.Condition]::TrueCondition)) {
        if (($ptPids -contains $w.Current.ProcessId) -and ($w.Current.ClassName -eq $className) -and ($w.Current.Name -like $nameLike)) {
            return $w
        }
    }
    return $null
}

function Find-Btn($parent, $name) {
    $cond = New-Object System.Windows.Automation.AndCondition(
        (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Button)),
        (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, $name))
    )
    return $parent.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $cond)
}

function Click-El($el) {
    if (-not $el) { throw "Element not found for click" }
    $r = $el.Current.BoundingRectangle
    $cx = [int]($r.Left + $r.Width / 2)
    $cy = [int]($r.Top + $r.Height / 2)
    [Win32]::SetCursorPos($cx, $cy) | Out-Null
    Start-Sleep -Milliseconds 120
    [Win32]::mouse_event(2, 0, 0, 0, 0)
    Start-Sleep -Milliseconds 50
    [Win32]::mouse_event(4, 0, 0, 0, 0)
}

function Invoke-El($el) {
    if (-not $el) { throw "Element not found" }
    $el.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke()
}

function Ensure-Builder() {
    $wv = Find-Win 'CWebView'
    if ($wv) { return $wv }
    $pt = Find-Win 'CAppWindow'
    $ext = $pt.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.AndCondition(
        (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::MenuItem)),
        (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Extensions'))
    )))
    $ext.GetCurrentPattern([System.Windows.Automation.ExpandCollapsePattern]::Pattern).Expand()
    Start-Sleep -Milliseconds 400
    $bce = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.AndCondition(
        (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::MenuItem)),
        (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Builder Code Editor'))
    )))
    Invoke-El $bce
    Start-Sleep -Seconds 3
    $wv = Find-Win 'CWebView'
    $dl = (Get-Date).AddSeconds(10)
    while ($wv -and (-not (Find-Btn $wv 'Clear')) -and ((Get-Date) -lt $dl)) { Start-Sleep -Milliseconds 400 }
    return $wv
}

function Get-BuilderStatus($wv) {
    $texts = $wv.FindAll([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Text)))
    $out = @()
    foreach ($t in $texts) { if ($t.Current.Name) { $out += $t.Current.Name } }
    return ($out -join " | ")
}

function Run-Js($jsCode) {
    $wv = Ensure-Builder
    $h = [IntPtr]$wv.Current.NativeWindowHandle
    [Win32]::ShowWindow($h, 9) | Out-Null
    [Win32]::SetWindowPos($h, [IntPtr](-1), 0, 0, 0, 0, 3) | Out-Null
    [Win32]::SetForegroundWindow($h) | Out-Null
    Start-Sleep -Milliseconds 350
    $oldSt = Get-BuilderStatus $wv
    Click-El (Find-Btn $wv 'Clear')
    Start-Sleep -Milliseconds 300
    $edit = $wv.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Edit)))
    Set-Clipboard -Value $jsCode
    Start-Sleep -Milliseconds 200
    Click-El $edit
    Start-Sleep -Milliseconds 250
    [Windows.Forms.SendKeys]::SendWait('^a')
    Start-Sleep -Milliseconds 150
    [Windows.Forms.SendKeys]::SendWait('^v')
    Start-Sleep -Milliseconds 400
    # Verify text actually pasted (fallback to ValuePattern if needed)
    $val = ""
    try { $val = $edit.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern).Current.Value } catch {}
    if (-not $val -or $val.Trim().Length -eq 0) {
        Click-El $edit
        Start-Sleep -Milliseconds 250
        [Windows.Forms.SendKeys]::SendWait('^v')
        Start-Sleep -Milliseconds 400
    }
    Click-El (Find-Btn $wv 'Run')
    Start-Sleep -Seconds $WaitSec
    $deadline = (Get-Date).AddSeconds(60)
    $st = ""
    while ((Get-Date) -lt $deadline) {
        $st = Get-BuilderStatus $wv
        if (($st -ne $oldSt) -and ($st -match 'finished|Ready|Done|Error|Complete')) { break }
        Start-Sleep -Milliseconds 500
    }
    Write-Host "STATUS: $st"
}

switch ($Action) {
    'run' {
        $js = Get-Content -Raw -Path $Arg
        Run-Js $js
    }
    'code' {
        Run-Js $Arg
    }
    'export' {
        $wv = Ensure-Builder
        $h = [IntPtr]$wv.Current.NativeWindowHandle
        [Win32]::ShowWindow($h, 9) | Out-Null
        [Win32]::SetWindowPos($h, [IntPtr](-1), 0, 0, 0, 0, 3) | Out-Null
        [Win32]::SetForegroundWindow($h) | Out-Null
        Start-Sleep -Milliseconds 300
        $oldSt = Get-BuilderStatus $wv
        Click-El (Find-Btn $wv 'Export')
        Start-Sleep -Seconds $WaitSec
        $deadline = (Get-Date).AddSeconds(30)
        while ((Get-Date) -lt $deadline) {
            $st = Get-BuilderStatus $wv
            if (($st -ne $oldSt) -and ($st -match 'Exported')) { break }
            Start-Sleep -Milliseconds 400
        }
        Set-Clipboard -Value " "
        Click-El (Find-Btn $wv 'Copy')
        Start-Sleep -Milliseconds 600
        $val = Get-Clipboard -Raw
        if ($Arg) { Set-Content -Path $Arg -Value $val -Encoding UTF8; Write-Host "Exported $(($val -split "`n").Count) lines ($($val.Length) chars) to $Arg" }
        else { Write-Output $val }
    }
    'ffwd' {
        $pt = Find-Win 'CAppWindow'
        $btn = Find-Btn $pt 'Fast Forward Time (Alt+D)'
        for ($i = 0; $i -lt $Count; $i++) {
            Invoke-El $btn
            Start-Sleep -Milliseconds 600
        }
        Write-Host "Fast-forwarded $Count times"
    }
    'save' {
        $pt = Find-Win 'CAppWindow'
        Invoke-El (Find-Btn $pt 'Save')
        Start-Sleep -Seconds 2
        Write-Host "Saved"
    }
    'saveas' {
        $pt = Find-Win 'CAppWindow'
        [Win32]::SetForegroundWindow([IntPtr]$pt.Current.NativeWindowHandle) | Out-Null
        Start-Sleep -Milliseconds 300
        $fileMenu = $pt.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.AndCondition(
            (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::MenuItem)),
            (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'File'))
        )))
        $fileMenu.GetCurrentPattern([System.Windows.Automation.ExpandCollapsePattern]::Pattern).Expand()
        Start-Sleep -Milliseconds 400
        $saveAs = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.AndCondition(
            (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::MenuItem)),
            (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Save As...'))
        )))
        if (-not $saveAs) {
            $saveAs = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.AndCondition(
                (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::MenuItem)),
                (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Save As ...'))
            )))
        }
        Invoke-El $saveAs
        Start-Sleep -Seconds 2
        $dlg = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.AndCondition(
            (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Window)),
            (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ClassNameProperty, '#32770'))
        )))
        if (-not $dlg) { throw "Save As dialog not found" }
        [Win32]::SetForegroundWindow([IntPtr]$dlg.Current.NativeWindowHandle) | Out-Null
        Start-Sleep -Milliseconds 300
        Set-Clipboard -Value $Arg
        [Windows.Forms.SendKeys]::SendWait('%n')
        Start-Sleep -Milliseconds 250
        [Windows.Forms.SendKeys]::SendWait('^v')
        Start-Sleep -Milliseconds 250
        [Windows.Forms.SendKeys]::SendWait('{ENTER}')
        Start-Sleep -Seconds 2
        $ov = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Confirm Save As')))
        if ($ov) {
            [Win32]::SetForegroundWindow([IntPtr]$ov.Current.NativeWindowHandle) | Out-Null
            Start-Sleep -Milliseconds 200
            [Windows.Forms.SendKeys]::SendWait('%y')
            Start-Sleep -Seconds 2
        }
        Write-Host "SaveAs complete: exists=$(Test-Path $Arg)"
    }
    'new' {
        $wv = Find-Win 'CWebView'
        if ($wv) { [Win32]::SetWindowPos([IntPtr]$wv.Current.NativeWindowHandle, [IntPtr](-2), 0, 0, 0, 0, 3) | Out-Null }
        $pt = Find-Win 'CAppWindow'
        [Win32]::SetForegroundWindow([IntPtr]$pt.Current.NativeWindowHandle) | Out-Null
        Start-Sleep -Milliseconds 200
        Invoke-El (Find-Btn $pt 'New')
        Start-Sleep -Seconds 1
        $noBtn = Find-Btn $pt 'No'
        if (-not $noBtn) {
            foreach ($w in $root.FindAll([System.Windows.Automation.TreeScope]::Children, [System.Windows.Automation.Condition]::TrueCondition)) {
                if (($ptPids -contains $w.Current.ProcessId) -and ($w.Current.ClassName -notin @('CAppWindow','CWebView'))) {
                    $noBtn = Find-Btn $w 'No'
                    if ($noBtn) { break }
                }
            }
        }
        if ($noBtn) { Invoke-El $noBtn; Start-Sleep -Seconds 1 }
        Write-Host "New workspace ready"
    }
    'shot' {
        $wv = Find-Win 'CWebView'
        if ($wv) { [Win32]::SetWindowPos([IntPtr]$wv.Current.NativeWindowHandle, [IntPtr](-2), 0, 0, 0, 0, 3) | Out-Null }
        $pt = Find-Win 'CAppWindow'
        [Win32]::SetForegroundWindow([IntPtr]$pt.Current.NativeWindowHandle) | Out-Null
        Start-Sleep -Milliseconds 400
        $d = 'C:\Users\Windows 10\.gemini\antigravity\scratch\campus-network-cisco\scratch\shots'
        New-Item -ItemType Directory -Force -Path $d | Out-Null
        $sc = [Windows.Forms.Screen]::PrimaryScreen.Bounds
        $b = New-Object Drawing.Bitmap $sc.Width, $sc.Height
        $g = [Drawing.Graphics]::FromImage($b)
        $g.CopyFromScreen($sc.Left, $sc.Top, 0, 0, $b.Size)
        $b.Save("$d\$Arg")
        Write-Host "Shot saved: $d\$Arg"
    }
}

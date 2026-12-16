param([string]$Out = "shot.png", [string]$Keys = "", [int]$Wait = 1500, [string]$Click = "")
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class W { [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
 [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
 [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
 [DllImport("user32.dll")] public static extern void mouse_event(int f,int x,int y,int d,int e); }
"@
[W]::SetProcessDPIAware() | Out-Null
$p = Get-Process PacketTracer | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
if ($p) { [W]::ShowWindow($p.MainWindowHandle, 3) | Out-Null; [W]::SetForegroundWindow($p.MainWindowHandle) | Out-Null }
Start-Sleep -Milliseconds 800
if ($Click) { foreach ($c in $Click.Split(';')) { $xy = $c.Split(','); [W]::SetCursorPos([int]$xy[0], [int]$xy[1]) | Out-Null; Start-Sleep -Milliseconds 200; [W]::mouse_event(2,0,0,0,0); [W]::mouse_event(4,0,0,0,0); Start-Sleep -Milliseconds $Wait } }
if ($Keys) { [Windows.Forms.SendKeys]::SendWait($Keys); Start-Sleep -Milliseconds $Wait }
$d = 'C:\Users\Windows 10\.gemini\antigravity\scratch\campus-network-cisco\scratch\shots'
$s = [Windows.Forms.SystemInformation]::VirtualScreen
$b = New-Object Drawing.Bitmap $s.Width, $s.Height
$g = [Drawing.Graphics]::FromImage($b); $g.CopyFromScreen($s.Left, $s.Top, 0, 0, $b.Size)
$b.Save("$d\$Out"); if ($p) { $p.MainWindowTitle }

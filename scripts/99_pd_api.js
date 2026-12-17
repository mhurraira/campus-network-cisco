var out = [];
var pd = ipc.appWindow().getPaletteDialog();
for (var k in pd) { if (typeof pd[k] === "function") out.push("PD." + k); }
var lw = ipc.appWindow().getActiveWorkspace().getLogicalWorkspace();
// Also search lw for anything with "Rect", "Polygon", "Shape", "Poly", "Draw", "Fill", "Color"
for (var k in lw) { if (/rect|poly|shape|fill|color|draw|ellipse/i.test(k)) out.push("LW." + k); }
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/pd_api.txt", out.sort().join("\n"));

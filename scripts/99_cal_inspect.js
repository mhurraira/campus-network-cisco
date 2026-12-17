var lw = ipc.appWindow().getActiveWorkspace().getLogicalWorkspace();
var ids = lw.getCanvasRectIds();
var out = ["RECTS=" + ids.length];
for (var i = 0; i < ids.length; i++) {
    var d = lw.getRectItemData(ids[i]);
    var ks = [];
    for (var k in d) ks.push(k + "=" + (typeof d[k] === "function" ? "fn" : d[k]));
    out.push("ID=" + ids[i] + " x=" + lw.getCanvasItemX(ids[i]) + " y=" + lw.getCanvasItemY(ids[i]) + " DATA=" + ks.join(";"));
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/cal_inspect.txt", out.join("\n"));

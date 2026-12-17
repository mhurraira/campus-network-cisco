var lw = ipc.appWindow().getActiveWorkspace().getLogicalWorkspace();
var ids = lw.getCanvasRectIds();
var out = ["RECT_COUNT=" + ids.length];
for (var i = 0; i < ids.length; i++) {
    var d = lw.getRectItemData(ids[i]);
    var props = [];
    for (var k in d) { if (typeof d[k] !== "function") props.push(k + "=" + d[k]); }
    out.push("RECT[" + i + "] x=" + lw.getCanvasItemRealX(ids[i]) + " y=" + lw.getCanvasItemRealY(ids[i]) + " props=" + props.join(","));
    lw.removeCanvasItem(ids[i]);
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/cal_rect.txt", out.join("\n"));

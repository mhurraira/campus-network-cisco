var lw = ipc.appWindow().getActiveWorkspace().getLogicalWorkspace();
var ids = lw.getCanvasRectIds();
var out = [];
if (ids.length > 0) {
    var d = lw.getRectItemData(ids[0]);
    out.push("CAL:" + d.x + "," + d.y + "," + d.width + "," + d.height);
    for (var i = 0; i < ids.length; i++) lw.removeCanvasItem(ids[i]);
} else {
    out.push("CAL:NONE");
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/cal_data.txt", out.join("\n"));

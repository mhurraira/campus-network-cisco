var lw = ipc.appWindow().getActiveWorkspace().getLogicalWorkspace();
var ids = lw.getCanvasRectIds();
for (var i = 0; i < ids.length; i++) lw.removeCanvasItem(ids[i]);

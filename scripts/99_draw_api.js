var out = [];
var app = ipc.appWindow();
for (var k in app) { if (/draw|pal|geo|rect|shape|work/i.test(k)) out.push("APP." + k); }
var ws = app.getActiveWorkspace();
for (var k in ws) { if (/draw|pal|geo|rect|shape|note|view/i.test(k)) out.push("WS." + k); }
var lw = ws.getLogicalWorkspace();
var cl = lw.getRootCluster();
for (var k in cl) { if (/draw|rect|note|shape|box|color|fill/i.test(k)) out.push("CL." + k); }
// Test drawLine & addNote signatures by calling addNote
try {
    var noteId = lw.addNote(50, 50, 1, "TEST_NOTE");
    out.push("addNote(x,y,z,txt) -> " + noteId);
    if (noteId) lw.removeCanvasItem(noteId);
} catch (e) { out.push("addNote err: " + e); }
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/draw_api.txt", out.join("\n"));

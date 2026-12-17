// 1. Spread Ground Floor Admin/Room endpoints cleanly into separate non-overlapping room zones
//    (moving icons on the Logical workspace keeps all cables & configs 100% intact)
var lw = ipc.appWindow().getActiveWorkspace().getLogicalWorkspace();

function moveDev(name, x, y) {
    try {
        var dev = ipc.network().getDevice(name);
        if (!dev) return;
        // Move via LogicalWorkspace.moveCanvasItemBy or setCanvasItemRealPos
        if (lw.setCanvasItemRealPos) {
            lw.setCanvasItemRealPos(name, x, y);
        }
    } catch (e) {}
}

// Check which move method works (test on GF-DEAN1-PC)
var out = [];
try {
    var net = ipc.network();
    var d = net.getDevice("GF-DEAN1-PC");
    var m = [];
    for (var k in d) { if (/move|pos|loc|coord/i.test(k)) m.push("DEV." + k); }
    for (var k in lw) { if (/move|pos|loc|coord/i.test(k)) m.push("LW." + k); }
    out.push("MOVE_METHODS: " + m.join(", "));
    // Try moveCanvasItemBy / setCanvasItemRealPos using device name or uuid
    var oldX = lw.getCanvasItemRealX ? lw.getCanvasItemRealX("GF-DEAN1-PC") : "n/a";
    out.push("GF-DEAN1-PC realX=" + oldX);
} catch (e) { out.push("ERR: " + e); }

// 2. Add crisp floor and room notes (remove any old notes first so script is idempotent)
try {
    var oldNotes = lw.getCanvasNoteIds();
    for (var i = 0; i < oldNotes.length; i++) lw.removeCanvasItem(oldNotes[i]);
} catch (e) {}

var notes = [
    // Core
    [1790, 10, "CORE & EDGE ROUTING (R-EDGE + CORE-MLS)"],
    // Floor headers
    [20, 265, "=== GROUND FLOOR (VLAN 10 Admin, 20 Faculty, 30 Display, 50 Voice) ==="],
    [20, 1065, "=== FLOOR 1 (VLAN 110-114 Labs/Research, 130 Display, 90 Servers) ==="],
    [20, 1965, "=== FLOOR 2 (VLAN 210-214 Labs/Research, 230 Display, 90 Servers) ==="],
    // Ground Floor rooms
    [1160, 415, "ADMIN / DEANS (3) / HOD / DIRECTOR / CONF (2) / MEET (2) / COMMON"],
    [1540, 415, "FACULTY ROOMS 1-20 (40 PCs)"],
    [2160, 415, "VoIP TELEPHONY (29 Cisco 7960 Phones, Ext 1001-1029)"],
    // Floor 1 rooms
    [1830, 1065, "F1 IT ROOM (F1-DIST + F1-IT-SRV)"],
    [180, 1210, "F1 LAB 1 (50 PCs + 1 LED)"],
    [1020, 1210, "F1 LAB 2 (40 PCs + 1 LED)"],
    [1620, 1210, "F1 LAB 3 (30 PCs + 1 LED)"],
    [2320, 1210, "F1 LAB 4 (52 PCs + 1 LED)"],
    [2990, 1210, "F1 CLASSROOMS 1-8 (8 LEDs)"],
    [3300, 1210, "F1 RESEARCH LAB 1 (10 PCs + LED)"],
    [3600, 1210, "F1 RESEARCH LAB 2 (20 PCs + LED)"],
    // Floor 2 rooms
    [1830, 1965, "F2 IT ROOM (F2-DIST + F2-IT-SRV)"],
    [180, 2110, "F2 LAB 1 (50 PCs + 1 LED)"],
    [1020, 2110, "F2 LAB 2 (40 PCs + 1 LED)"],
    [1620, 2110, "F2 LAB 3 (30 PCs + 1 LED)"],
    [2320, 2110, "F2 LAB 4 (52 PCs + 1 LED)"],
    [2990, 2110, "F2 CLASSROOMS 1-8 (8 LEDs)"],
    [3300, 2110, "F2 RESEARCH LAB 1 (10 PCs + LED)"],
    [3600, 2110, "F2 RESEARCH LAB 2 (20 PCs + LED)"]
];
var added = 0;
for (var i = 0; i < notes.length; i++) {
    lw.addNote(notes[i][0], notes[i][1], 100, notes[i][2]);
    added++;
}
out.push("ADDED_NOTES=" + added);
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/notes_res.txt", out.join("\n"));

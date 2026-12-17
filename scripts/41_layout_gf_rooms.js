// Group Ground Floor devices into distinct non-overlapping room zones (keeps all cables & configs intact)
var net = ipc.network();
var lw = ipc.appWindow().getActiveWorkspace().getLogicalWorkspace();

function mv(name, x, y) {
    var d = net.getDevice(name);
    if (d && d.moveToLocation) d.moveToLocation(x, y);
}

// Dean Offices (x=60..280, y=540..630)
mv("GF-DEAN1-PC", 80, 540);  mv("GF-DEAN2-PC", 150, 540); mv("GF-DEAN3-PC", 220, 540);
mv("GF-DEAN1-TEL", 80, 620); mv("GF-DEAN2-TEL", 150, 620); mv("GF-DEAN3-TEL", 220, 620);

// HOD Office (x=340..490, y=540..630)
mv("GF-HOD-PC", 360, 540);   mv("GF-HOD-LED", 435, 540);  mv("GF-HOD-TEL", 395, 620);

// Director Office (x=560..790, y=540..630)
mv("GF-DIR-PC", 580, 540);   mv("GF-DIR-TEL", 650, 540);
mv("GF-DIR-LED1", 580, 620); mv("GF-DIR-LED2", 650, 620); mv("GF-DIR-LED3", 720, 620);

// Conference Rooms 1-2 (x=850..1010, y=540..630)
mv("GF-CONF1-LED", 870, 540); mv("GF-CONF2-LED", 950, 540);
mv("GF-CONF1-TEL", 870, 620); mv("GF-CONF2-TEL", 950, 620);

// Meeting Rooms 1-2 (x=1070..1230, y=540..630)
mv("GF-MEET1-LED", 1090, 540); mv("GF-MEET2-LED", 1170, 540);
mv("GF-MEET1-TEL", 1090, 620); mv("GF-MEET2-TEL", 1170, 620);

// Common Room (x=1290..1420, y=540..630)
mv("GF-COMMON-LED", 1340, 580);

// Refresh all notes so every room has its own crisp label
var oldNotes = lw.getCanvasNoteIds();
for (var i = 0; i < oldNotes.length; i++) lw.removeCanvasItem(oldNotes[i]);

var notes = [
    [1790, 5, "CORE & EDGE (R-EDGE + CORE-MLS)"],
    [20, 265, "=== GROUND FLOOR ==="],
    [70, 495, "DEAN OFFICES (1-3)"],
    [350, 495, "HOD OFFICE"],
    [575, 495, "DIRECTOR OFFICE"],
    [855, 495, "CONFERENCE ROOMS (1-2)"],
    [1075, 495, "MEETING ROOMS (1-2)"],
    [1295, 495, "COMMON ROOM"],
    [1540, 415, "FACULTY ROOMS 1-20 (40 PCs)"],
    [2160, 415, "FACULTY VoIP PHONES (20) + PoE SWITCHES"],

    [20, 1065, "=== FLOOR 1 ==="],
    [1830, 1065, "F1 IT ROOM (F1-DIST + F1-IT-SRV)"],
    [180, 1210, "F1 LAB 1 (50 PCs + LED)"],
    [1020, 1210, "F1 LAB 2 (40 PCs + LED)"],
    [1620, 1210, "F1 LAB 3 (30 PCs + LED)"],
    [2320, 1210, "F1 LAB 4 (52 PCs + LED)"],
    [2990, 1210, "F1 CLASSROOMS 1-8 (8 LEDs)"],
    [3300, 1210, "F1 RESEARCH LAB 1 (10 PCs + LED)"],
    [3600, 1210, "F1 RESEARCH LAB 2 (20 PCs + LED)"],

    [20, 1965, "=== FLOOR 2 ==="],
    [1830, 1965, "F2 IT ROOM (F2-DIST + F2-IT-SRV)"],
    [180, 2110, "F2 LAB 1 (50 PCs + LED)"],
    [1020, 2110, "F2 LAB 2 (40 PCs + LED)"],
    [1620, 2110, "F2 LAB 3 (30 PCs + LED)"],
    [2320, 2110, "F2 LAB 4 (52 PCs + LED)"],
    [2990, 2110, "F2 CLASSROOMS 1-8 (8 LEDs)"],
    [3300, 2110, "F2 RESEARCH LAB 1 (10 PCs + LED)"],
    [3600, 2110, "F2 RESEARCH LAB 2 (20 PCs + LED)"]
];
for (var i = 0; i < notes.length; i++) lw.addNote(notes[i][0], notes[i][1], 100, notes[i][2]);
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/gf_layout.txt", "OK notes=" + notes.length);

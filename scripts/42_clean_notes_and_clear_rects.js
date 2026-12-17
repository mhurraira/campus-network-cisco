// Clear all old rectangles & notes, then place clean, well-spaced, cable-free floor & room notes
var lw = ipc.appWindow().getActiveWorkspace().getLogicalWorkspace();

// 1. Remove old rectangles
var rIds = lw.getCanvasRectIds();
for (var i = 0; i < rIds.length; i++) lw.removeCanvasItem(rIds[i]);

// 2. Remove old notes
var nIds = lw.getCanvasNoteIds();
for (var i = 0; i < nIds.length; i++) lw.removeCanvasItem(nIds[i]);

// 3. Place cleanly spaced, cable-free notes (room labels in clean bottom strip inside each box, zero cable overlap!)
var notes = [
    // Core & Edge (cleanly to the right of R-EDGE / CORE-MLS)
    [1980, 55,  "CORE & EDGE\nR-EDGE (2811)\nCORE-MLS (3560)"],

    // Floor Headers (cleanly at top-left of each outer floor band)
    [35,   265, "GROUND FLOOR\nVLAN 10 Admin | VLAN 20 Faculty\nVLAN 30 Display | VLAN 50 Voice"],
    [0,    1060, "FLOOR 1\nVLAN 110-114 Labs & Research\nVLAN 130 Display | VLAN 90 Servers"],
    [0,    1960, "FLOOR 2\nVLAN 210-214 Labs & Research\nVLAN 230 Display | VLAN 90 Servers"],

    // Ground Floor Room Labels (cleanly in bottom strip y=685 below devices, zero cables!)
    [65,   685, "DEAN OFFICES (1-3)\n3 PCs + 3 Phones"],
    [345,  685, "HOD OFFICE\n1 PC + 1 LED + 1 Tel"],
    [590,  685, "DIRECTOR OFFICE\n1 PC + 3 LEDs + 1 Tel"],
    [845,  685, "CONFERENCE (1-2)\n2 LEDs + 2 Phones"],
    [1075, 685, "MEETING (1-2)\n2 LEDs + 2 Phones"],
    [1295, 685, "COMMON\nROOM\n1 LED"],
    [1640, 725, "FACULTY ROOMS 1-20\n40 PCs (2 per room)"],
    [2240, 725, "VoIP TELEPHONY\n20 Faculty Phones + 2 PoE Switches"],

    // Floor 1 Room Labels (IT Room beside server; Labs/Classrooms/RL cleanly below bottom PCs at y=1545!)
    [2300, 1075, "F1 IT ROOM\nF1-DIST + F1-IT-SRV\n(10.10.90.10)"],
    [260,  1545, "F1 LAB 1\n50 PCs + 1 LED (VLAN 110)"],
    [1060, 1545, "F1 LAB 2\n40 PCs + 1 LED (VLAN 111)"],
    [1660, 1545, "F1 LAB 3\n30 PCs + 1 LED (VLAN 112)"],
    [2400, 1545, "F1 LAB 4\n52 PCs + 1 LED (VLAN 113)"],
    [3000, 1455, "F1 CLASSROOMS 1-8\n8 LEDs (VLAN 130)"],
    [3315, 1455, "F1 RESEARCH LAB 1\n10 PCs + 1 LED"],
    [3620, 1545, "F1 RESEARCH LAB 2\n20 PCs + 1 LED"],

    // Floor 2 Room Labels (same clean cable-free positions at y=2445!)
    [2300, 1975, "F2 IT ROOM\nF2-DIST + F2-IT-SRV\n(10.10.90.11)"],
    [260,  2445, "F2 LAB 1\n50 PCs + 1 LED (VLAN 210)"],
    [1060, 2445, "F2 LAB 2\n40 PCs + 1 LED (VLAN 211)"],
    [1660, 2445, "F2 LAB 3\n30 PCs + 1 LED (VLAN 212)"],
    [2400, 2445, "F2 LAB 4\n52 PCs + 1 LED (VLAN 213)"],
    [3000, 2355, "F2 CLASSROOMS 1-8\n8 LEDs (VLAN 230)"],
    [3315, 2355, "F2 RESEARCH LAB 1\n10 PCs + 1 LED"],
    [3620, 2445, "F2 RESEARCH LAB 2\n20 PCs + 1 LED"]
];

for (var i = 0; i < notes.length; i++) {
    lw.addNote(notes[i][0], notes[i][1], 100, notes[i][2]);
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/clean_notes.txt", "CLEARED_RECTS=" + rIds.length + " NOTES=" + notes.length);

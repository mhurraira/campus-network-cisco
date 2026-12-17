var lw = ipc.appWindow().getActiveWorkspace().getLogicalWorkspace();
var m = [];
for (var k in lw) {
    if (typeof lw[k] === "function") m.push(k);
}
m.sort();
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/lw_methods.txt", m.join("\n"));

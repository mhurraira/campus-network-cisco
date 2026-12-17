var net = ipc.network();
var out = [
    "=== F1-L1-PC01 -> GF-DEAN1-PC (10.10.10.21) ===",
    net.getDevice("F1-L1-PC01").getCommandLine().getOutput().slice(-400),
    "=== F2-L4-PC52 -> F1-L1-PC01 (10.10.110.21) ===",
    net.getDevice("F2-L4-PC52").getCommandLine().getOutput().slice(-400),
    "=== GF-DEAN1-PC -> F2-L4-PC52 (10.10.213.72) ===",
    net.getDevice("GF-DEAN1-PC").getCommandLine().getOutput().slice(-400)
];
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/static_pings.txt", out.join("\n"));

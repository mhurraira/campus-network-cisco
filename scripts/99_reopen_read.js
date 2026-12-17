var net = ipc.network();
var out = [
    "=== GF-FAC01-PC1 -> F1-L1-PC01 (10.10.110.21) ===", net.getDevice("GF-FAC01-PC1").getCommandLine().getOutput().slice(-400),
    "=== GF-DEAN1-PC -> F2-L1-PC01 (10.10.210.21) ===", net.getDevice("GF-DEAN1-PC").getCommandLine().getOutput().slice(-400),
    "=== GF-HOD-PC -> R-EDGE (10.10.255.1) ===", net.getDevice("GF-HOD-PC").getCommandLine().getOutput().slice(-400)
];
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/reopen_pings.txt", out.join("\n"));

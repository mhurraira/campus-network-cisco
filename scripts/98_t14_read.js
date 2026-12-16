var o1 = ipc.network().getDevice("GF-DEAN1-PC").getCommandLine().getOutput();
var o2 = ipc.network().getDevice("F2-L4-PC52").getCommandLine().getOutput();
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/t14_clean.txt",
    "=== 10.10.99.3 ===\n" + o1.slice(-500) + "\n=== 10.10.99.31 ===\n" + o2.slice(-500));

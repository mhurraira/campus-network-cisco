var cli = ipc.network().getDevice("GF-DEAN1-PC").getCommandLine();
var out = cli.getOutput ? cli.getOutput() : "";
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/ping_out.txt", out);

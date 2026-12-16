var out = [];
var net = ipc.network();
var devs = ["R-EDGE", "CORE-MLS", "GF-DIST", "GF-VOC-SW1", "GF-VOC-SW2", "F1-DIST", "F2-DIST", "F1-CLS-SW", "F2-RL2-SW"];
var ok = 0;
for (var i = 0; i < devs.length; i++) {
    var d = net.getDevice(devs[i]);
    var cli = d.getCommandLine();
    var buf = "";
    var cb = function(src, args) { buf += args.newOutput; };
    cli.registerEvent("outputWritten", null, cb);
    cli.enterCommand(""); cli.enterCommand("no"); cli.enterCommand(""); cli.enterCommand("Console@123"); cli.enterCommand("enable"); cli.enterCommand("Cisco@123"); cli.enterCommand("end");
    buf = ""; cli.enterCommand("show startup-config | include hostname|enable secret");
    cli.unregisterEvent("outputWritten", null, cb);
    var hasHost = buf.indexOf("hostname " + devs[i]) >= 0;
    var hasSec = buf.indexOf("enable secret") >= 0;
    if (hasHost && hasSec) ok++;
    out.push(devs[i] + ": startup_host=" + hasHost + " startup_secret=" + hasSec);
}
out.push("T-15 NVRAM_STARTUP_PERSISTENCE: " + ok + "/" + devs.length + " -> " + (ok === devs.length ? "PASS" : "CHECK"));
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/nvram_check.txt", out.join("\n"));

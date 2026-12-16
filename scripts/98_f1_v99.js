var out = [];
var net = ipc.network();
function runCli(devName, cmd) {
    var cli = net.getDevice(devName).getCommandLine();
    var buf = "";
    var cb = function(src, args) { buf += args.newOutput; };
    cli.registerEvent("outputWritten", null, cb);
    cli.enterCommand(""); cli.enterCommand("Console@123"); cli.enterCommand("enable"); cli.enterCommand("Cisco@123"); cli.enterCommand("end");
    buf = ""; cli.enterCommand(cmd);
    cli.unregisterEvent("outputWritten", null, cb);
    return buf;
}
out.push("=== CORE-MLS STP VLAN 99 ===");
out.push(runCli("CORE-MLS", "show spanning-tree vlan 99"));
out.push("=== F1-DIST STP VLAN 99 ===");
out.push(runCli("F1-DIST", "show spanning-tree vlan 99"));
out.push("=== F1-DIST show ip route / default-gw ===");
out.push(runCli("F1-DIST", "show running-config | include default-gateway|ip routing"));
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/f1_v99.txt", out.join("\n"));

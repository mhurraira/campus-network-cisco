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
out.push("=== F1-DIST Vlan99 ===");
out.push(runCli("F1-DIST", "show ip interface Vlan99 | include line protocol|Internet address"));
out.push("=== F2-DIST Vlan99 ===");
out.push(runCli("F2-DIST", "show ip interface Vlan99 | include line protocol|Internet address"));
out.push("=== F1-CLS-SW Vlan99 ===");
out.push(runCli("F1-CLS-SW", "show ip interface Vlan99 | include line protocol|Internet address"));
// Re-ping 10.10.110.21 and 10.10.99.3 and 10.10.99.31 with -n 4
var pcli = net.getDevice("GF-DEAN1-PC").getCommandLine();
pcli.enterCommand("ping -n 4 10.10.110.21");
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/t14_diag.txt", out.join("\n"));

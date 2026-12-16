var out = [];
var net = ipc.network();
function runCli(devName, cmd) {
    var cli = net.getDevice(devName).getCommandLine();
    var buf = "";
    var cb = function(src, args) { buf += args.newOutput; };
    cli.registerEvent("outputWritten", null, cb);
    cli.enterCommand("no"); cli.enterCommand(""); cli.enterCommand("enable"); cli.enterCommand("end");
    buf = "";
    cli.enterCommand(cmd);
    cli.unregisterEvent("outputWritten", null, cb);
    return buf;
}
out.push("=== R-EDGE show ephone ===");
out.push(runCli("R-EDGE", "show ephone").substring(0, 1500));
out.push("=== R-EDGE show ip dhcp pool ===");
out.push(runCli("R-EDGE", "show ip dhcp pool").substring(0, 1500));
out.push("=== CORE-MLS show ip route ===");
out.push(runCli("CORE-MLS", "show ip route"));
out.push("=== CORE-MLS ping 10.10.255.1 ===");
out.push(runCli("CORE-MLS", "ping 10.10.255.1"));
out.push("=== CORE-MLS ping 10.10.90.10 ===");
out.push(runCli("CORE-MLS", "ping 10.10.90.10"));
out.push("=== CORE-MLS ping 10.10.10.23 ===");
out.push(runCli("CORE-MLS", "ping 10.10.10.23"));
// Test PC DHCP via configurePcIp(static) first, then we'll switch to dhcp in a second script!
configurePcIp("GF-DIR-LED3", false, "10.10.30.50", "255.255.255.0", "10.10.30.1");
out.push("=== CORE-MLS ping 10.10.30.50 (GF-DIR-LED3 static) ===");
out.push(runCli("CORE-MLS", "ping 10.10.30.50"));
// Check GF-ADM-SW trunk!
out.push("=== GF-ADM-SW show interfaces trunk ===");
out.push(runCli("GF-ADM-SW", "show interfaces trunk"));
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/diag2.txt", out.join("\n"));

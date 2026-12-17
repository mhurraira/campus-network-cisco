var out = [];
var net = ipc.network();
// 1. Check live IPs of GF-FAC01-PC1, GF-DEAN1-PC, F1-L1-PC01, F2-L1-PC01, F1-IT-SRV
var devs = ["GF-FAC01-PC1","GF-DEAN1-PC","GF-HOD-PC","F1-L1-PC01","F1-L2-PC01","F2-L1-PC01","F2-L4-PC52","F1-IT-SRV"];
for (var i = 0; i < devs.length; i++) {
    var d = net.getDevice(devs[i]);
    var p = d.getPort("FastEthernet0");
    out.push("DEV " + devs[i] + " ip=" + p.getIpAddress() + " mask=" + p.getSubnetMask() + " up=" + p.isPortUp());
}
// 2. Check CORE-MLS SVIs & routing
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
out.push("=== CORE-MLS ip routing & Vlan10/20/110/210 ===");
out.push(runCli("CORE-MLS", "show ip interface Vlan20 | include line protocol|Internet address"));
out.push(runCli("CORE-MLS", "show ip interface Vlan110 | include line protocol|Internet address"));
out.push(runCli("CORE-MLS", "show ip route | include C |S "));

// 3. Test real pings from GF-FAC01-PC1 to F1-L1-PC01 (10.10.110.21), F2-L1-PC01 (10.10.210.21), CORE-MLS (10.10.99.1), R-EDGE (10.10.255.1)
net.getDevice("GF-FAC01-PC1").getCommandLine().enterCommand("ping -n 4 10.10.110.21");
net.getDevice("GF-DEAN1-PC").getCommandLine().enterCommand("ping -n 4 10.10.210.21");
net.getDevice("GF-HOD-PC").getCommandLine().enterCommand("ping -n 4 10.10.255.1");
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/reopen_diag.txt", out.join("\n"));

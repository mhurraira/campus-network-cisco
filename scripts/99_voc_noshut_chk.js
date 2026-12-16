var out = [];
var net = ipc.network();
function runCli(devName, cmd) {
    var cli = net.getDevice(devName).getCommandLine();
    var buf = "";
    var cb = function(src, args) { buf += args.newOutput; };
    cli.registerEvent("outputWritten", null, cb);
    cli.enterCommand(""); cli.enterCommand("enable"); cli.enterCommand("end");
    buf = "";
    cli.enterCommand(cmd);
    cli.unregisterEvent("outputWritten", null, cb);
    return buf;
}
out.push("=== GF-VOC-SW1 show spanning-tree vlan 1 ===");
out.push(runCli("GF-VOC-SW1", "show spanning-tree vlan 1"));
out.push("=== GF-VOC-SW1 show spanning-tree vlan 50 ===");
out.push(runCli("GF-VOC-SW1", "show spanning-tree vlan 50"));
out.push("=== R-EDGE VOICE POOL ===");
out.push(runCli("R-EDGE", "show ip dhcp pool VOICE"));
var okPh = 0;
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    if (d.getName().indexOf("-TEL") > 0) {
        var ip = d.getPort("Vlan1").getIpAddress();
        if (ip && ip.indexOf("10.10.50.") === 0) okPh++;
    }
}
out.push("PHONES_VLAN1_IP_OK=" + okPh + "/29");
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/voc_noshut.txt", out.join("\n"));

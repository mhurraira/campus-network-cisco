var out = [];
var net = ipc.network();
var okIp = 0, badIp = [];
var byVlan = {};
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm.indexOf("-PC") > 0 || nm.indexOf("-LED") > 0 || nm.indexOf("-SRV") > 0) {
        var ip = d.getPort("FastEthernet0").getIpAddress();
        if (ip && ip.indexOf("10.10.") === 0) {
            okIp++;
            var v = ip.split(".")[2];
            byVlan[v] = (byVlan[v] || 0) + 1;
        } else {
            badIp.push(nm + ":" + ip);
        }
    }
}
out.push("HOST_IPS_OK=" + okIp + "/488 BAD=" + badIp.length);
out.push("BY_VLAN=" + JSON.stringify(byVlan));
if (badIp.length) out.push("BAD_SAMPLE=" + badIp.slice(0, 20).join(", "));

// Check DHCP server process leases directly if available, plus CLI
var r = net.getDevice("R-EDGE");
var cli = r.getCommandLine();
var buf = "";
var cb = function(src, args) { buf += args.newOutput; };
cli.registerEvent("outputWritten", null, cb);
cli.enterCommand(""); cli.enterCommand("end");
buf = ""; cli.enterCommand("show ip dhcp pool VOICE");
out.push("VOICE_POOL:\n" + buf);
buf = ""; cli.enterCommand("show ephone summary");
out.push("EPHONE_SUMMARY:\n" + buf);
cli.unregisterEvent("outputWritten", null, cb);
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/live_all_dhcp.txt", out.join("\n"));

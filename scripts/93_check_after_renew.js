var out = [];
var net = ipc.network();
var okIp = 0, badIp = [];
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm.indexOf("-PC") > 0 || nm.indexOf("-LED") > 0 || nm.indexOf("-SRV") > 0) {
        var ip = d.getPort("FastEthernet0").getIpAddress();
        if (ip && ip.indexOf("10.10.") === 0) okIp++;
        else badIp.push(nm + ":" + ip);
    }
}
out.push("HOST_IPS_OK=" + okIp + "/488 BAD=" + badIp.length);
if (badIp.length) out.push("BAD_SAMPLE=" + badIp.slice(0, 15).join(", "));

var rcli = net.getDevice("R-EDGE").getCommandLine();
var buf = "";
var cb = function(src, args) { buf += args.newOutput; };
rcli.registerEvent("outputWritten", null, cb);
rcli.enterCommand("no"); rcli.enterCommand(""); rcli.enterCommand("enable"); rcli.enterCommand("end");
buf = ""; rcli.enterCommand("show ephone | include ephone-|REGISTERED|button");
out.push("EPHONE_REG_COUNT=" + ((buf.match(/REGISTERED/g) || []).length));
out.push(buf.substring(0, 2000));
rcli.unregisterEvent("outputWritten", null, cb);
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/live_after_renew.txt", out.join("\n"));

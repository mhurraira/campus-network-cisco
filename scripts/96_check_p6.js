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
rcli.enterCommand("");
rcli.enterCommand("end");
buf = "";
rcli.enterCommand("show ephone");
// If --More-- appears, press Enter/space via enterCommand(" ")
var g = 0;
while (buf.indexOf("--More--") >= 0 && g < 40) {
    buf = buf.replace("--More--", "");
    rcli.enterCommand(" ");
    g++;
}
var reg = (buf.match(/REGISTERED/g) || []).length;
out.push("EPHONES_REGISTERED=" + reg + "/29");
out.push("EPHONE_PREVIEW:\n" + buf.substring(0, 1000));
rcli.unregisterEvent("outputWritten", null, cb);
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/live_p6.txt", out.join("\n"));

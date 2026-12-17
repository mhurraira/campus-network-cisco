var out = [];
var net = ipc.network();
var ok = 0, bad = [];
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm.indexOf("-PC") > 0 || nm.indexOf("-LED") > 0 || nm.indexOf("-SRV") > 0) {
        var ip = d.getPort("FastEthernet0").getIpAddress();
        if (ip && ip.indexOf("10.10.") === 0) ok++;
        else bad.push(nm + ":" + ip);
    }
}
out.push("STATIC_IPS_OK=" + ok + "/488 BAD=" + bad.length);
// Fire cross-floor pings
net.getDevice("F1-L1-PC01").getCommandLine().enterCommand("ping -n 4 10.10.10.21");
net.getDevice("F2-L4-PC52").getCommandLine().enterCommand("ping -n 4 10.10.110.21");
net.getDevice("GF-DEAN1-PC").getCommandLine().enterCommand("ping -n 4 10.10.213.72");
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/static_verify.txt", out.join("\n"));

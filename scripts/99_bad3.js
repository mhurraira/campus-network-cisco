var net = ipc.network();
var bad = [];
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm.indexOf("-PC") > 0 || nm.indexOf("-LED") > 0 || nm.indexOf("-SRV") > 0) {
        var ip = d.getPort("FastEthernet0").getIpAddress();
        if (!ip || ip.indexOf("10.10.") !== 0) bad.push(nm + ":" + ip);
    }
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/bad3.txt", bad.join("\n"));

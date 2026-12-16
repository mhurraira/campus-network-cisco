// Pick up to 12 hosts without a 10.10.x.x IP, save their names to scratch/batch12.json, and set them to static 0.0.0.0
var net = ipc.network();
var batch = [], ok = 0, bad = 0;
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm.indexOf("-PC") > 0 || nm.indexOf("-LED") > 0) {
        var ip = d.getPort("FastEthernet0").getIpAddress();
        if (ip && ip.indexOf("10.10.") === 0) {
            ok++;
        } else {
            bad++;
            if (batch.length < 12) {
                configurePcIp(nm, false, "0.0.0.0", "0.0.0.0", "0.0.0.0");
                batch.push(nm);
            }
        }
    }
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/batch12.txt",
    "OK=" + ok + " BAD=" + bad + " NAMES=" + batch.join(","));

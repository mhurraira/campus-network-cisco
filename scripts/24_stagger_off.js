// Set all hosts without a 10.10.x.x IP to static 0.0.0.0 so we can enable DHCP in staggered batches of 20
var net = ipc.network();
var cnt = 0;
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm.indexOf("-PC") > 0 || nm.indexOf("-LED") > 0) {
        var ip = d.getPort("FastEthernet0").getIpAddress();
        if (!ip || ip.indexOf("10.10.") !== 0) {
            configurePcIp(nm, false, "0.0.0.0", "0.0.0.0", "0.0.0.0");
            cnt++;
        }
    }
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/stagger_off.txt", "" + cnt);

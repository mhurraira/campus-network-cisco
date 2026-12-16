// Enable DHCP on up to 20 hosts that currently have EXACTLY 0.0.0.0 (never re-picks already-enabled hosts)
var net = ipc.network();
var enabled = 0, remZero = 0, remApipa = 0, ok = 0;
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm.indexOf("-PC") > 0 || nm.indexOf("-LED") > 0) {
        var ip = d.getPort("FastEthernet0").getIpAddress();
        if (ip && ip.indexOf("10.10.") === 0) {
            ok++;
        } else if (!ip || ip === "0.0.0.0") {
            remZero++;
            if (enabled < 20) {
                configurePcIp(nm, true);
                enabled++;
            }
        } else {
            remApipa++;
        }
    }
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/stagger_step.txt", "OK=" + ok + " ENABLED=" + enabled + " ZERO=" + remZero + " APIPA=" + remApipa);

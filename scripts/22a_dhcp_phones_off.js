var net = ipc.network();
var pcCount = 0, telCount = 0;
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm.indexOf("-PC") > 0 || nm.indexOf("-LED") > 0) {
        var p = d.getPort("FastEthernet0");
        if (p) {
            var ip = p.getIpAddress();
            if (!ip || ip.indexOf("10.10.") !== 0) {
                p.setDhcpClientFlag(false);
                pcCount++;
            }
        }
    } else if (nm.indexOf("-TEL") > 0) {
        d.setPower(false);
        telCount++;
    }
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/step_a.txt", "OFF_HOSTS=" + pcCount + " OFF_PHONES=" + telCount);

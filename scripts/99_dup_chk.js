var net = ipc.network();
var byIp = {}, dups = [], badGw = [], dhcpOn = [];
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm.indexOf("-PC") > 0 || nm.indexOf("-LED") > 0 || nm.indexOf("-SRV") > 0) {
        var p = d.getPort("FastEthernet0");
        var ip = p.getIpAddress();
        if (p.isDhcpClientOn && p.isDhcpClientOn()) dhcpOn.push(nm + ":" + ip);
        if (ip && ip !== "0.0.0.0") {
            if (byIp[ip]) dups.push(ip + "=(" + byIp[ip] + "," + nm + ")");
            else byIp[ip] = nm;
        }
    }
}
// Also check ipconfig output on GF-FAC03-PC1 and F1-L1-PC28
var c1 = net.getDevice("GF-FAC03-PC1").getCommandLine();
c1.enterCommand("ipconfig");
var c2 = net.getDevice("F1-L1-PC28").getCommandLine();
c2.enterCommand("ipconfig");
var out = [
    "DUPS(" + dups.length + "): " + dups.slice(0, 20).join(", "),
    "DHCP_STILL_ON(" + dhcpOn.length + "): " + dhcpOn.slice(0, 20).join(", "),
    "=== GF-FAC03-PC1 ipconfig ===\n" + c1.getOutput().slice(-300),
    "=== F1-L1-PC28 ipconfig ===\n" + c2.getOutput().slice(-300)
];
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/dup_chk.txt", out.join("\n"));

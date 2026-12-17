var net = ipc.network();
var rem = ["GF-FAC01-PC2","GF-FAC03-PC1","GF-FAC05-PC2","GF-FAC08-PC2","F1-L1-PC28","F1-L1-PC29","F2-L1-PC01","F2-L2-PC10","F2-L2-LED","F2-L4-PC23","F2-RL1-PC01"];
var want = {"10.10.20.22":1,"10.10.20.25":1,"10.10.20.30":1,"10.10.20.36":1,"10.10.110.48":1,"10.10.110.49":1,"10.10.210.21":1,"10.10.211.30":1,"10.10.230.22":1,"10.10.213.43":1,"10.10.214.21":1};
var owners = [], dhcps = [];
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm.indexOf("-PC") > 0 || nm.indexOf("-LED") > 0) {
        var p = d.getPort("FastEthernet0");
        var ip = p.getIpAddress();
        if (want[ip]) owners.push(ip + "->" + nm + "(dhcp=" + p.isDhcpClientOn() + ")");
        if (p.isDhcpClientOn()) dhcps.push(nm + ":" + ip);
    }
}
var out = ["OWNERS: " + owners.join(", "), "DHCPS(" + dhcps.length + "): " + dhcps.join(", ")];
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/owners11.txt", out.join("\n"));

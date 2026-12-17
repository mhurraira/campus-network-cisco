var net = ipc.network();
var out = [];
var fix = [
    ["GF-FAC01-PC2", "10.10.20.62", "255.255.255.0", "10.10.20.1"],
    ["GF-FAC05-PC2", "10.10.20.65", "255.255.255.0", "10.10.20.1"],
    ["GF-FAC08-PC2", "10.10.20.68", "255.255.255.0", "10.10.20.1"]
];
for (var i = 0; i < fix.length; i++) {
    var d = net.getDevice(fix[i][0]);
    var p = d.getPort("FastEthernet0");
    p.setDhcpClientFlag(false);
    configurePcIp(fix[i][0], false, fix[i][1], fix[i][2], fix[i][3]);
    out.push(fix[i][0] + " -> ip=" + p.getIpAddress() + " up=" + p.isPortUp() + " dhcp=" + p.isDhcpClientOn());
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/fix3.txt", out.join("\n"));

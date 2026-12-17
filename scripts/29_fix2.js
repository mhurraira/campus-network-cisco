var net = ipc.network();
var f = [["GF-FAC01-PC2", "10.10.20.62"], ["GF-FAC05-PC2", "10.10.20.65"]];
for (var i = 0; i < f.length; i++) {
    var d = net.getDevice(f[i][0]);
    var p = d.getPort("FastEthernet0");
    p.setDhcpClientFlag(false);
    p.setIpSubnetMask(f[i][1], "255.255.255.0");
    p.setDefaultGateway("10.10.20.1");
    p.setDnsServerIp("10.10.90.10");
}

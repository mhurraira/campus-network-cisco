var net = ipc.network();
var out = [];
var d = net.getDevice("GF-FAC03-PC1");
var p = d.getPort("FastEthernet0");
var m = [];
for (var k in p) { if (/gw|gate|dhcp|ip/i.test(k) && typeof p[k] === "function") m.push(k); }
out.push("PORT_M: " + m.join(", "));
out.push("GF-FAC03-PC1 ip=" + p.getIpAddress() + " gw=" + (p.getDefaultGateway ? p.getDefaultGateway() : "n/a") + " dhcp=" + p.isDhcpClientOn());
var d2 = net.getDevice("GF-FAC01-PC2");
var p2 = d2.getPort("FastEthernet0");
out.push("GF-FAC01-PC2 ip=" + p2.getIpAddress() + " gw=" + (p2.getDefaultGateway ? p2.getDefaultGateway() : "n/a") + " dhcp=" + p2.isDhcpClientOn());
var d3 = net.getDevice("F1-L1-PC28");
var p3 = d3.getPort("FastEthernet0");
out.push("F1-L1-PC28 ip=" + p3.getIpAddress() + " gw=" + (p3.getDefaultGateway ? p3.getDefaultGateway() : "n/a") + " dhcp=" + p3.isDhcpClientOn());
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/gw_chk.txt", out.join("\n"));

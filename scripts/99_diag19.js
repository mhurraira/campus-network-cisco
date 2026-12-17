var net = ipc.network();
var out = [];
var check = ["GF-FAC01-PC2", "GF-FAC03-PC1", "F1-L1-PC28", "F2-L2-PC03", "F2-RL1-PC02"];
for (var i = 0; i < check.length; i++) {
    var d = net.getDevice(check[i]);
    var p = d.getPort("FastEthernet0");
    out.push("=== " + check[i] + " ip=" + p.getIpAddress() + " mask=" + p.getSubnetMask() + " up=" + p.isPortUp() + " dhcp=" + p.isDhcpClientOn() + " ===");
    out.push(d.getCommandLine().getOutput().slice(-250));
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/diag19.txt", out.join("\n"));

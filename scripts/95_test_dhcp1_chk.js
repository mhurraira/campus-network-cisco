var net = ipc.network();
var p = net.getDevice("GF-DIR-LED3").getPort("FastEthernet0");
var out = ["GF-DIR-LED3 IP=" + p.getIpAddress() + " / " + p.getSubnetMask()];
// Also check GF-DEAN1-TEL power/ports/VLAN50 path
var r = net.getDevice("R-EDGE");
var cli = r.getCommandLine();
var buf = "";
var cb = function(src, args) { buf += args.newOutput; };
cli.registerEvent("outputWritten", null, cb);
cli.enterCommand("show ip dhcp binding");
out.push("BINDINGS:\n" + buf);
cli.unregisterEvent("outputWritten", null, cb);
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/test_dhcp1.txt", out.join("\n"));

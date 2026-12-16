var out = [];
var net = ipc.network();
function push(devName, cmds) {
    var cli = net.getDevice(devName).getCommandLine();
    var buf = "";
    var cb = function(src, args) { buf += args.newOutput; };
    cli.registerEvent("outputWritten", null, cb);
    cli.enterCommand(""); cli.enterCommand("enable"); cli.enterCommand("end");
    buf = "";
    for (var i = 0; i < cmds.length; i++) cli.enterCommand(cmds[i]);
    cli.unregisterEvent("outputWritten", null, cb);
    out.push("=== " + devName + " ===\n" + buf);
}
push("GF-VOC-SW1", ["configure terminal", "interface range FastEthernet0/1 - 15", "switchport mode access", "switchport access vlan 1", "switchport voice vlan 50", "spanning-tree portfast", "no shutdown", "exit", "end", "write memory"]);
push("GF-VOC-SW2", ["configure terminal", "interface range FastEthernet0/1 - 14", "switchport mode access", "switchport access vlan 1", "switchport voice vlan 50", "spanning-tree portfast", "no shutdown", "exit", "end", "write memory"]);
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/voc_push.txt", out.join("\n"));

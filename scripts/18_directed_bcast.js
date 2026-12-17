var cli = ipc.network().getDevice("CORE-MLS").getCommandLine();
var buf = "";
var cb = function(src, args) { buf += args.newOutput; };
cli.registerEvent("outputWritten", null, cb);
cli.enterCommand(""); cli.enterCommand("Console@123"); cli.enterCommand("enable"); cli.enterCommand("Cisco@123");
cli.enterCommand("configure terminal");
var vlans = [10,20,30,110,111,112,113,114,130,210,211,212,213,214,230];
buf = "";
for (var i = 0; i < vlans.length; i++) {
    cli.enterCommand("interface Vlan" + vlans[i]);
    cli.enterCommand("ip directed-broadcast");
    cli.enterCommand("exit");
}
cli.enterCommand("end");
cli.enterCommand("write memory");
cli.unregisterEvent("outputWritten", null, cb);
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/dir_bcast.txt", buf);

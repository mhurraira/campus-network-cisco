var net = ipc.network();
var rem = [];
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm.indexOf("-PC") > 0 || nm.indexOf("-LED") > 0) {
        var out = d.getCommandLine().getOutput();
        if (out.indexOf("Reply from 10.10.") < 0) rem.push(nm);
    }
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/rem78.txt", rem.join("\n"));

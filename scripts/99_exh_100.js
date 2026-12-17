var net = ipc.network();
var pass = 0, fail = [];
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm.indexOf("-PC") > 0 || nm.indexOf("-LED") > 0) {
        var out = d.getCommandLine().getOutput();
        if (out.indexOf("Reply from 10.10.") >= 0) pass++;
        else fail.push(nm + ":" + d.getPort("FastEthernet0").getIpAddress());
    }
}
var s1 = net.getDevice("F2-L2-PC01").getCommandLine().getOutput().indexOf("Reply from 10.10.99.14") >= 0;
var s2 = net.getDevice("F2-L2-PC02").getCommandLine().getOutput().indexOf("Reply from 10.10.99.26") >= 0;
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/exh_100.txt",
    "HOSTS_PASS=" + pass + "/486 FAIL=" + fail.length + " " + fail.join(",") + "\nSW2: GF-VOC-SW1=" + s1 + " F1-L3-SW1=" + s2);

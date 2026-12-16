var out = [];
try {
    var net = ipc.network();
    // 1. Check ALL 488 PCs, LEDs, Servers
    var okIp = 0, badIp = [];
    var samples = {};
    var want = {"GF-DEAN1-PC":1,"GF-FAC20-PC2":1,"GF-DIR-LED3":1,"F1-L1-PC01":1,"F1-L2-PC01":1,"F1-L3-PC01":1,"F1-L4-PC01":1,"F1-RL1-PC01":1,"F1-CR1-LED":1,"F2-L1-PC01":1,"F2-L2-PC01":1,"F2-L3-PC01":1,"F2-L4-PC52":1,"F2-RL2-PC20":1,"F2-CR8-LED":1,"F1-IT-SRV":1,"F2-IT-SRV":1};
    for (var i = 0; i < net.getDeviceCount(); i++) {
        var d = net.getDeviceAt(i);
        var nm = d.getName();
        if (nm.indexOf("-PC") > 0 || nm.indexOf("-LED") > 0 || nm.indexOf("-SRV") > 0) {
            var p = d.getPort("FastEthernet0");
            var ip = p.getIpAddress();
            var mask = p.getSubnetMask();
            if (want[nm]) samples[nm] = ip + " / " + mask;
            if (ip && ip.indexOf("10.10.") === 0) okIp++;
            else badIp.push(nm + ":" + ip);
        }
    }
    out.push("HOST_IPS_OK=" + okIp + "/488 BAD=" + badIp.length);
    if (badIp.length > 0) out.push("BAD_HOSTS_SAMPLE=" + badIp.slice(0, 20).join(", "));
    for (var k in samples) out.push("  " + k + " -> " + samples[k]);

    // 2. Helper to run CLI command cleanly (paging through --More--)
    function runCli(devName, cmd) {
        var cli = net.getDevice(devName).getCommandLine();
        var buf = "";
        var cb = function(src, args) { buf += args.newOutput; };
        cli.registerEvent("outputWritten", null, cb);
        cli.enterCommand("no");
        cli.enterCommand("");
        cli.enterCommand("enable");
        cli.enterCommand("end");
        buf = "";
        cli.enterCommand(cmd);
        var guard = 0;
        while (buf.indexOf("--More--") >= 0 && guard < 80) {
            buf = buf.replace("--More--", "");
            cli.enterChar(32); // space
            guard++;
        }
        cli.unregisterEvent("outputWritten", null, cb);
        return buf;
    }

    var bindOut = runCli("R-EDGE", "show ip dhcp binding");
    var bindLines = bindOut.split("\n").filter(function(l){ return l.indexOf("10.10.") >= 0; });
    out.push("R-EDGE_DHCP_BINDINGS=" + bindLines.length);

    var ephOut = runCli("R-EDGE", "show ephone");
    var regMatches = ephOut.match(/REGISTERED/g) || [];
    out.push("R-EDGE_EPHONES_REGISTERED=" + regMatches.length);
    out.push("EPHONE_HEAD:\n" + ephOut.substring(0, 1200));

    var trunkOut = runCli("CORE-MLS", "show interfaces trunk");
    out.push("CORE_TRUNK:\n" + trunkOut);

    var sviOut = runCli("CORE-MLS", "show ip interface brief");
    var sviLines = sviOut.split("\n").filter(function(l){ return l.indexOf("Vlan") >= 0 || l.indexOf("FastEthernet0/1 ") >= 0 || l.indexOf("FastEthernet0/2 ") >= 0; });
    out.push("CORE_SVIS:\n" + sviLines.join("\n"));
} catch (e) {
    out.push("ERR: " + e);
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/live_check.txt", out.join("\n"));

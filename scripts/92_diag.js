var out = [];
try {
    var net = ipc.network();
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
        cli.unregisterEvent("outputWritten", null, cb);
        return buf;
    }
    out.push("CORE_VLAN50:\n" + runCli("CORE-MLS", "show vlan id 50"));
    out.push("CORE_SVI_30:\n" + runCli("CORE-MLS", "show ip interface Vlan30 | include line protocol|Internet address|Helper"));
    out.push("CORE_SVI_110:\n" + runCli("CORE-MLS", "show ip interface Vlan110 | include line protocol|Internet address|Helper"));
    out.push("GF_DIST_TRUNK:\n" + runCli("GF-DIST", "show interfaces trunk"));
    out.push("F1_DIST_TRUNK:\n" + runCli("F1-DIST", "show interfaces trunk"));
    out.push("R_EDGE_ROUTE:\n" + runCli("R-EDGE", "show ip route"));

    // Check IP phone 7960 power & methods
    var tel = net.getDevice("GF-DEAN1-TEL");
    var m = [];
    for (var k in tel) { if (typeof tel[k] === "function" && /power|ip|dhcp|phone|ext|line|port/i.test(k)) m.push(k); }
    out.push("TEL_METHODS: " + m.join(", "));
    out.push("TEL_POWER: " + (tel.getPower ? tel.getPower() : "n/a"));
    out.push("TEL_PORT_UP: " + tel.getPort("Switch").isPortUp());

    // Toggle DHCP on 3 test PCs
    var testPcs = ["GF-DIR-LED3", "F1-L1-PC01", "F2-L4-PC52"];
    for (var i = 0; i < testPcs.length; i++) {
        var pc = net.getDevice(testPcs[i]);
        var p = pc.getPort("FastEthernet0");
        p.setDhcpClientFlag(false);
        p.setDhcpClientFlag(true);
    }
    out.push("TOGGLED_DHCP_ON_3_TEST_PCS");
} catch (e) {
    out.push("ERR: " + e);
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/diag.txt", out.join("\n"));

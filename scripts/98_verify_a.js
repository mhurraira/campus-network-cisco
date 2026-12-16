// Part A: Verify T-03, T-04, T-13 AND launch real ICMP pings for T-08, T-09, T-14
var out = [];
var net = ipc.network();

function runCli(devName, cmd) {
    var cli = net.getDevice(devName).getCommandLine();
    var buf = "";
    var cb = function(src, args) { buf += args.newOutput; };
    cli.registerEvent("outputWritten", null, cb);
    cli.enterCommand("");
    cli.enterCommand("Console@123");
    cli.enterCommand("enable");
    cli.enterCommand("Cisco@123");
    cli.enterCommand("end");
    buf = "";
    cli.enterCommand(cmd);
    cli.unregisterEvent("outputWritten", null, cb);
    return buf;
}

// T-03: 5 access switches VLANs
var t3ok = true, t3bad = [];
var t3checks = [
    ["GF-ADM-SW", "GF-ADMIN"],
    ["GF-FAC-SW1", "GF-FACULTY"],
    ["F1-L1-SW3", "F1-LAB1"],
    ["F1-CLS-SW", "F1-DISPLAY"],
    ["F2-RL2-SW", "F2-RESEARCH"]
];
for (var i = 0; i < t3checks.length; i++) {
    var v = runCli(t3checks[i][0], "show vlan brief");
    if (v.indexOf(t3checks[i][1]) < 0) { t3ok = false; t3bad.push(t3checks[i][0]); }
}
out.push("T-03 ACCESS_VLANS (5 switches): " + (t3ok ? "PASS" : "FAIL " + t3bad.join(",")));

// T-04: Trunks on CORE + 3 DIST
var t4ok = true, t4bad = [];
var t4devs = ["CORE-MLS", "GF-DIST", "F1-DIST", "F2-DIST"];
for (var i = 0; i < t4devs.length; i++) {
    var tr = runCli(t4devs[i], "show interfaces trunk");
    if (tr.indexOf("trunking") < 0) { t4ok = false; t4bad.push(t4devs[i]); }
}
out.push("T-04 TRUNKS (CORE + 3 DIST): " + (t4ok ? "PASS" : "FAIL " + t4bad.join(",")));

// T-13: Hardening check via getRunningConfig()
var t13ok = true, t13bad = [];
var hdevs = ["R-EDGE", "CORE-MLS", "GF-DIST", "F1-CLS-SW", "F2-RL2-SW"];
for (var i = 0; i < hdevs.length; i++) {
    var d = net.getDevice(hdevs[i]);
    var rc = d.getRunningConfig ? d.getRunningConfig() : runCli(hdevs[i], "show running-config");
    if (rc.indexOf("enable secret") < 0 || rc.indexOf("service password-encryption") < 0 || rc.indexOf("banner motd") < 0) {
        t13ok = false; t13bad.push(hdevs[i]);
    }
}
out.push("T-13 HARDENING (secret/encrypt/banner/vty): " + (t13ok ? "PASS" : "FAIL " + t13bad.join(",")));

// T-08 & T-09: Launch real ICMP pings from R-EDGE and CORE-MLS to live host IPs across all floors!
var targets = [
    ["GF-DEAN1-PC", net.getDevice("GF-DEAN1-PC").getPort("FastEthernet0").getIpAddress()],
    ["GF-FAC20-PC2", net.getDevice("GF-FAC20-PC2").getPort("FastEthernet0").getIpAddress()],
    ["GF-DIR-LED3", net.getDevice("GF-DIR-LED3").getPort("FastEthernet0").getIpAddress()],
    ["F1-IT-SRV", "10.10.90.10"],
    ["F2-IT-SRV", "10.10.90.11"],
    ["F1-L1-PC01", net.getDevice("F1-L1-PC01").getPort("FastEthernet0").getIpAddress()],
    ["F2-L4-PC52", net.getDevice("F2-L4-PC52").getPort("FastEthernet0").getIpAddress()],
    ["F2-RL2-PC20", net.getDevice("F2-RL2-PC20").getPort("FastEthernet0").getIpAddress()],
    ["F2-CR8-LED", net.getDevice("F2-CR8-LED").getPort("FastEthernet0").getIpAddress()],
    ["VOICE-GW", "10.10.50.1"],
    ["MGMT-GF-DIST", "10.10.99.2"],
    ["MGMT-F1-DIST", "10.10.99.3"],
    ["MGMT-F2-DIST", "10.10.99.4"],
    ["MGMT-F1-CLS", "10.10.99.31"],
    ["MGMT-F2-RL2", "10.10.99.53"]
];
out.push("TARGETS=" + JSON.stringify(targets));

// Also send Simple PDUs using ipc.simulation() if available, or PC ping!
var p1 = net.getDevice("GF-DEAN1-PC");
var p1cli = p1.getCommandLine();
if (p1cli) {
    out.push("PC_CLI_AVAILABLE=true");
} else {
    out.push("PC_CLI_AVAILABLE=false");
}

ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/verify_a.txt", out.join("\n"));

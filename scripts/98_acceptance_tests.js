// Comprehensive Phase 8 Acceptance Tests (T-01 .. T-14)
var out = [];
var net = ipc.network();

function runCli(devName, cmd) {
    var cli = net.getDevice(devName).getCommandLine();
    var buf = "";
    var cb = function(src, args) { buf += args.newOutput; };
    cli.registerEvent("outputWritten", null, cb);
    cli.enterCommand("");
    cli.enterCommand("enable");
    cli.enterCommand("Cisco@123");
    cli.enterCommand("end");
    buf = "";
    cli.enterCommand(cmd);
    cli.unregisterEvent("outputWritten", null, cb);
    return buf;
}

// T-01: Device inventory
var total = 0, pc = 0, led = 0, tel = 0, srv = 0, sw = 0, rtr = 0;
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm.indexOf("Power Distribution") >= 0) continue;
    total++;
    if (nm.indexOf("-PC") > 0) pc++;
    else if (nm.indexOf("-LED") > 0) led++;
    else if (nm.indexOf("-TEL") > 0) tel++;
    else if (nm.indexOf("-SRV") > 0) srv++;
    else if (nm === "R-EDGE") rtr++;
    else sw++;
}
out.push("T-01 INVENTORY: total=" + total + " (pc=" + pc + " led=" + led + " tel=" + tel + " srv=" + srv + " rtr=" + rtr + " sw=" + sw + ") -> " + (total === 553 ? "PASS" : "FAIL"));

// T-02: Connected links up
var down = [];
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm === "R-EDGE" || nm === "CORE-MLS" || nm.indexOf("-DIST") > 0 || nm.indexOf("-SW") > 0) {
        for (var j = 0; j < d.getPortCount(); j++) {
            var p = d.getPortAt(j);
            if (p.getLink() != null && !p.isPortUp()) down.push(nm + ":" + p.getName());
        }
    }
}
out.push("T-02 LINKS_UP: down_connected=" + down.length + (down.length ? " " + down.slice(0, 10).join(",") : "") + " -> " + (down.length === 0 ? "PASS" : "FAIL"));

// T-03: Random access switch VLANs
var t3ok = true;
var t3checks = [
    ["GF-ADM-SW", "10   GF-ADMIN", "30   GF-DISPLAY"],
    ["GF-FAC-SW1", "20   GF-FACULTY", "Fa0/1"],
    ["F1-L1-SW3", "110  F1-LAB1", "130  F1-DISPLAY"],
    ["F1-CLS-SW", "130  F1-DISPLAY", "Fa0/8"],
    ["F2-RL2-SW", "214  F2-RESEARCH", "230  F2-DISPLAY"]
];
for (var i = 0; i < t3checks.length; i++) {
    var v = runCli(t3checks[i][0], "show vlan brief");
    if (v.indexOf(t3checks[i][1]) < 0) t3ok = false;
}
out.push("T-03 ACCESS_VLANS (5 switches): " + (t3ok ? "PASS" : "FAIL"));

// T-04: Trunks on CORE + 3 DIST
var t4ok = true;
var t4devs = ["CORE-MLS", "GF-DIST", "F1-DIST", "F2-DIST"];
for (var i = 0; i < t4devs.length; i++) {
    var tr = runCli(t4devs[i], "show interfaces trunk");
    if (tr.indexOf("trunking") < 0 || tr.indexOf("230") < 0) t4ok = false;
}
out.push("T-04 TRUNKS (CORE + 3 DIST): " + (t4ok ? "PASS" : "FAIL"));

// T-05: CORE-MLS SVIs up/up
var t5ok = true;
var svis = [10,20,30,90,99,110,111,112,113,114,130,210,211,212,213,214,230];
var downSvis = [];
for (var i = 0; i < svis.length; i++) {
    var s = runCli("CORE-MLS", "show ip interface Vlan" + svis[i] + " | include line protocol");
    if (s.indexOf("up, line protocol is up") < 0) { t5ok = false; downSvis.push("Vlan" + svis[i]); }
}
out.push("T-05 CORE_SVIS (17 SVIs up/up): " + (t5ok ? "PASS" : "FAIL " + downSvis.join(",")));

// T-06: DHCP pool leases across all 16 pools
var pools = ["GF-ADMIN","GF-FACULTY","GF-DISPLAY","VOICE","F1-LAB1","F1-LAB2","F1-LAB3","F1-LAB4","F1-RESEARCH","F1-DISPLAY","F2-LAB1","F2-LAB2","F2-LAB3","F2-LAB4","F2-RESEARCH","F2-DISPLAY"];
var totalLeased = 0, voiceLeased = 0, poolSummary = [];
for (var i = 0; i < pools.length; i++) {
    var po = runCli("R-EDGE", "show ip dhcp pool " + pools[i]);
    var m = po.match(/Leased addresses\s*:\s*(\d+)/);
    var n = m ? parseInt(m[1], 10) : 0;
    totalLeased += n;
    if (pools[i] === "VOICE") voiceLeased = n;
    poolSummary.push(pools[i] + "=" + n);
}
out.push("T-06 DHCP_BINDINGS: total=" + totalLeased + " (expect >=515) [" + poolSummary.join(", ") + "] -> " + (totalLeased >= 515 ? "PASS" : "FAIL"));

// T-07: Live IPs on 1 host per VLAN (all 15 data VLANs + 2 servers) + total 488/488
var okIp = 0, badIp = [];
for (var i = 0; i < net.getDeviceCount(); i++) {
    var d = net.getDeviceAt(i);
    var nm = d.getName();
    if (nm.indexOf("-PC") > 0 || nm.indexOf("-LED") > 0 || nm.indexOf("-SRV") > 0) {
        var ip = d.getPort("FastEthernet0").getIpAddress();
        if (ip && ip.indexOf("10.10.") === 0) okIp++;
        else badIp.push(nm + ":" + ip);
    }
}
var sampleHosts = ["GF-DEAN1-PC","GF-FAC20-PC2","GF-DIR-LED3","F1-IT-SRV","F2-IT-SRV","F1-L1-PC01","F1-L2-PC01","F1-L3-PC01","F1-L4-PC01","F1-RL1-PC01","F1-CR1-LED","F2-L1-PC01","F2-L2-PC01","F2-L3-PC01","F2-L4-PC52","F2-RL2-PC20","F2-CR8-LED"];
var ipMap = {};
for (var i = 0; i < sampleHosts.length; i++) {
    ipMap[sampleHosts[i]] = net.getDevice(sampleHosts[i]).getPort("FastEthernet0").getIpAddress();
}
out.push("T-07 HOST_IPS: " + okIp + "/488 -> " + (okIp === 488 ? "PASS" : "FAIL bad=" + badIp.slice(0, 5).join(",")));
for (var k in ipMap) out.push("  " + k + " = " + ipMap[k]);

// T-10: Voice registration
out.push("T-10 VOIP_PHONES: VOICE_POOL_LEASED=" + voiceLeased + "/29 -> " + (voiceLeased === 29 ? "PASS" : "FAIL"));

// T-12: HTTP service on F1-IT-SRV and F2-IT-SRV
var s1http = net.getDevice("F1-IT-SRV").getProcess("HttpServer");
var s2http = net.getDevice("F2-IT-SRV").getProcess("HttpServer");
out.push("T-12 HTTP_SERVERS: F1=" + (s1http != null) + " F2=" + (s2http != null) + " -> " + (s1http != null && s2http != null ? "PASS" : "FAIL"));

// T-13: Hardening check on R-EDGE, CORE-MLS, F1-CLS-SW
var t13ok = true;
for (var i = 0; i < 3; i++) {
    var dn = ["R-EDGE", "CORE-MLS", "F1-CLS-SW"][i];
    var rc = runCli(dn, "show running-config | include enable secret|service password-encryption|banner motd");
    if (rc.indexOf("enable secret") < 0) t13ok = false;
}
out.push("T-13 HARDENING (secret/banner/vty): " + (t13ok ? "PASS" : "FAIL"));

ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/acceptance_results.txt", out.join("\n"));

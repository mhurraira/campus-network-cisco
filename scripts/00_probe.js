// 00_probe.js - run in an EMPTY workspace, then delete everything (File > New, don't save)
addDevice("PR-R", "2811", 100, 100);
addDevice("PR-MLS", "3560-24PS", 300, 100);
addDevice("PR-SW", "2960-24TT", 500, 100);
addDevice("PR-PC", "PC-PT", 500, 250);
addDevice("PR-SRV", "Server-PT", 700, 250);
addDevice("PR-TEL", "7960", 300, 250);
addDevice("PR-TV", "TV-PT", 100, 250);
addDevice("PR-FAR", "PC-PT", 4000, 2800);
addLink("PR-R", "FastEthernet0/0", "PR-MLS", "FastEthernet0/1", "straight");
addLink("PR-MLS", "GigabitEthernet0/1", "PR-SW", "GigabitEthernet0/1", "cross");
addLink("PR-SW", "FastEthernet0/1", "PR-PC", "FastEthernet0", "straight");
addLink("PR-MLS", "FastEthernet0/2", "PR-TEL", "Port 1", "straight");
configurePcIp("PR-PC", false, "10.0.0.5", "255.255.255.0", "10.0.0.1");
configureIosDevice("PR-SW", "enable\nconfigure terminal\nhostname PROBE-SW\nend\nwrite memory");

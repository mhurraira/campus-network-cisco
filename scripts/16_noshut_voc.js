configureIosDevice("GF-VOC-SW1", "enable\nconfigure terminal\ninterface range FastEthernet0/1 - 15\nno shutdown\nexit\nend\nwrite memory");
configureIosDevice("GF-VOC-SW2", "enable\nconfigure terminal\ninterface range FastEthernet0/1 - 14\nno shutdown\nexit\nend\nwrite memory");

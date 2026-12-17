
var net = ipc.network();
var pairs = [["F2-L1-PC01", "GF-VOC-SW1", "10.10.99.14"], ["F2-L1-PC02", "F1-L1-SW1", "10.10.99.21"], ["F2-L1-PC03", "F1-L2-SW1", "10.10.99.24"], ["F2-L1-PC04", "F1-L3-SW1", "10.10.99.26"], ["F2-L1-PC05", "F1-L4-SW2", "10.10.99.29"], ["F2-L1-PC06", "F1-CLS-SW", "10.10.99.31"], ["F2-L1-PC07", "F1-RL1-SW", "10.10.99.32"], ["F2-L1-PC08", "F1-RL2-SW", "10.10.99.33"]];
var pass = 0, fail = [];
for (var i = 0; i < pairs.length; i++) {
    var out = net.getDevice(pairs[i][0]).getCommandLine().getOutput();
    if (out.indexOf("Reply from " + pairs[i][2]) >= 0) pass++;
    else fail.push(pairs[i][1]);
}
ipc.systemFileManager().writePlainTextToFile("C:/Users/Windows 10/.gemini/antigravity/scratch/campus-network-cisco/scratch/sw_retry_res.txt", "SW_RETRY=" + pass + "/" + pairs.length + " FAIL=" + fail.join(","));

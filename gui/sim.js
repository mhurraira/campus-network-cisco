/**
 * PDU Path Simulator (L2/L3 graph pathfinder & SVG packet animation).
 */
window.CampusSim = (() => {
  let animFrameId = null;

  function buildAdjacency(links) {
    const adj = new Map();
    for (const link of links) {
      if (!adj.has(link.a)) adj.set(link.a, []);
      if (!adj.has(link.b)) adj.set(link.b, []);
      adj.get(link.a).push({ neighbor: link.b, localPort: link.port_a, remotePort: link.port_b, cable: link.cable });
      adj.get(link.b).push({ neighbor: link.a, localPort: link.port_b, remotePort: link.port_a, cable: link.cable });
    }
    return adj;
  }

  function findPath(adj, srcName, dstName) {
    if (srcName === dstName) return [{ node: srcName, via: null }];
    const queue = [[{ node: srcName, via: null }]];
    const visited = new Set([srcName]);

    while (queue.length > 0) {
      const path = queue.shift();
      const curr = path[path.length - 1].node;
      for (const edge of adj.get(curr) || []) {
        if (visited.has(edge.neighbor)) continue;
        const nextPath = [...path, { node: edge.neighbor, via: edge }];
        if (edge.neighbor === dstName) return nextPath;
        visited.add(edge.neighbor);
        queue.push(nextPath);
      }
    }
    return null;
  }

  function clearAnimation(simLayer) {
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    simLayer.innerHTML = "";
  }

  function animatePath(simLayer, pathSteps, deviceMap) {
    clearAnimation(simLayer);
    if (!pathSteps || pathSteps.length < 2) return;

    const pts = pathSteps.map((s) => deviceMap.get(s.node)).filter(Boolean);
    const dAttr = pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

    const ns = "http://www.w3.org/2000/svg";
    const pathEl = document.createElementNS(ns, "path");
    pathEl.setAttribute("d", dAttr);
    pathEl.setAttribute("class", "sim-path");
    pathEl.setAttribute("marker-end", "url(#arrow-pkt)");
    simLayer.appendChild(pathEl);

    const pktEl = document.createElementNS(ns, "circle");
    pktEl.setAttribute("r", "7");
    pktEl.setAttribute("class", "sim-packet");
    simLayer.appendChild(pktEl);

    const totalLen = pathEl.getTotalLength();
    const durationMs = Math.max(900, pts.length * 420);
    let startTs = null;

    function tick(ts) {
      if (!startTs) startTs = ts;
      const elapsed = (ts - startTs) % durationMs;
      const pos = pathEl.getPointAtLength((elapsed / durationMs) * totalLen);
      pktEl.setAttribute("cx", pos.x.toFixed(1));
      pktEl.setAttribute("cy", pos.y.toFixed(1));
      animFrameId = requestAnimationFrame(tick);
    }
    animFrameId = requestAnimationFrame(tick);
  }

  return { buildAdjacency, findPath, animatePath, clearAnimation };
})();

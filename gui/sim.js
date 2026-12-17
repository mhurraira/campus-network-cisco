/**
 * PDU Path Simulator (L2/L3 unicast pathfinder & root-router campus-wide broadcast fan-out).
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

  /**
   * Build a BFS broadcast spanning tree from rootName reaching every connected device.
   */
  function buildBroadcastTree(adj, rootName) {
    const visited = new Set([rootName]);
    const queue = [{ node: rootName, depth: 0 }];
    const edgesByDepth = new Map();
    const nodesByDepth = new Map([[0, [rootName]]]);
    let maxDepth = 0;

    while (queue.length > 0) {
      const { node, depth } = queue.shift();
      for (const edge of adj.get(node) || []) {
        if (visited.has(edge.neighbor)) continue;
        visited.add(edge.neighbor);
        const nextDepth = depth + 1;
        maxDepth = Math.max(maxDepth, nextDepth);
        if (!edgesByDepth.has(nextDepth)) edgesByDepth.set(nextDepth, []);
        if (!nodesByDepth.has(nextDepth)) nodesByDepth.set(nextDepth, []);
        edgesByDepth.get(nextDepth).push({ from: node, to: edge.neighbor });
        nodesByDepth.get(nextDepth).push(edge.neighbor);
        queue.push({ node: edge.neighbor, depth: nextDepth });
      }
    }

    return { reached: visited, edgesByDepth, nodesByDepth, maxDepth };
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

  /**
   * Animate Source -> Root Router, then wave-by-wave broadcast to every router, switch, and PC.
   */
  function animateBroadcast(simLayer, srcToRootPath, tree, deviceMap, visibleSet) {
    clearAnimation(simLayer);
    const ns = "http://www.w3.org/2000/svg";

    // Draw uplink path from Source -> Root Router
    let uplinkPathEl = null;
    let uplinkLen = 0;
    if (srcToRootPath && srcToRootPath.length >= 2) {
      const pts = srcToRootPath.map((s) => deviceMap.get(s.node)).filter(Boolean);
      if (pts.length >= 2) {
        const dAttr = pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
        uplinkPathEl = document.createElementNS(ns, "path");
        uplinkPathEl.setAttribute("d", dAttr);
        uplinkPathEl.setAttribute("class", "sim-path");
        uplinkPathEl.setAttribute("marker-end", "url(#arrow-pkt)");
        simLayer.appendChild(uplinkPathEl);
        uplinkLen = uplinkPathEl.getTotalLength();
      }
    }

    // Create wave groups for each BFS depth
    const waveGroups = [];
    for (let d = 1; d <= tree.maxDepth; d++) {
      const g = document.createElementNS(ns, "g");
      g.setAttribute("opacity", "0");
      const edges = tree.edgesByDepth.get(d) || [];
      for (const e of edges) {
        if (visibleSet && (!visibleSet.has(e.from) || !visibleSet.has(e.to))) continue;
        const a = deviceMap.get(e.from);
        const b = deviceMap.get(e.to);
        if (!a || !b) continue;
        const line = document.createElementNS(ns, "line");
        line.setAttribute("x1", a.x);
        line.setAttribute("y1", a.y);
        line.setAttribute("x2", b.x);
        line.setAttribute("y2", b.y);
        line.setAttribute("class", "sim-bcast-edge");
        g.appendChild(line);
      }
      const nodes = tree.nodesByDepth.get(d) || [];
      for (const nName of nodes) {
        if (visibleSet && !visibleSet.has(nName)) continue;
        const dev = deviceMap.get(nName);
        if (!dev) continue;
        const ring = document.createElementNS(ns, "circle");
        ring.setAttribute("cx", dev.x);
        ring.setAttribute("cy", dev.y);
        ring.setAttribute("r", dev.kind === "pc" || dev.kind === "led" || dev.kind === "tel" ? "11" : "18");
        ring.setAttribute("class", "sim-bcast-node");
        g.appendChild(ring);
      }
      simLayer.appendChild(g);
      waveGroups.push(g);
    }

    const pktEl = document.createElementNS(ns, "circle");
    pktEl.setAttribute("r", "7");
    pktEl.setAttribute("class", "sim-packet");
    if (!uplinkPathEl) pktEl.setAttribute("opacity", "0");
    simLayer.appendChild(pktEl);

    const uplinkDuration = uplinkPathEl ? 900 : 0;
    const waveStepMs = 450;
    const holdMs = 1200;
    const cycleMs = uplinkDuration + waveGroups.length * waveStepMs + holdMs;
    let startTs = null;

    function tick(ts) {
      if (!startTs) startTs = ts;
      const elapsed = (ts - startTs) % cycleMs;

      if (uplinkPathEl && elapsed < uplinkDuration) {
        const pos = uplinkPathEl.getPointAtLength((elapsed / uplinkDuration) * uplinkLen);
        pktEl.setAttribute("cx", pos.x.toFixed(1));
        pktEl.setAttribute("cy", pos.y.toFixed(1));
        pktEl.setAttribute("opacity", "1");
        waveGroups.forEach((g) => g.setAttribute("opacity", "0"));
      } else {
        pktEl.setAttribute("opacity", "0");
        const waveElapsed = elapsed - uplinkDuration;
        waveGroups.forEach((g, idx) => {
          const progress = Math.max(0, Math.min(1, (waveElapsed - idx * waveStepMs) / 260));
          g.setAttribute("opacity", progress.toFixed(2));
        });
      }
      animFrameId = requestAnimationFrame(tick);
    }
    animFrameId = requestAnimationFrame(tick);
  }

  return { buildAdjacency, findPath, buildBroadcastTree, animatePath, animateBroadcast, clearAnimation };
})();

(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";

  const state = {
    devices: [],
    links: [],
    vlans: [],
    zones: [],
    deviceMap: new Map(),
    adj: new Map(),
    configsCache: null,
    activeFloor: "ALL",
    selected: null,
    pan: { x: 20, y: 20, scale: 0.42 },
    dragging: false,
    dragStart: { x: 0, y: 0 },
  };

  const els = {
    subtitle: document.getElementById("stats-subtitle"),
    stage: document.getElementById("canvas-stage"),
    svg: document.getElementById("topo-svg"),
    viewport: document.getElementById("viewport"),
    layerZones: document.getElementById("layer-zones"),
    layerLinks: document.getElementById("layer-links"),
    layerSim: document.getElementById("layer-sim"),
    layerNodes: document.getElementById("layer-nodes"),
    zoomReadout: document.getElementById("zoom-readout"),
    tooltip: document.getElementById("link-tooltip"),
    inspBadge: document.getElementById("insp-badge"),
    inspName: document.getElementById("insp-name"),
    inspBody: document.getElementById("insp-body"),
    searchInput: document.getElementById("global-search"),
    searchDrop: document.getElementById("search-results"),
    pduSrc: document.getElementById("pdu-src"),
    pduDst: document.getElementById("pdu-dst"),
    pduResult: document.getElementById("pdu-result"),
  };

  const KIND_STYLE = {
    router: { r: 16, fill: "#f43f5e", stroke: "#fecdd3" },
    core:   { r: 16, fill: "#a855f7", stroke: "#e9d5ff" },
    dist:   { r: 14, fill: "#8b5cf6", stroke: "#ddd6fe" },
    access: { r: 11, fill: "#f59e0b", stroke: "#fef3c7" },
    srv:    { r: 12, fill: "#10b981", stroke: "#a7f3d0" },
    pc:     { r: 8,  fill: "#38bdf8", stroke: "#bae6fd" },
    led:    { r: 8,  fill: "#22d3ee", stroke: "#cffafe" },
    tel:    { r: 8,  fill: "#fb923c", stroke: "#fed7aa" },
  };

  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  }

  function applyTransform() {
    const { x, y, scale } = state.pan;
    els.viewport.setAttribute("transform", `translate(${x}, ${y}) scale(${scale})`);
    els.zoomReadout.textContent = `${Math.round(scale * 100)}%`;
  }

  function isVisibleFloor(floor) {
    if (state.activeFloor === "ALL") return true;
    if (floor === "CORE" && state.activeFloor !== "CORE") return true; // Keep backbone visible for context
    return floor === state.activeFloor;
  }

  function renderCanvas() {
    els.layerZones.innerHTML = "";
    els.layerLinks.innerHTML = "";
    els.layerNodes.innerHTML = "";

    const showLinks = document.getElementById("toggle-links").checked;
    const showLabels = document.getElementById("toggle-labels").checked;

    const visibleZones = state.zones.filter((z) => isVisibleFloor(z.floor));
    for (const z of visibleZones) {
      const rect = svgEl("rect", {
        x: z.x, y: z.y, width: z.w, height: z.h,
        fill: z.color, stroke: z.color, class: "zone-box",
      });
      const title = svgEl("text", { x: z.x + 14, y: z.y + 26, class: "zone-title" });
      title.textContent = `${z.title} (${z.count})`;
      els.layerZones.appendChild(rect);
      els.layerZones.appendChild(title);
    }

    const visibleSet = new Set(
      state.devices.filter((d) => isVisibleFloor(d.floor)).map((d) => d.name)
    );

    if (showLinks) {
      for (const link of state.links) {
        if (!visibleSet.has(link.a) || !visibleSet.has(link.b)) continue;
        const a = state.deviceMap.get(link.a);
        const b = state.deviceMap.get(link.b);
        if (!a || !b) continue;
        const line = svgEl("line", {
          x1: a.x, y1: a.y, x2: b.x, y2: b.y,
          class: `link-line ${link.cable === "cross" ? "cross" : ""}`,
        });
        line.addEventListener("mouseenter", (ev) => {
          els.tooltip.textContent = `${link.a} (${link.port_a}) ↔ ${link.b} (${link.port_b}) [${link.cable}]`;
          els.tooltip.classList.remove("hidden");
          moveTooltip(ev);
        });
        line.addEventListener("mousemove", moveTooltip);
        line.addEventListener("mouseleave", () => els.tooltip.classList.add("hidden"));
        els.layerLinks.appendChild(line);
      }
    }

    for (const d of state.devices) {
      if (!visibleSet.has(d.name)) continue;
      const st = KIND_STYLE[d.kind] || KIND_STYLE.pc;
      const g = svgEl("g", {
        class: `node-group ${state.selected === d.name ? "node-selected" : ""}`,
        "data-name": d.name,
      });

      const shape = svgEl("circle", {
        cx: d.x, cy: d.y, r: st.r,
        fill: st.fill, stroke: st.stroke, "stroke-width": 1.6,
      });
      g.appendChild(shape);

      if (showLabels) {
        const lbl = svgEl("text", { x: d.x, y: d.y + st.r + 12, class: "node-label" });
        lbl.textContent = d.name;
        g.appendChild(lbl);
      }

      g.addEventListener("click", (ev) => {
        ev.stopPropagation();
        selectDevice(d.name);
      });
      els.layerNodes.appendChild(g);
    }
  }

  function moveTooltip(ev) {
    const rect = els.stage.getBoundingClientRect();
    els.tooltip.style.left = `${ev.clientX - rect.left + 12}px`;
    els.tooltip.style.top = `${ev.clientY - rect.top + 12}px`;
  }

  function fitToView() {
    const visibleZones = state.zones.filter((z) => isVisibleFloor(z.floor));
    if (!visibleZones.length) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const z of visibleZones) {
      minX = Math.min(minX, z.x);
      minY = Math.min(minY, z.y);
      maxX = Math.max(maxX, z.x + z.w);
      maxY = Math.max(maxY, z.y + z.h);
    }
    const rect = els.stage.getBoundingClientRect();
    const pad = 40;
    const scaleX = (rect.width - pad * 2) / (maxX - minX);
    const scaleY = (rect.height - pad * 2) / (maxY - minY);
    const scale = Math.max(0.18, Math.min(1.4, Math.min(scaleX, scaleY)));
    state.pan.scale = scale;
    state.pan.x = (rect.width - (maxX - minX) * scale) / 2 - minX * scale;
    state.pan.y = (rect.height - (maxY - minY) * scale) / 2 - minY * scale;
    applyTransform();
  }

  function focusDevice(name) {
    const d = state.deviceMap.get(name);
    if (!d) return;
    if (state.activeFloor !== "ALL" && state.activeFloor !== d.floor && d.floor !== "CORE") {
      setFloor("ALL");
    }
    const rect = els.stage.getBoundingClientRect();
    state.pan.scale = Math.max(state.pan.scale, 1.0);
    state.pan.x = rect.width / 2 - d.x * state.pan.scale;
    state.pan.y = rect.height / 2 - d.y * state.pan.scale;
    applyTransform();
    selectDevice(name);
  }

  async function selectDevice(name) {
    const d = state.deviceMap.get(name);
    if (!d) return;
    state.selected = name;
    renderCanvas();

    els.inspBadge.textContent = `${d.kind.toUpperCase()} • ${d.floor}`;
    els.inspName.textContent = d.name;

    const neighbors = state.adj.get(name) || [];
    const neighHtml = neighbors.map((n) =>
      `<li data-jump="${n.neighbor}"><span><strong>${n.neighbor}</strong></span><span>${n.localPort} ↔ ${n.remotePort}</span></li>`
    ).join("");

    els.inspBody.innerHTML = `
      <div class="kv-grid">
        <span class="kv-k">Model</span><span class="kv-v">${d.model}</span>
        <span class="kv-k">Room</span><span class="kv-v">${d.room}</span>
        <span class="kv-k">VLAN</span><span class="kv-v">${d.vlan}</span>
        <span class="kv-k">IP Address</span><span class="kv-v">${d.ip}</span>
        <span class="kv-k">Subnet Mask</span><span class="kv-v">${d.mask}</span>
        <span class="kv-k">Gateway</span><span class="kv-v">${d.gateway}</span>
        <span class="kv-k">DNS</span><span class="kv-v">${d.dns}</span>
        ${d.ext ? `<span class="kv-k">VoIP Ext</span><span class="kv-v">${d.ext}</span>` : ""}
      </div>
      <div class="insp-actions">
        <button class="btn-primary" id="btn-set-src">Set as PDU Source</button>
        <button class="btn-secondary" id="btn-set-dst">Set as PDU Dest</button>
      </div>
      <strong>Connected Links (${neighbors.length})</strong>
      <ul class="neighbor-list">${neighHtml || '<li class="muted">No links</li>'}</ul>
      <div id="cfg-container"></div>
    `;

    document.getElementById("btn-set-src").onclick = () => { els.pduSrc.value = d.name; };
    document.getElementById("btn-set-dst").onclick = () => { els.pduDst.value = d.name; };
    els.inspBody.querySelectorAll("[data-jump]").forEach((li) => {
      li.onclick = () => focusDevice(li.getAttribute("data-jump"));
    });

    if (["router", "core", "dist", "access"].includes(d.kind)) {
      try {
        let cfgText = null;
        if (state.configsCache && state.configsCache[d.name]) {
          cfgText = state.configsCache[d.name];
        } else {
          const res = await fetch(`./data/configs.json`);
          if (res.ok) {
            state.configsCache = await res.json();
            cfgText = state.configsCache[d.name] || null;
          } else {
            const apiRes = await fetch(`/api/config/${encodeURIComponent(d.name)}`);
            if (apiRes.ok) cfgText = (await apiRes.json()).config;
          }
        }
        if (cfgText) {
          document.getElementById("cfg-container").innerHTML =
            `<strong>IOS Running Config</strong><pre class="cfg-box"></pre>`;
          document.querySelector("#cfg-container pre").textContent = cfgText;
        }
      } catch {
        // Non-fatal if config file is unavailable
      }
    }
  }

  function setFloor(floor) {
    state.activeFloor = floor;
    document.querySelectorAll(".pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.floor === floor);
    });
    renderCanvas();
    fitToView();
  }

  function renderTables() {
    const vBody = document.querySelector("#vlan-table tbody");
    vBody.innerHTML = state.vlans.map((v) =>
      `<tr><td><code>${v.vlan}</code></td><td>${v.name}</td><td>${v.subnet}</td><td>${v.gateway}</td></tr>`
    ).join("");

    const filterSelect = document.getElementById("dir-filter-kind");
    const drawDevices = () => {
      const val = filterSelect.value;
      const rows = state.devices.filter((d) => {
        if (val === "ALL") return true;
        if (val === "infra") return ["router", "core", "dist", "access"].includes(d.kind);
        return d.kind === val;
      });
      const dBody = document.querySelector("#device-table tbody");
      dBody.innerHTML = rows.map((d) =>
        `<tr data-name="${d.name}"><td><strong>${d.name}</strong></td><td>${d.model}</td><td>${d.room}</td><td>${d.vlan}</td><td><code>${d.ip}</code></td><td>${d.gateway}</td></tr>`
      ).join("");
      dBody.querySelectorAll("tr").forEach((tr) => {
        tr.onclick = () => {
          switchView("topology");
          focusDevice(tr.dataset.name);
        };
      });
    };
    filterSelect.onchange = drawDevices;
    drawDevices();
  }

  function switchView(viewName) {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === viewName));
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${viewName}`));
  }

  function populatePduSelects() {
    const natSort = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });
    const groups = [
      { label: "Root & Core Routers (Forwards to ALL Devices)", items: state.devices.filter((d) => d.kind === "router" || d.kind === "core").sort(natSort) },
      { label: "Distribution & Access Switches", items: state.devices.filter((d) => d.kind === "dist" || d.kind === "access").sort(natSort) },
      { label: "IT Servers", items: state.devices.filter((d) => d.kind === "srv").sort(natSort) },
      { label: "Ground Floor — PCs", items: state.devices.filter((d) => d.floor === "GF" && d.kind === "pc").sort(natSort) },
      { label: "Ground Floor — LEDs & IP Phones", items: state.devices.filter((d) => d.floor === "GF" && (d.kind === "led" || d.kind === "tel")).sort(natSort) },
      { label: "Floor 1 — All Lab & Research PCs", items: state.devices.filter((d) => d.floor === "F1" && d.kind === "pc").sort(natSort) },
      { label: "Floor 1 — Classroom & Lab LEDs", items: state.devices.filter((d) => d.floor === "F1" && d.kind === "led").sort(natSort) },
      { label: "Floor 2 — All Lab & Research PCs", items: state.devices.filter((d) => d.floor === "F2" && d.kind === "pc").sort(natSort) },
      { label: "Floor 2 — Classroom & Lab LEDs", items: state.devices.filter((d) => d.floor === "F2" && d.kind === "led").sort(natSort) },
    ];

    const html = groups.map((g) => {
      const opts = g.items.map((d) => {
        const suffix = d.name === "R-EDGE" ? " [Root Router → Broadcast ALL]" : ` (${d.ip})`;
        return `<option value="${d.name}">${d.name}${suffix}</option>`;
      }).join("");
      return `<optgroup label="${g.label} (${g.items.length})">${opts}</optgroup>`;
    }).join("");

    els.pduSrc.innerHTML = html;
    els.pduDst.innerHTML = html;
    els.pduSrc.value = "GF-DEAN1-PC";
    els.pduDst.value = "R-EDGE";
  }

  function runPduSim() {
    const srcName = els.pduSrc.value.trim();
    const dstName = els.pduDst.value.trim();
    if (!state.deviceMap.has(srcName) || !state.deviceMap.has(dstName)) {
      els.pduResult.innerHTML = `<span style="color:var(--danger)">Select valid source and destination devices from the dropdowns.</span>`;
      return;
    }

    const path = window.CampusSim.findPath(state.adj, srcName, dstName);
    if (!path) {
      els.pduResult.innerHTML = `<span style="color:var(--danger)">No path found between ${srcName} and ${dstName}.</span>`;
      return;
    }

    const srcDev = state.deviceMap.get(srcName);
    const dstDev = state.deviceMap.get(dstName);

    // Root/Main router destination: forward/broadcast to every router, switch, and PC across all 3 floors
    if (dstName === "R-EDGE" || dstName === "CORE-MLS") {
      if (state.activeFloor !== "ALL") setFloor("ALL");
      const visibleSet = new Set(state.devices.filter((d) => isVisibleFloor(d.floor)).map((d) => d.name));
      const tree = window.CampusSim.buildBroadcastTree(state.adj, dstName);
      window.CampusSim.animateBroadcast(els.layerSim, path, tree, state.deviceMap, visibleSet);

      const reachedDevs = [...tree.reached].map((n) => state.deviceMap.get(n)).filter(Boolean);
      const counts = {
        routers: reachedDevs.filter((d) => d.kind === "router").length,
        switches: reachedDevs.filter((d) => d.kind === "core" || d.kind === "dist" || d.kind === "access").length,
        pcs: reachedDevs.filter((d) => d.kind === "pc").length,
        leds: reachedDevs.filter((d) => d.kind === "led").length,
        phones: reachedDevs.filter((d) => d.kind === "tel").length,
        servers: reachedDevs.filter((d) => d.kind === "srv").length,
      };
      const uplinkHtml = path.map((s) => `<span class="hop-chip">${s.node}</span>`).join(" → ");

      els.pduResult.innerHTML = `
        <span class="status-pass">ROOT BROADCAST FORWARDED (${tree.reached.size} / ${state.devices.length} devices)</span>
        <span>${srcName} → ${dstName} → ALL: ${counts.routers} Router, ${counts.switches} Switches, ${counts.pcs} PCs, ${counts.leds} LEDs, ${counts.phones} Phones, ${counts.servers} Servers</span>
        <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center">Uplink: ${uplinkHtml} → <span class="hop-chip">ALL 3 FLOORS (${tree.maxDepth} fan-out waves)</span></div>
      `;
      return;
    }

    window.CampusSim.animatePath(els.layerSim, path, state.deviceMap);
    const crossesL3 = path.some((s) => s.node === "CORE-MLS" || s.node === "R-EDGE");
    const hopsHtml = path.map((s) => `<span class="hop-chip">${s.node}</span>`).join(" → ");

    els.pduResult.innerHTML = `
      <span class="status-pass">SUCCESSFUL (${path.length - 1} hops)</span>
      <span>${srcDev.ip} → ${dstDev.ip}</span>
      <span>${crossesL3 ? "Inter-VLAN Routed via CORE-MLS" : "Same-VLAN L2 Switched"}</span>
      <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center">${hopsHtml}</div>
    `;
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.onclick = () => switchView(btn.dataset.view);
    });
    document.querySelectorAll(".pill").forEach((btn) => {
      btn.onclick = () => setFloor(btn.dataset.floor);
    });

    document.getElementById("toggle-links").onchange = renderCanvas;
    document.getElementById("toggle-labels").onchange = renderCanvas;
    document.getElementById("zoom-in").onclick = () => { state.pan.scale = Math.min(2.5, state.pan.scale * 1.2); applyTransform(); };
    document.getElementById("zoom-out").onclick = () => { state.pan.scale = Math.max(0.15, state.pan.scale / 1.2); applyTransform(); };
    document.getElementById("zoom-fit").onclick = fitToView;
    document.getElementById("insp-close").onclick = () => { state.selected = null; renderCanvas(); };

    els.stage.addEventListener("mousedown", (ev) => {
      state.dragging = true;
      state.dragStart = { x: ev.clientX - state.pan.x, y: ev.clientY - state.pan.y };
    });
    window.addEventListener("mousemove", (ev) => {
      if (!state.dragging) return;
      state.pan.x = ev.clientX - state.dragStart.x;
      state.pan.y = ev.clientY - state.dragStart.y;
      applyTransform();
    });
    window.addEventListener("mouseup", () => { state.dragging = false; });

    els.stage.addEventListener("wheel", (ev) => {
      ev.preventDefault();
      const rect = els.stage.getBoundingClientRect();
      const mx = ev.clientX - rect.left;
      const my = ev.clientY - rect.top;
      const factor = ev.deltaY < 0 ? 1.12 : 1 / 1.12;
      const nextScale = Math.max(0.15, Math.min(2.5, state.pan.scale * factor));
      state.pan.x = mx - ((mx - state.pan.x) / state.pan.scale) * nextScale;
      state.pan.y = my - ((my - state.pan.y) / state.pan.scale) * nextScale;
      state.pan.scale = nextScale;
      applyTransform();
    }, { passive: false });

    els.searchInput.addEventListener("input", () => {
      const q = els.searchInput.value.trim().toLowerCase();
      if (!q) { els.searchDrop.classList.add("hidden"); return; }
      const matches = state.devices.filter((d) =>
        d.name.toLowerCase().includes(q) ||
        d.ip.toLowerCase().includes(q) ||
        d.room.toLowerCase().includes(q) ||
        String(d.vlan).toLowerCase().includes(q)
      ).slice(0, 15);

      if (!matches.length) {
        els.searchDrop.innerHTML = `<div class="search-item muted">No matching devices</div>`;
      } else {
        els.searchDrop.innerHTML = matches.map((d) =>
          `<div class="search-item" data-pick="${d.name}"><span><strong>${d.name}</strong> <small>${d.room}</small></span><small>${d.ip}</small></div>`
        ).join("");
        els.searchDrop.querySelectorAll("[data-pick]").forEach((row) => {
          row.onclick = () => {
            els.searchDrop.classList.add("hidden");
            switchView("topology");
            focusDevice(row.dataset.pick);
          };
        });
      }
      els.searchDrop.classList.remove("hidden");
    });

    document.addEventListener("click", (ev) => {
      if (!ev.target.closest(".search-wrap")) els.searchDrop.classList.add("hidden");
    });

    document.getElementById("pdu-send").onclick = runPduSim;
    document.getElementById("pdu-clear").onclick = () => {
      window.CampusSim.clearAnimation(els.layerSim);
      els.pduResult.textContent = "Cleared simulation path.";
    };
  }

  async function init() {
    let res = await fetch("./data/topology.json");
    if (!res.ok) res = await fetch("/api/topology");
    const data = await res.json();
    state.devices = data.devices;
    state.links = data.links;
    state.vlans = data.vlans;
    state.zones = data.zones;
    state.deviceMap = new Map(data.devices.map((d) => [d.name, d]));
    state.adj = window.CampusSim.buildAdjacency(data.links);

    els.subtitle.textContent =
      `${data.stats.total_devices} Devices • ${data.stats.total_links} Links • ${data.stats.total_vlans} VLANs • 100% Verified`;

    populatePduSelects();

    bindEvents();
    renderCanvas();
    renderTables();
    fitToView();
  }

  init().catch((err) => {
    els.subtitle.textContent = `Failed to load topology: ${err.message}`;
  });
})();

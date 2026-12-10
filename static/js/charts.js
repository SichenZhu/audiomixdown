// Result charts, drawn as inline SVG from window.RESULTS (static/data/results.js, generated from the paper's
// LaTeX tables by tools/paper_tables.py). Every value is also in the table below each chart.
(function () {
  "use strict";
  const R = window.RESULTS;
  if (!R) return;

  const NS = "http://www.w3.org/2000/svg";
  const COLOR = { ours: "#1f2a3c", context: "#9ca3af", context2: "#6b7280", grid: "#e5e7eb", band: "#f6f7f9",
                  link: "#d1d5db", zero: "#9ca3af", text: "#1f2a3c", muted: "#6b7280", surface: "#ffffff" };
  // Domain colors of the paper's teaser; BGM is one step darker than the teaser's #85a6dd so that it stays
  // distinct from the gray context dots (OKLab distance >= 15) and reaches 4.3:1 contrast on white.
  const DOMAINS = {
    "SFX": { label: "Sound effects", color: "#d8a030", expert: "SFX expert" },
    "Instrument Music": { label: "Instrument music", color: "#b84a62", expert: "Instrument-music expert" },
    "BGM": { label: "Background music", color: "#4f79c4", expert: "BGM expert" },
  };
  const METRIC_LABEL = { "Comp.": "Compliance", "MS": "Musicality", "CLAP": "CLAP", "DeSync (s)": "DeSync",
                         "IB": "ImageBind", "Vocal%": "Vocal %", "SFX%": "SFX %", "AB": "Audiobox",
                         "PQ": "Audiobox PQ", "CU": "Audiobox CU", "Rhythm": "Rhythmic sync", "FDPaSST": "FD (PaSST)" };
  const tip = document.getElementById("tooltip");

  function el(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  }
  function text(parent, x, y, str, attrs) {
    const t = el("text", Object.assign({ x, y, fill: COLOR.text, "font-size": 12 }, attrs || {}), parent);
    t.textContent = str;
    return t;
  }
  function pct(v) { return (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1) + "%"; }
  function panelMode(title) { return title && title.indexOf("VT2A") >= 0 ? "VT2A" : "V2A"; }

  // ---- marks; legends and tooltips reuse them so keys always mirror the chart ----
  function marker(g, shape, x, y, color) {
    const ring = { stroke: COLOR.surface, "stroke-width": 2 };
    switch (shape) {
      case "pac":         // AudioMixdown: filled Pac-Man, mouth open toward "better"
        return el("path", Object.assign({ d: pacman(x, y, 7), fill: color, "stroke-linejoin": "round" }, ring), g);
      case "pac-outline": // AudioX: outlined Pac-Man
        return el("path", { d: pacman(x, y, 6), fill: COLOR.surface, stroke: color, "stroke-width": 2, "stroke-linejoin": "round" }, g);
      case "diamond":
        return el("path", Object.assign({ d: `M${x} ${y - 6.5}L${x + 6.5} ${y}L${x} ${y + 6.5}L${x - 6.5} ${y}Z`, fill: color }, ring), g);
      case "square":
        return el("rect", Object.assign({ x: x - 5, y: y - 5, width: 10, height: 10, rx: 1.5, fill: color }, ring), g);
      case "big":
        return el("circle", Object.assign({ cx: x, cy: y, r: 6.5, fill: color }, ring), g);
      case "bar":
        return el("path", { d: `M${x - 7} ${y - 3.5}H${x + 4}Q${x + 7} ${y - 3.5} ${x + 7} ${y}Q${x + 7} ${y + 3.5} ${x + 4} ${y + 3.5}H${x - 7}Z`, fill: color }, g);
      case "line":
        return el("line", { x1: x - 7, x2: x + 7, y1: y, y2: y, stroke: color, "stroke-width": 2 }, g);
      default:            // gray context dot
        return el("circle", Object.assign({ cx: x, cy: y, r: 4.5, fill: color }, ring), g);
    }
  }
  // Circle of radius r centered on the value, with a 70-degree mouth opening to the right.
  function pacman(x, y, r) {
    const a = 35 * Math.PI / 180, dx = r * Math.cos(a), dy = r * Math.sin(a);
    return `M${x} ${y}L${x + dx} ${y - dy}A${r} ${r} 0 1 0 ${x + dx} ${y + dy}Z`;
  }
  function keySvg(shape, color) {
    const svg = el("svg", { viewBox: "0 0 18 18", width: 16, height: 16, class: "key-svg", "aria-hidden": "true" });
    marker(svg, shape, 9, 9, color);
    return svg;
  }
  function legend(host, items) {
    if (!host) return;
    host.innerHTML = "";
    items.forEach((it) => {
      const span = document.createElement("span");
      span.className = "legend-item";
      (it.colors || [it.color]).forEach((c) => span.appendChild(keySvg(it.shape, c)));
      span.appendChild(document.createTextNode(it.label));
      host.appendChild(span);
    });
  }

  // ---- tooltip: one per chart row; values lead, names follow ----
  function showTip(anchor, title, lines, evt) {
    tip.innerHTML = "";
    const h = document.createElement("div");
    h.className = "tip-title";
    h.textContent = title;
    tip.appendChild(h);
    lines.forEach((ln) => {
      const row = document.createElement("div");
      row.className = "tip-row" + (ln.strong ? " strong" : "");
      const val = document.createElement("b");
      val.textContent = ln.value;
      const name = document.createElement("span");
      name.textContent = ln.label;
      row.append(keySvg(ln.shape, ln.color), val, name);
      tip.appendChild(row);
    });
    tip.hidden = false;
    const box = anchor.getBoundingClientRect();
    const x = evt && evt.clientX ? evt.clientX : box.left + box.width / 2;
    const y = evt && evt.clientY ? evt.clientY : box.top;
    const w = tip.offsetWidth, hgt = tip.offsetHeight;
    let left = x + 14, top = y + 14;
    if (left + w > window.innerWidth - 8) left = x - w - 14;
    if (top + hgt > window.innerHeight - 8) top = y - hgt - 14;
    tip.style.left = Math.max(8, left) + "px";
    tip.style.top = Math.max(8, top) + "px";
  }
  function hideTip() { tip.hidden = true; }
  function hoverRow(target, title, lines, label) {
    target.setAttribute("tabindex", "0");
    target.setAttribute("role", "img");
    target.setAttribute("aria-label", label);
    target.classList.add("hit");
    target.addEventListener("pointermove", (e) => showTip(target, title, lines, e));
    target.addEventListener("pointerleave", hideTip);
    target.addEventListener("focus", () => showTip(target, title, lines));
    target.addEventListener("blur", hideTip);
  }
  function rowBg(g, y, W, h, shaded) {
    return el("rect", { x: 0, y, width: W, height: h, fill: shaded ? COLOR.band : "#ffffff", "fill-opacity": shaded ? 1 : 0, class: "row-bg" }, g);
  }

  // ---- 1. Ablation as a compact table: families x methods, best (lowest) mean rank per row highlighted ----
  function drawAblationTable() {
    const host = document.getElementById("table-ablation-view");
    if (!host || !R.ablation) return;
    const t = R.ablation, names = t.columns.map((c) => c.metric);
    const METHODS = [
      { name: "OPD", label: "OPD (ours)", shape: "big", color: COLOR.ours },
      { name: "Off-policy SFT", label: "Off-policy SFT", shape: "diamond", color: COLOR.context2 },
      { name: "Joint RL", label: "Joint RL", shape: "square", color: COLOR.context },
    ];
    const table = document.createElement("table");
    table.className = "rank-table";
    const head = table.createTHead().insertRow();
    const corner = document.createElement("th");
    corner.textContent = "Mean rank ↓";
    head.appendChild(corner);
    METHODS.forEach((m) => {
      const th = document.createElement("th");
      th.append(keySvg(m.shape, m.color), document.createTextNode(m.label));
      if (m.name === "OPD") th.className = "ours";
      head.appendChild(th);
    });
    const body = table.createTBody();
    t.panels[0].rows.forEach((row) => {
      const tr = body.insertRow();
      if (row.name === "Overall") tr.className = "overall";
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = row.name.replace(/\s*\(\d+\)$/, "");
      tr.appendChild(th);
      const vals = METHODS.map((m) => row.values[names.indexOf(m.name)]);
      const best = Math.min(...vals);
      METHODS.forEach((m, k) => {
        const td = tr.insertCell();
        td.textContent = vals[k].toFixed(2);
        if (m.name === "OPD") td.classList.add("ours");
        if (vals[k] === best) td.classList.add("best");
      });
    });
    host.appendChild(table);
    const note = document.createElement("p");
    note.className = "rank-note";
    note.textContent = "Bold: best of the three methods in each row.";
    host.appendChild(note);
  }

  // ---- 2. Dot strip: per metric, the six models placed from worst (left) to best (right) ----
  // AudioMixdown = filled Pac-Man, AudioX = outlined Pac-Man, in the row's domain color; others = gray dots.
  function drawDotStrip(hostId, legendId, table, panel, modeLabel) {
    const host = document.getElementById(hostId);
    if (!host || !table) return;
    host.innerHTML = "";
    const colorOf = (domain) => (domain && DOMAINS[domain] ? DOMAINS[domain].color : COLOR.ours);
    const domainColors = [...new Set(table.columns.map((c) => colorOf(c.domain)))];
    legend(document.getElementById(legendId), [
      { label: "AudioMixdown (ours)", shape: "pac", colors: domainColors },
      { label: "AudioX (base model)", shape: "pac-outline", colors: domainColors },
      { label: "MMAudio, HunyuanVideo-Foley, ThinkSound, PrismAudio", shape: "dot", color: COLOR.context }]);
    const W = 700, L = 150, X0 = L + 18, X1 = W - 18, RH = 24, GH = 30;
    const groups = [];
    table.columns.forEach((c, j) => {
      let g = groups.find((x) => x.domain === c.domain);
      if (!g) { g = { domain: c.domain, cols: [] }; groups.push(g); }
      g.cols.push(j);
    });
    const headed = groups.some((g) => g.domain);
    const H = (headed ? groups.length * GH : 6) + table.columns.length * RH + 34;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "viz", role: "group", "aria-label": `Six models per metric${modeLabel ? ", " + modeLabel : ""}` }, host);
    let y = headed ? 0 : 6;
    groups.forEach((grp) => {
      const color = colorOf(grp.domain), dLabel = grp.domain ? DOMAINS[grp.domain].label : "";
      if (grp.domain) {
        el("rect", { x: 0, y: y + 11, width: 10, height: 10, rx: 2, fill: color }, svg);
        text(svg, 16, y + 20, dLabel, { "font-weight": 650, "font-size": 13 });
        y += GH;
      }
      grp.cols.forEach((j) => {
        const col = table.columns[j], cy = y + RH / 2;
        const vals = panel.rows.map((r) => r.values[j]);
        const best = col.dir > 0 ? Math.max(...vals) : Math.min(...vals);
        const worst = col.dir > 0 ? Math.min(...vals) : Math.max(...vals);
        const pos = (v) => (best === worst ? 0.5 : (v - worst) / (best - worst));
        const g = el("g", {}, svg);
        rowBg(g, y, W, RH, false);
        const name = METRIC_LABEL[col.metric] || col.metric;
        text(g, L, cy + 4, name, { "text-anchor": "end" });
        el("line", { x1: X0, x2: X1, y1: cy, y2: cy, stroke: COLOR.grid }, g);
        const rank = (r) => (r.ours ? 2 : r.name === "AudioX" ? 1 : 0);  // draw ours on top
        panel.rows.slice().sort((a, b) => rank(a) - rank(b)).forEach((r) => {
          const shape = r.ours ? "pac" : r.name === "AudioX" ? "pac-outline" : "dot";
          marker(g, shape, X0 + pos(r.values[j]) * (X1 - X0), cy, shape === "dot" ? COLOR.context : color);
        });
        const lines = panel.rows.map((r) => ({ v: r.values[j], value: r.text[j], label: r.name, strong: r.ours,
          shape: r.ours ? "pac" : r.name === "AudioX" ? "pac-outline" : "dot", color: r.ours || r.name === "AudioX" ? color : COLOR.context }))
          .sort((a, b) => (col.dir > 0 ? b.v - a.v : a.v - b.v));
        const where = [dLabel, modeLabel].filter(Boolean).join(" · ");
        hoverRow(g, `${name}${where ? " · " + where : ""} (${col.dir > 0 ? "higher" : "lower"} is better)`, lines,
                 `${name}${where ? ", " + where : ""}: ` + lines.map((l) => l.label + " " + l.value).join(", "));
        y += RH;
      });
    });
    text(svg, X0, y + 20, "worse", { fill: COLOR.muted, "font-size": 11 });
    text(svg, X1, y + 20, "better →", { "text-anchor": "end", fill: COLOR.muted, "font-size": 11 });
  }

  // ---- 3. Teachers to student: change over AudioX, each domain's expert vs AudioMixdown ----
  function drawExperts() {
    const host = document.getElementById("chart-experts");
    if (!host || !R.experts) return;
    const t = R.experts, METRICS = ["Comp.", "CLAP", "AB"];
    legend(document.getElementById("legend-experts"), [
      { label: "Domain expert", shape: "bar", colors: Object.values(DOMAINS).map((d) => d.color) },
      { label: "AudioMixdown (ours)", shape: "bar", color: COLOR.ours }]);
    const change = (v, b) => 100 * (v - b) / b;
    const all = [];  // one shared x-scale for both panels
    t.panels.forEach((p) => {
      const base = p.rows.find((r) => r.name === "AudioX"), ours = p.rows.find((r) => r.ours);
      t.columns.forEach((c, j) => {
        if (METRICS.indexOf(c.metric) < 0) return;
        const ex = p.rows.find((r) => r.name === DOMAINS[c.domain].expert);
        all.push(change(ex.values[j], base.values[j]), change(ours.values[j], base.values[j]));
      });
    });
    const step = 25, lo = Math.floor(Math.min(0, ...all) / step) * step;
    const hi = Math.max(0, ...all) * 1.06;  // end just past the largest bar; ticks stop at the last step inside
    t.panels.forEach((p) => {
      const mode = panelMode(p.title);
      const base = p.rows.find((r) => r.name === "AudioX"), ours = p.rows.find((r) => r.ours);
      const W = 360, L = 92, X0 = L + 10, X1 = W - 12, BH = 8, GAP = 2, RH = 26, GH = 26, TOP = 26;
      const x = (v) => X0 + (v - lo) / (hi - lo) * (X1 - X0);
      const groups = Object.keys(DOMAINS);
      const H = TOP + groups.length * (GH + METRICS.length * RH) + 36;
      const wrap = document.createElement("div");
      wrap.className = "panel";
      host.appendChild(wrap);
      const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "viz", role: "group", "aria-label": `Change over AudioX, ${mode}` }, wrap);
      text(svg, (X0 + X1) / 2, 16, mode, { "text-anchor": "middle", "font-weight": 700, "font-size": 14 });
      const plotBottom = H - 36;
      for (let v = lo; v <= hi; v += step) {
        el("line", { x1: x(v), x2: x(v), y1: TOP, y2: plotBottom, stroke: v === 0 ? COLOR.zero : COLOR.grid, "stroke-width": v === 0 ? 1.5 : 1 }, svg);
        text(svg, x(v), plotBottom + 15, v === 0 ? "0" : (v > 0 ? "+" : "−") + Math.abs(v) + "%", { "text-anchor": "middle", fill: COLOR.muted, "font-size": 11 });
      }
      text(svg, X1, plotBottom + 31, "change over AudioX, better →", { "text-anchor": "end", fill: COLOR.muted, "font-size": 11 });
      let y = TOP;
      groups.forEach((dom) => {
        const d = DOMAINS[dom];
        el("rect", { x: 0, y: y + 8, width: 10, height: 10, rx: 2, fill: d.color }, svg);
        text(svg, 15, y + 17, d.label, { "font-weight": 650, "font-size": 12.5 });
        y += GH;
        METRICS.forEach((m) => {
          const j = t.columns.findIndex((c) => c.domain === dom && c.metric === m);
          const ex = p.rows.find((r) => r.name === d.expert);
          const vE = change(ex.values[j], base.values[j]), vO = change(ours.values[j], base.values[j]);
          const g = el("g", {}, svg);
          rowBg(g, y, W, RH, false);
          text(g, L, y + RH / 2 + 4, METRIC_LABEL[m], { "text-anchor": "end" });
          const top = y + (RH - 2 * BH - GAP) / 2;
          bar(g, x(0), x(vE), top, BH, d.color);
          bar(g, x(0), x(vO), top + BH + GAP, BH, COLOR.ours);
          const title = `${METRIC_LABEL[m]} · ${d.label} · ${mode}`;
          const lines = [
            { value: pct(vE), label: `${d.expert} (${ex.text[j]})`, shape: "bar", color: d.color },
            { value: pct(vO), label: `AudioMixdown (${ours.text[j]})`, shape: "bar", color: COLOR.ours, strong: true },
            { value: base.text[j], label: "AudioX", shape: "line", color: COLOR.zero },
          ];
          hoverRow(g, title, lines, `${title}: ${d.expert} ${pct(vE)}, AudioMixdown ${pct(vO)} over AudioX ${base.text[j]}`);
          y += RH;
        });
      });
    });
  }

  // Bar from the zero baseline: square at the baseline, 4px rounded at the data end.
  function bar(g, xb, xe, y, h, color) {
    const w = Math.abs(xe - xb);
    if (w < 0.5) return el("rect", { x: xb - 0.75, y, width: 1.5, height: h, fill: color }, g);
    const r = Math.min(4, w, h / 2), s = xe >= xb ? 1 : -1;
    const d = `M${xb} ${y}H${xe - s * r}Q${xe} ${y} ${xe} ${y + r}V${y + h - r}Q${xe} ${y + h} ${xe - s * r} ${y + h}H${xb}Z`;
    return el("path", { d, fill: color }, g);
  }

  // ---- input-mode switch for the main comparison ----
  const modeHost = document.querySelector('[data-chart-control="main-mode"]');
  let mainMode = "V2A";
  function drawMain() {
    const panel = R.main.panels.find((p) => panelMode(p.title) === mainMode);
    drawDotStrip("chart-main", "legend-main", R.main, panel, mainMode);
  }
  function sync() { if (modeHost) modeHost.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === mainMode))); }
  if (modeHost) {
    ["V2A", "VT2A"].forEach((m) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.value = m;
      b.textContent = m;
      b.addEventListener("click", () => { mainMode = m; sync(); drawMain(); });
      modeHost.appendChild(b);
    });
  }

  drawAblationTable();
  sync();
  if (R.main) drawMain();
  if (R.v2m) drawDotStrip("chart-v2m", "legend-v2m", R.v2m, R.v2m.panels[0], "");
  drawExperts();
  window.addEventListener("scroll", hideTip, { passive: true });
})();

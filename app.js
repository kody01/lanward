// Lanward: Interactive Home Network and Privacy Atlas
// 100% local, zero external API calls, zero telemetry.

import { PORT_RULES, DEMO_SCENARIOS } from "./data.js";

const THEME_KEY = "lanward-theme";
const HISTORY_KEY = "lanward-history-v1";
const SVG_NS = "http://www.w3.org/2000/svg";
const MAP_CENTER = { x: 380, y: 230 };

const SIMULATED_POOL = [
  {
    name: "Rogue IP Camera",
    vendor: "Unknown / OEM",
    type: "camera",
    macSuffix: "9A:11:4F",
    latencyMs: 28,
    ports: [23, 80, 554],
    notes: "Simulated unknown camera with Telnet and unauthenticated RTSP exposed."
  },
  {
    name: "Unknown Mini-Server",
    vendor: "Raspberry Pi",
    type: "server",
    macSuffix: "C4:8E:02",
    latencyMs: 9,
    ports: [22, 80, 8080],
    notes: "Simulated unidentified single-board computer running local web services."
  },
  {
    name: "Unverified Laptop",
    vendor: "Randomized MAC",
    type: "laptop",
    macSuffix: "7D:22:B1",
    latencyMs: 14,
    ports: [445, 3389],
    notes: "Simulated guest laptop exposing Windows file sharing and Remote Desktop."
  },
  {
    name: "Mystery Smart Hub",
    vendor: "Espressif",
    type: "iot",
    macSuffix: "5F:40:A8",
    latencyMs: 21,
    ports: [80, 1883],
    notes: "Simulated IoT bridge broadcasting an unencrypted MQTT broker."
  }
];

const DEVICE_ICONS = {
  router: `<rect x="-11" y="-6" width="22" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M-6 -6l-3-6M6 -6l3-6M-5 0h.01M0 0h.01M5 0h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  laptop: `<rect x="-10" y="-7" width="20" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M-13 9h26" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  phone: `<rect x="-6" y="-11" width="12" height="22" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M-1.5 7.5h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  server: `<rect x="-10" y="-10" width="20" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="-10" y="2" width="20" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M-6 -6h.01M-6 6h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
  printer: `<rect x="-10" y="-4" width="20" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M-6 -4v-6h12v6M-6 6v5h12v-5" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
  camera: `<circle cx="0" cy="0" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="0" cy="0" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 -5l5-3v16l-5-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`,
  iot: `<rect x="-7" y="-7" width="14" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M-3 -7v-4M3 -7v-4M-3 7v4M3 7v4M-7 -3h-4M-7 3h-4M7 -3h4M7 3h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  unknown: `<circle cx="0" cy="0" r="10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3 2"/><path d="M-2.8 -3a2.8 2.8 0 1 1 4 2.5c-.8.5-1.2 1-1.2 2M0 5.5h.01" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`
};

const state = {
  scenarioId: "risky-smarthome",
  snapshot: null,
  selectedId: null,
  search: "",
  riskFilter: "all",
  simIndex: 0,
  diffSummary: null,
  mitigatedFixes: new Set(),
  history: []
};

const el = {
  scenarioSelect: document.getElementById("scenario-select"),
  simulateBtn: document.getElementById("simulate-btn"),
  sampleDiffBtn: document.getElementById("sample-diff-btn"),
  liveScanBtn: document.getElementById("live-scan-btn"),
  importFile: document.getElementById("import-file"),
  saveSnapshotBtn: document.getElementById("save-snapshot-btn"),
  exportBtn: document.getElementById("export-btn"),
  themeBtn: document.getElementById("theme-btn"),
  diffBanner: document.getElementById("diff-banner"),
  diffSummary: document.getElementById("diff-summary"),
  clearDiffBtn: document.getElementById("clear-diff-btn"),
  statScore: document.getElementById("stat-score"),
  statScorePill: document.getElementById("stat-score-pill"),
  statScoreDelta: document.getElementById("stat-score-delta"),
  scoreFill: document.getElementById("score-fill"),
  scoreRingArc: document.getElementById("score-ring-arc"),
  scoreFormula: document.getElementById("score-formula"),
  statDevices: document.getElementById("stat-devices"),
  statUntrusted: document.getElementById("stat-untrusted"),
  statSubnet: document.getElementById("stat-subnet"),
  statPorts: document.getElementById("stat-ports"),
  statHighRisk: document.getElementById("stat-high-risk"),
  statEncryption: document.getElementById("stat-encryption"),
  statNetname: document.getElementById("stat-netname"),
  statDns: document.getElementById("stat-dns"),
  historyStrip: document.getElementById("history-strip"),
  historySparkline: document.getElementById("history-sparkline"),
  historyItems: document.getElementById("history-items"),
  clearHistoryBtn: document.getElementById("clear-history-btn"),
  mapSubtitle: document.getElementById("map-subtitle"),
  mapStage: document.getElementById("map-stage"),
  svg: document.getElementById("topology-svg"),
  inspectorTitle: document.getElementById("inspector-title"),
  inspectorSubtitle: document.getElementById("inspector-subtitle"),
  trustToggleBtn: document.getElementById("trust-toggle-btn"),
  inspectorBody: document.getElementById("inspector-body"),
  searchInput: document.getElementById("search-input"),
  riskFilter: document.getElementById("risk-filter"),
  deviceTbody: document.getElementById("device-tbody")
};

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function getPortRule(port) {
  return PORT_RULES[port] || {
    name: `TCP/${port}`,
    severity: "info",
    penalty: 2,
    summary: "Unclassified open TCP port.",
    why: "An open port outside the standard home profile may belong to a local utility or custom app.",
    fix: [
      `Identify which application listens on port ${port}.`,
      "Close or firewall the port if you do not recognize or need it."
    ]
  };
}

function normalizePorts(ports) {
  if (!Array.isArray(ports)) return [];
  const unique = new Set();
  for (const p of ports) {
    const n = Number(p);
    if (Number.isInteger(n) && n >= 1 && n <= 65535) unique.add(n);
  }
  return Array.from(unique).sort((a, b) => a - b);
}

function fixKey(deviceId, port) {
  return `${deviceId}:${port}`;
}

// --- Deterministic Risk and Scoring Engine ---

function analyzeDevice(device) {
  const ports = normalizePorts(device.ports);
  const findings = ports.map((port) => {
    const rule = getPortRule(port);
    const fixed = state.mitigatedFixes.has(fixKey(device.id, port));
    return { port, fixed, ...rule };
  });

  let activeRawPenalty = 0;
  let baselineRawPenalty = 0;
  let activeHighCount = 0;
  let activeMediumCount = 0;

  for (const f of findings) {
    baselineRawPenalty += f.penalty;
    if (!f.fixed) {
      activeRawPenalty += f.penalty;
      if (f.severity === "high") activeHighCount++;
      else if (f.severity === "medium") activeMediumCount++;
    }
  }

  const baselinePortPenalty = Math.min(baselineRawPenalty, 34);
  const portPenalty = Math.min(activeRawPenalty, 34);
  const mitigatedSaved = Math.max(0, baselinePortPenalty - portPenalty);
  const trustPenalty = device.trusted ? 0 : (activeHighCount > 0 ? 10 : 6);
  const totalPenalty = portPenalty + trustPenalty;

  let riskLevel = "clean";
  if (activeHighCount > 0) riskLevel = "high";
  else if (activeMediumCount > 0 || !device.trusted) riskLevel = "medium";

  return {
    ports,
    findings,
    highCount: activeHighCount,
    mediumCount: activeMediumCount,
    portPenalty,
    trustPenalty,
    mitigatedSaved,
    totalPenalty,
    riskLevel
  };
}

function analyzeNetwork(snapshot) {
  const network = snapshot.network || {};
  const enc = String(network.encryption || "").toLowerCase();
  const dns = String(network.dns || "").toLowerCase();

  let networkPenalty = 0;
  if (enc.includes("wep") || enc.includes("open") || enc.includes("none")) {
    networkPenalty += 22;
  } else if (enc.includes("wpa2-personal") || enc === "wpa2") {
    networkPenalty += 3;
  } else if (enc.includes("wpa3") || enc.includes("enterprise")) {
    networkPenalty += 0;
  } else if (enc && !enc.includes("unknown")) {
    networkPenalty += 4;
  }

  if (dns.includes("unencrypted") || dns.includes("isp default")) {
    networkPenalty += 4;
  }

  const deviceAnalyses = new Map();
  let totalPortPenalty = 0;
  let totalTrustPenalty = 0;
  let totalMitigatedSaved = 0;
  let totalPorts = 0;
  let highRiskPorts = 0;
  let untrustedCount = 0;

  for (const dev of snapshot.devices) {
    const info = analyzeDevice(dev);
    deviceAnalyses.set(dev.id, info);
    totalPortPenalty += info.portPenalty;
    totalTrustPenalty += info.trustPenalty;
    totalMitigatedSaved += info.mitigatedSaved;
    totalPorts += info.ports.length;
    highRiskPorts += info.highCount;
    if (!dev.trusted) untrustedCount++;
  }

  const rawScore = 100 - networkPenalty - totalPortPenalty - totalTrustPenalty;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  let tier = "Healthy";
  let tagClass = "tag-ok";
  let barColor = "var(--ok)";

  if (score < 50) {
    tier = "Critical";
    tagClass = "tag-risk";
    barColor = "var(--risk)";
  } else if (score < 75) {
    tier = "At risk";
    tagClass = "tag-warn";
    barColor = "var(--warn)";
  } else if (score < 90) {
    tier = "Fair";
    tagClass = "tag-ok";
    barColor = "var(--accent)";
  }

  return {
    score,
    tier,
    tagClass,
    barColor,
    networkPenalty,
    totalPortPenalty,
    totalTrustPenalty,
    totalMitigatedSaved,
    totalPorts,
    highRiskPorts,
    untrustedCount,
    deviceAnalyses
  };
}

// --- Local Snapshot History ---

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    state.history = Array.isArray(parsed) ? parsed.slice(-8) : [];
  } catch {
    state.history = [];
  }
}

function persistHistory() {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history.slice(-8)));
  } catch {
    // Ignore storage errors in private mode
  }
}

function saveCurrentSnapshot() {
  if (!state.snapshot) return;
  const analysis = analyzeNetwork(state.snapshot);
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  state.history.push({
    id: `hist-${Date.now()}`,
    label: state.snapshot.network.name || "Snapshot",
    time: timeStr,
    score: analysis.score,
    snapshot: clone(state.snapshot),
    mitigatedFixes: Array.from(state.mitigatedFixes)
  });

  if (state.history.length > 8) state.history = state.history.slice(-8);
  persistHistory();
  state.diffSummary = `Saved snapshot "${state.snapshot.network.name}" (${analysis.score}/100) to local history.`;
  renderDiffBanner();
  renderHistory();
}

function renderHistory() {
  if (state.history.length === 0) {
    el.historyStrip.hidden = true;
    return;
  }

  el.historyStrip.hidden = false;
  const spark = el.historySparkline;
  spark.innerHTML = "";

  const scores = state.history.map((h) => h.score);
  if (scores.length === 1) {
    const y = Math.round(22 - (scores[0] / 100) * 18);
    spark.appendChild(svgEl("circle", { cx: 60, cy: y, r: 3, fill: "var(--accent)" }));
  } else {
    const pts = scores.map((s, idx) => {
      const x = Math.round(6 + (idx / (scores.length - 1)) * 108);
      const y = Math.round(22 - (s / 100) * 18);
      return `${x},${y}`;
    });
    spark.appendChild(svgEl("polyline", {
      points: pts.join(" "),
      fill: "none",
      stroke: "var(--accent)",
      "stroke-width": 1.8,
      "stroke-linejoin": "round",
      "stroke-linecap": "round"
    }));
    const last = pts[pts.length - 1].split(",");
    spark.appendChild(svgEl("circle", { cx: last[0], cy: last[1], r: 2.8, fill: "var(--accent)" }));
  }

  el.historyItems.innerHTML = state.history.map((h, i) => `
    <button class="history-chip" type="button" data-hist-index="${i}" title="Restore this saved snapshot">
      <strong>${h.score}</strong>
      <span>${escapeHtml(h.label)}</span>
      <span class="mono">${escapeHtml(h.time)}</span>
    </button>
  `).join("");

  el.historyItems.querySelectorAll("[data-hist-index]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = state.history[Number(btn.getAttribute("data-hist-index"))];
      if (!item) return;
      state.snapshot = clone(item.snapshot);
      state.mitigatedFixes = new Set(item.mitigatedFixes || []);
      state.selectedId = state.snapshot.devices[0]?.id || null;
      state.diffSummary = `Restored local snapshot "${item.label}" (${item.score}/100) from ${item.time}.`;
      renderAll();
    });
  });
}

// --- Scenarios and Diff ---

function buildSnapshotFromScenario(scenarioId) {
  const s = DEMO_SCENARIOS[scenarioId] || DEMO_SCENARIOS["clean-home"];
  return {
    label: s.label,
    source: "scenario",
    network: clone(s.network),
    devices: s.devices.map((d) => ({
      ...clone(d),
      ports: normalizePorts(d.ports),
      isNew: false,
      changedPorts: false
    }))
  };
}

function selectScenario(scenarioId) {
  state.scenarioId = scenarioId;
  state.snapshot = buildSnapshotFromScenario(scenarioId);
  state.mitigatedFixes = new Set();
  state.diffSummary = null;
  state.simIndex = 0;

  const analysis = analyzeNetwork(state.snapshot);
  const firstRisky = state.snapshot.devices.find((d) => analysis.deviceAnalyses.get(d.id)?.riskLevel === "high");
  state.selectedId = firstRisky ? firstRisky.id : (state.snapshot.devices[0]?.id || null);

  el.scenarioSelect.value = scenarioId;
  renderAll();
}

function deviceKey(dev) {
  const mac = String(dev.mac || "").trim().toUpperCase();
  if (mac && mac !== "UNKNOWN" && mac !== "00:00:00:00:00:00") return `mac:${mac}`;
  return `ip:${String(dev.ip || "").trim()}`;
}

function computeDiff(previous, incoming) {
  const prevMap = new Map();
  for (const d of previous.devices) prevMap.set(deviceKey(d), d);

  const nextKeys = new Set();
  let added = 0;
  let portChanges = 0;

  const mergedDevices = incoming.devices.map((d) => {
    const key = deviceKey(d);
    nextKeys.add(key);
    const prev = prevMap.get(key);
    if (!prev) {
      added++;
      return { ...d, isNew: true, changedPorts: false };
    }
    const changed = normalizePorts(prev.ports).join(",") !== normalizePorts(d.ports).join(",");
    if (changed) portChanges++;
    return { ...d, isNew: false, changedPorts: changed };
  });

  let removed = 0;
  for (const k of prevMap.keys()) {
    if (!nextKeys.has(k)) removed++;
  }

  return { mergedDevices, added, removed, portChanges };
}

function simulateNewDevice() {
  if (!state.snapshot) return;
  const tpl = SIMULATED_POOL[state.simIndex % SIMULATED_POOL.length];
  state.simIndex++;

  const subnet = String(state.snapshot.network.subnet || "192.168.1.0/24");
  const prefixMatch = subnet.match(/^(\d+\.\d+\.\d+)\./);
  const prefix = prefixMatch ? prefixMatch[1] : "192.168.1";

  const usedIps = new Set(state.snapshot.devices.map((d) => d.ip));
  let octet = 160 + ((state.simIndex * 11) % 75);
  while (usedIps.has(`${prefix}.${octet}`) && octet < 254) octet++;

  const id = `sim-${Date.now().toString(36)}-${state.simIndex}`;
  const macTail = ((0x10 + state.simIndex * 7) % 250).toString(16).toUpperCase().padStart(2, "0");

  state.snapshot.devices.push({
    id,
    name: tpl.name,
    ip: `${prefix}.${octet}`,
    mac: `9E:${macTail}:${tpl.macSuffix}`,
    vendor: tpl.vendor,
    type: tpl.type,
    trusted: false,
    latencyMs: tpl.latencyMs,
    ports: normalizePorts(tpl.ports),
    notes: tpl.notes,
    isNew: true,
    changedPorts: false
  });

  state.selectedId = id;
  const totalNew = state.snapshot.devices.filter((d) => d.isNew).length;
  state.diffSummary = `Simulated alert: ${totalNew} new unverified device${totalNew === 1 ? "" : "s"} joined ${state.snapshot.network.name || "the network"}.`;
  renderAll();
}

function parseAndLoadJson(rawText, fileName) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    state.diffSummary = `Could not parse "${fileName}". Provide a valid JSON scan file.`;
    renderDiffBanner();
    return;
  }

  if (!parsed || !Array.isArray(parsed.devices)) {
    state.diffSummary = `Invalid scan schema in "${fileName}". Expected an object with a "devices" array.`;
    renderDiffBanner();
    return;
  }

  const incomingNetwork = {
    name: String(parsed.network?.name || fileName.replace(/\.json$/i, "") || "Imported scan"),
    subnet: String(parsed.network?.subnet || "Unknown subnet"),
    gateway: String(parsed.network?.gateway || ""),
    encryption: String(parsed.network?.encryption || "Unknown"),
    dns: String(parsed.network?.dns || "Local / Unknown"),
    scannedAt: String(parsed.network?.scannedAt || new Date().toISOString())
  };

  const incomingDevices = parsed.devices.map((d, idx) => ({
    id: String(d.id || `imp-${idx + 1}`),
    name: String(d.name || d.hostname || d.ip || `Device ${idx + 1}`),
    ip: String(d.ip || "0.0.0.0"),
    mac: String(d.mac || "Unknown").toUpperCase(),
    vendor: String(d.vendor || "Unknown"),
    type: String(d.type || "unknown").toLowerCase(),
    trusted: Boolean(d.trusted ?? false),
    latencyMs: Number.isFinite(Number(d.latencyMs)) ? Number(d.latencyMs) : null,
    ports: normalizePorts(d.ports),
    notes: String(d.notes || "")
  }));

  const incomingSnapshot = {
    label: incomingNetwork.name,
    source: "import",
    network: incomingNetwork,
    devices: incomingDevices
  };

  const diff = computeDiff(state.snapshot, incomingSnapshot);
  incomingSnapshot.devices = diff.mergedDevices;

  state.snapshot = incomingSnapshot;
  state.mitigatedFixes = new Set();
  state.diffSummary = `Loaded "${fileName}" (${incomingDevices.length} devices): ${diff.added} new, ${diff.removed} removed, ${diff.portChanges} port change${diff.portChanges === 1 ? "" : "s"} vs previous view.`;

  const firstNew = incomingSnapshot.devices.find((d) => d.isNew);
  state.selectedId = firstNew ? firstNew.id : (incomingSnapshot.devices[0]?.id || null);
  renderAll();
}

async function loadSampleScan() {
  try {
    const res = await fetch("./sample-scan.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    parseAndLoadJson(text, "sample-scan.json");
  } catch {
    state.diffSummary = "Could not load sample-scan.json. Start a local server or drop the file onto the map.";
    renderDiffBanner();
  }
}

// --- Rendering ---

function renderStats(analysis) {
  const net = state.snapshot.network;

  el.statScore.textContent = String(analysis.score);
  el.statScorePill.textContent = analysis.tier;
  el.statScorePill.className = `status-tag ${analysis.tagClass}`;
  el.scoreFill.style.width = `${analysis.score}%`;
  el.scoreFill.style.background = analysis.barColor;
  if (el.scoreRingArc) {
    const circumference = 188.5;
    const offset = circumference - (analysis.score / 100) * circumference;
    el.scoreRingArc.setAttribute("stroke-dashoffset", offset.toFixed(1));
    el.scoreRingArc.setAttribute("stroke", analysis.barColor);
  }

  if (analysis.totalMitigatedSaved > 0) {
    el.statScoreDelta.hidden = false;
    el.statScoreDelta.textContent = `+${analysis.totalMitigatedSaved} fixed`;
  } else {
    el.statScoreDelta.hidden = true;
  }

  const parts = [
    `100 base`,
    `- ${analysis.networkPenalty} network`,
    `- ${analysis.totalPortPenalty} ports`,
    `- ${analysis.totalTrustPenalty} unverified`
  ];
  el.scoreFormula.textContent = `${parts.join(" ")} = ${analysis.score} (clamped 0 to 100)`;

  el.statDevices.textContent = String(state.snapshot.devices.length);
  el.statUntrusted.textContent = `${analysis.untrustedCount} unverified`;
  el.statUntrusted.className = analysis.untrustedCount > 0 ? "status-tag tag-warn" : "status-tag tag-ok";
  el.statSubnet.textContent = net.subnet || "Unknown subnet";

  el.statPorts.textContent = String(analysis.totalPorts);
  el.statHighRisk.textContent = `${analysis.highRiskPorts} high-risk`;
  el.statHighRisk.className = analysis.highRiskPorts > 0 ? "status-tag tag-risk" : "status-tag tag-ok";
  el.statEncryption.textContent = `Wi-Fi: ${net.encryption || "Unknown"}`;

  el.statNetname.textContent = net.name || "Local network";
  el.statDns.textContent = `DNS: ${net.dns || "Unknown"}`;
}

function renderDiffBanner() {
  if (state.diffSummary) {
    el.diffSummary.textContent = state.diffSummary;
    el.diffBanner.classList.add("visible");
  } else {
    el.diffSummary.textContent = "";
    el.diffBanner.classList.remove("visible");
  }
}

function findGateway(devices, network) {
  if (network?.gateway) {
    const byIp = devices.find((d) => d.ip === network.gateway);
    if (byIp) return byIp;
  }
  return devices.find((d) => d.type === "router") || devices[0] || null;
}

function computePositions(devices, gateway) {
  const pos = new Map();
  if (!gateway) return pos;

  pos.set(gateway.id, { x: MAP_CENTER.x, y: MAP_CENTER.y });
  const others = devices.filter((d) => d.id !== gateway.id);
  const count = others.length;
  if (count === 0) return pos;

  const useTwoRings = count > 10;
  others.forEach((dev, i) => {
    const ring = useTwoRings && i % 2 === 1 ? 1 : 0;
    const rx = useTwoRings ? (ring === 0 ? 205 : 298) : 255;
    const ry = useTwoRings ? (ring === 0 ? 118 : 168) : 154;
    const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
    pos.set(dev.id, {
      x: Math.round(MAP_CENTER.x + Math.cos(angle) * rx),
      y: Math.round(MAP_CENTER.y + Math.sin(angle) * ry)
    });
  });
  return pos;
}

function deviceMatchesFilter(dev, info) {
  const query = state.search.trim().toLowerCase();
  const filter = state.riskFilter;
  if (filter === "high" && info.riskLevel !== "high") return false;
  if (filter === "medium" && info.riskLevel !== "medium") return false;
  if (filter === "untrusted" && dev.trusted) return false;
  if (filter === "clean" && info.riskLevel !== "clean") return false;
  if (!query) return true;
  const portLabels = info.ports.map((p) => `${p} ${getPortRule(p).name}`).join(" ");
  const haystack = [dev.name, dev.ip, dev.mac, dev.vendor, dev.type, dev.notes, portLabels].join(" ").toLowerCase();
  return haystack.includes(query);
}

function setHoveredDevice(deviceId) {
  el.svg.querySelectorAll(".topo-node").forEach((node) => {
    node.classList.toggle("hovered", Boolean(deviceId) && node.getAttribute("data-node-id") === deviceId);
  });
  el.svg.querySelectorAll(".topo-edge").forEach((edge) => {
    edge.classList.toggle("hovered", Boolean(deviceId) && edge.getAttribute("data-edge-id") === deviceId);
  });
}

function renderTopology(analysis) {
  const svg = el.svg;
  svg.innerHTML = "";

  const devices = state.snapshot.devices;
  const gateway = findGateway(devices, state.snapshot.network);
  const positions = computePositions(devices, gateway);

  el.mapSubtitle.textContent = state.snapshot.source === "import"
    ? `Imported scan (${devices.length} hosts). Drop another JSON file to compare.`
    : "Select a device to inspect ports and fixes. Drop a JSON scan here to compare.";

  if (!gateway) {
    const empty = svgEl("text", {
      x: MAP_CENTER.x,
      y: MAP_CENTER.y,
      "text-anchor": "middle",
      fill: "var(--ink-muted)",
      "font-size": 14
    });
    empty.textContent = "No devices found in this network snapshot.";
    svg.appendChild(empty);
    return;
  }

  // Concentric cartographic range rings
  [112, 198, 286].forEach((r, idx) => {
    svg.appendChild(svgEl("ellipse", {
      cx: MAP_CENTER.x,
      cy: MAP_CENTER.y,
      rx: r,
      ry: Math.round(r * 0.6),
      fill: "none",
      stroke: "var(--map-ring)",
      "stroke-width": 1,
      "stroke-dasharray": idx === 1 ? "4 5" : "none"
    }));
  });

  // Subtle compass tick marks on outer perimeter
  for (let deg = 0; deg < 360; deg += 30) {
    const rad = (deg * Math.PI) / 180;
    const x1 = MAP_CENTER.x + Math.cos(rad) * 282;
    const y1 = MAP_CENTER.y + Math.sin(rad) * 169;
    const x2 = MAP_CENTER.x + Math.cos(rad) * 290;
    const y2 = MAP_CENTER.y + Math.sin(rad) * 174;
    svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: "var(--map-ring)", "stroke-width": 1.2 }));
  }

  const edgesLayer = svgEl("g");
  const nodesLayer = svgEl("g");
  svg.appendChild(edgesLayer);
  svg.appendChild(nodesLayer);

  const gwPos = positions.get(gateway.id);

  for (const dev of devices) {
    if (dev.id === gateway.id) continue;
    const p = positions.get(dev.id);
    const info = analysis.deviceAnalyses.get(dev.id);
    const classes = ["topo-edge"];
    if (dev.isNew) classes.push("new-edge");
    else if (info.riskLevel === "high") classes.push("risk");
    if (dev.id === state.selectedId) classes.push("active");
    if (!deviceMatchesFilter(dev, info) && dev.id !== gateway.id) classes.push("dimmed");

    edgesLayer.appendChild(svgEl("line", {
      x1: gwPos.x,
      y1: gwPos.y,
      x2: p.x,
      y2: p.y,
      class: classes.join(" "),
      "data-edge-id": dev.id
    }));
  }

  for (const dev of devices) {
    const p = positions.get(dev.id);
    const info = analysis.deviceAnalyses.get(dev.id);
    const isSelected = dev.id === state.selectedId;
    const isGateway = dev.id === gateway.id;
    const radius = isGateway ? 30 : 24;

    const classes = ["topo-node"];
    if (isSelected) classes.push("selected");
    if (dev.isNew) classes.push("new-node");
    else if (info.riskLevel === "high") classes.push("risk");
    else if (info.riskLevel === "medium") classes.push("warn");
    else classes.push("ok");

    const isDimmed = !deviceMatchesFilter(dev, info) && dev.id !== gateway.id;
    if (isDimmed) classes.push("dimmed");

    const g = svgEl("g", {
      transform: `translate(${p.x}, ${p.y})`,
      class: classes.join(" "),
      "data-node-id": dev.id,
      role: "button",
      tabindex: "0",
      "aria-label": `${dev.name}, ${dev.ip}, ${info.riskLevel} risk, ${info.ports.length} open ports`
    });

    g.appendChild(svgEl("circle", { r: radius, class: "node-ring" }));

    const iconColor = dev.isNew
      ? "var(--new-badge)"
      : info.riskLevel === "high"
        ? "var(--risk)"
        : info.riskLevel === "medium"
          ? "var(--warn)"
          : "var(--ok)";

    const iconWrap = svgEl("g", {
      style: `color: ${iconColor};`,
      transform: isGateway ? "scale(1.05)" : "scale(0.92)"
    });
    iconWrap.innerHTML = DEVICE_ICONS[dev.type] || DEVICE_ICONS.unknown;
    g.appendChild(iconWrap);

    if (dev.isNew || info.ports.length > 0) {
      const badgeColor = dev.isNew
        ? "var(--new-badge)"
        : info.riskLevel === "high"
          ? "var(--risk)"
          : info.riskLevel === "medium"
            ? "var(--warn)"
            : "var(--ok)";

      const bx = isGateway ? 22 : 18;
      const by = isGateway ? -20 : -17;
      g.appendChild(svgEl("circle", { cx: bx, cy: by, r: 9.5, fill: badgeColor }));
      const badgeText = svgEl("text", {
        x: bx,
        y: by + 3.4,
        "text-anchor": "middle",
        fill: "#ffffff",
        "font-size": dev.isNew ? "6.6" : "9.5",
        "font-weight": "700"
      });
      badgeText.textContent = dev.isNew ? "NEW" : String(info.ports.length);
      g.appendChild(badgeText);
    }

    const label = svgEl("text", { y: radius + 16, class: "node-label" });
    label.textContent = dev.name.length > 18 ? `${dev.name.slice(0, 17)}…` : dev.name;
    g.appendChild(label);

    const ipText = svgEl("text", { y: radius + 29, class: "node-ip" });
    ipText.textContent = dev.ip;
    g.appendChild(ipText);

    const handleSelect = () => {
      state.selectedId = dev.id;
      renderAll();
    };
    g.addEventListener("click", handleSelect);
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleSelect();
      }
    });

    nodesLayer.appendChild(g);
  }
}

const DEVICE_PROFILES = {
  router: {
    label: "Network gateway / Wi-Fi router",
    desc: "Main box connecting your home devices to the internet. Keep its admin panel off the public web and update firmware.",
    art: `<svg viewBox="0 0 64 48" width="64" height="48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 22V9M46 22V9"/><circle cx="18" cy="7.5" r="1.8" fill="currentColor"/><circle cx="46" cy="7.5" r="1.8" fill="currentColor"/><rect x="8" y="22" width="48" height="15" rx="2" fill="var(--surface)"/><line x1="15" y1="29.5" x2="21" y2="29.5"/><circle cx="48" cy="29.5" r="2" fill="var(--accent)" stroke="none"/><circle cx="40" cy="29.5" r="1.5" fill="var(--ok)" stroke="none"/><path d="M14 37v3M50 37v3"/></svg>`
  },
  laptop: {
    label: "Personal computer or laptop",
    desc: "Workstation, gaming PC, or notebook. File sharing (SMB) and Remote Desktop (RDP) should stay off on shared Wi-Fi.",
    art: `<svg viewBox="0 0 64 48" width="64" height="48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="13" y="9" width="38" height="24" rx="2" fill="var(--surface)"/><line x1="17" y1="27" x2="31" y2="27" stroke="var(--accent)"/><line x1="17" y1="15" x2="27" y2="15" opacity="0.5"/><line x1="17" y1="19" x2="39" y2="19" opacity="0.5"/><path d="M7 33h50l-3 6H10l-3-6z" fill="var(--surface-subtle)"/></svg>`
  },
  phone: {
    label: "Smartphone or tablet",
    desc: "Modern phones use randomized private MAC addresses per Wi-Fi network, which is normal and helps prevent tracking.",
    art: `<svg viewBox="0 0 64 48" width="64" height="48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="21" y="5" width="22" height="38" rx="3" fill="var(--surface)"/><line x1="28" y1="9" x2="36" y2="9"/><circle cx="32" cy="38" r="1.6" fill="var(--accent)" stroke="none"/><line x1="25" y1="16" x2="39" y2="16" opacity="0.45"/><line x1="25" y1="21" x2="35" y2="21" opacity="0.45"/></svg>`
  },
  server: {
    label: "NAS, mini-server, or Raspberry Pi",
    desc: "Always-on storage or local service host. Enforce HTTPS/SSH keys and avoid leaving plain FTP or dev consoles open.",
    art: `<svg viewBox="0 0 64 48" width="64" height="48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="7" width="40" height="10" rx="1.5" fill="var(--surface)"/><rect x="12" y="19" width="40" height="10" rx="1.5" fill="var(--surface)"/><rect x="12" y="31" width="40" height="10" rx="1.5" fill="var(--surface)"/><circle cx="45" cy="12" r="1.6" fill="var(--ok)" stroke="none"/><circle cx="45" cy="24" r="1.6" fill="var(--accent)" stroke="none"/><circle cx="45" cy="36" r="1.6" fill="var(--ok)" stroke="none"/><line x1="17" y1="12" x2="30" y2="12"/><line x1="17" y1="24" x2="27" y2="24"/><line x1="17" y1="36" x2="32" y2="36"/></svg>`
  },
  printer: {
    label: "Network printer",
    desc: "Shared office or home printer. Raw print port 9100 accepts jobs from any device on the same subnet without a login.",
    art: `<svg viewBox="0 0 64 48" width="64" height="48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="19" y="7" width="26" height="11" fill="var(--surface)"/><rect x="10" y="18" width="44" height="15" rx="2" fill="var(--surface-subtle)"/><rect x="19" y="28" width="26" height="13" fill="var(--surface)"/><circle cx="47" cy="23" r="1.6" fill="var(--ok)" stroke="none"/><line x1="24" y1="33" x2="40" y2="33" opacity="0.5"/><line x1="24" y1="37" x2="35" y2="37" opacity="0.5"/></svg>`
  },
  camera: {
    label: "IP security camera",
    desc: "Networked video camera. Budget cameras often expose Telnet (23) or unencrypted RTSP video streams (554).",
    art: `<svg viewBox="0 0 64 48" width="64" height="48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="13" width="32" height="22" rx="3" fill="var(--surface)"/><path d="M42 20l12-6v20l-12-6" fill="var(--surface-subtle)"/><circle cx="26" cy="24" r="6.5"/><circle cx="26" cy="24" r="2.5" fill="var(--risk)" stroke="none"/><line x1="16" y1="35" x2="12" y2="41"/></svg>`
  },
  iot: {
    label: "Smart-home / IoT device",
    desc: "Thermostat, sensor hub, smart plug, or TV. Best placed on an isolated Guest or IoT Wi-Fi network.",
    art: `<svg viewBox="0 0 64 48" width="64" height="48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="20" y="12" width="24" height="24" rx="3" fill="var(--surface)"/><path d="M26 12V7M32 12V7M38 12V7M26 41v-5M32 41v-5M38 41v-5M15 19h5M15 24h5M15 29h5M44 19h5M44 24h5M44 29h5"/><circle cx="32" cy="24" r="4" fill="var(--accent-soft)" stroke="var(--accent)"/></svg>`
  },
  unknown: {
    label: "Unidentified device",
    desc: "Could not be matched confidently from its MAC prefix or open ports. Check your router's DHCP client list to confirm who owns it.",
    art: `<svg viewBox="0 0 64 48" width="64" height="48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="9" width="36" height="30" rx="3" fill="var(--surface)" stroke-dasharray="4 3"/><path d="M27.5 19.5a4.5 4.5 0 1 1 6.5 4c-1.4.8-2 1.6-2 3.2"/><circle cx="32" cy="31.5" r="1.4" fill="var(--accent)" stroke="none"/></svg>`
  }
};

// Offline IEEE OUI prefix table (first 3 octets identify manufacturer, NOT exact model)
const OUI_DB = {
  "00:11:32": { vendor: "Synology", families: "DiskStation / RackStation NAS" },
  "00:1A:1E": { vendor: "Aruba Networks", families: "Enterprise AP / Campus switch" },
  "00:1E:0B": { vendor: "HP", families: "LaserJet / OfficeJet printer" },
  "00:24:D7": { vendor: "Intel / D-Link", families: "Legacy router, media box, or Wi-Fi adapter" },
  "10:60:4B": { vendor: "HP", families: "Printer, DeskJet, or EliteBook" },
  "18:B4:30": { vendor: "Google Nest", families: "Nest Thermostat / Nest Cam / Protect" },
  "24:6F:28": { vendor: "Espressif", families: "ESP32 / ESP8266 smart-home module" },
  "3C:52:82": { vendor: "ASUS / HP", families: "ASUS TUF / ROG / Zenbook or HP laptop" },
  "44:19:B6": { vendor: "Hikvision / OEM", families: "IP security camera / NVR" },
  "54:2A:1B": { vendor: "LG / Sonos", families: "Smart TV or wireless speaker" },
  "66:A1:2C": { vendor: "Samsung", families: "Galaxy S / A series phone or tablet" },
  "70:85:C2": { vendor: "ASRock / MSI", families: "Desktop motherboard / Gaming PC" },
  "88:B1:11": { vendor: "Intel / Lenovo", families: "ThinkPad / IdeaPad / Legion laptop" },
  "A4:2B:8C": { vendor: "Ubiquiti", families: "UniFi gateway, AP, or Dream Machine" },
  "A8:A1:59": { vendor: "Acer / ASRock", families: "Aspire / Nitro / Swift PC" },
  "B8:27:EB": { vendor: "Raspberry Pi", families: "Raspberry Pi 1–3 / Zero W" },
  "C0:56:27": { vendor: "TP-Link / Belkin", families: "Archer / Deco router or extender" },
  "D8:6C:63": { vendor: "Google", families: "Pixel phone / Chromecast / Home" },
  "DC:A6:32": { vendor: "Raspberry Pi", families: "Raspberry Pi 4 Model B" },
  "E4:5F:01": { vendor: "Raspberry Pi", families: "Raspberry Pi 4 / 400 / 5" },
  "F0:98:9D": { vendor: "Apple", families: "iPhone (e.g. 11–16 Pro) / iPad / MacBook" },
  "00:14:22": { vendor: "Dell", families: "Latitude / XPS / Inspiron / OptiPlex" },
  "D4:BE:D9": { vendor: "Dell", families: "Latitude / Precision / XPS" },
  "1C:1B:0D": { vendor: "Giga-Byte", families: "Desktop PC motherboard" },
  "04:D4:C4": { vendor: "ASUSTeK", families: "ASUS TUF / ROG / Zenbook / Router" },
  "B0:6E:BF": { vendor: "ASUSTeK", families: "ASUS TUF / ROG / VivoBook" },
  "28:CF:E9": { vendor: "Apple", families: "MacBook / iMac / iPhone / iPad" },
  "3C:22:FB": { vendor: "Apple", families: "MacBook Air / Pro / iPhone" },
  "F4:5C:89": { vendor: "Apple", families: "iPhone / iPad / Apple TV" },
  "64:16:66": { vendor: "Xiaomi", families: "Redmi / POCO / Mi phone or IoT" },
  "8C:DF:9D": { vendor: "Sony", families: "PlayStation / Bravia TV / Xperia" },
  "FC:F1:52": { vendor: "Samsung", families: "Galaxy phone / Smart TV" }
};

function describeMac(mac, vendor) {
  const clean = String(mac || "").trim().toUpperCase();
  if (!clean || clean === "UNKNOWN") {
    return {
      vendorText: vendor || "Unknown",
      families: "Not identifiable without MAC",
      note: "MAC address unavailable from this scan."
    };
  }
  const octets = clean.split(":");
  const first = parseInt(octets[0], 16);
  const oui = octets.slice(0, 3).join(":");
  const entry = OUI_DB[oui];

  if (entry) {
    return {
      vendorText: entry.vendor,
      families: entry.families,
      note: `OUI ${oui} → ${entry.vendor}. Exact model cannot be read from MAC alone.`
    };
  }

  if (!Number.isNaN(first) && Boolean(first & 0x02)) {
    return {
      vendorText: "Randomized / Private MAC",
      families: "Typical on iPhone, Pixel, Galaxy, Windows 11, macOS",
      note: `Locally-administered bit set (${oui}). Exact brand/model is hidden for privacy.`
    };
  }

  return {
    vendorText: vendor || "Unknown vendor",
    families: "Unknown hardware family",
    note: `OUI ${oui} is not in the local table. Check your router's client list for hostname.`
  };
}

function renderInspector(analysis) {
  const dev = state.snapshot.devices.find((d) => d.id === state.selectedId);
  if (!dev) {
    el.inspectorTitle.textContent = "Select a device";
    el.inspectorSubtitle.textContent = "Security coach";
    el.trustToggleBtn.style.display = "none";
    el.inspectorBody.innerHTML = `<p class="empty-msg">Click any node on the map or a row in the table to inspect open ports, check off fixes, and see the score update live.</p>`;
    return;
  }

  const info = analysis.deviceAnalyses.get(dev.id);
  const profile = DEVICE_PROFILES[dev.type] || DEVICE_PROFILES.unknown;
  const macHint = describeMac(dev.mac, dev.vendor);

  el.inspectorTitle.textContent = dev.name;
  el.inspectorSubtitle.textContent = `${dev.ip} (${dev.vendor || "Unknown"})`;
  el.trustToggleBtn.style.display = "inline-flex";
  el.trustToggleBtn.textContent = dev.trusted ? "Mark unverified" : "Mark trusted";

  const statusTag = dev.isNew
    ? `<span class="status-tag tag-new">New device</span>`
    : info.riskLevel === "high"
      ? `<span class="status-tag tag-risk">High risk</span>`
      : info.riskLevel === "medium"
        ? `<span class="status-tag tag-warn">Needs review</span>`
        : `<span class="status-tag tag-ok">Clean</span>`;

  const previewHtml = `
    <div class="device-preview">
      <div class="device-thumb" aria-hidden="true">${profile.art}</div>
      <div class="device-preview-text">
        <strong>${escapeHtml(profile.label)}</strong>
        <p>${escapeHtml(profile.desc)}</p>
        <div class="oui-line"><strong>Manufacturer:</strong> ${escapeHtml(macHint.vendorText)} · <span>Possible line:</span> ${escapeHtml(macHint.families)}</div>
        <span class="device-mac-hint mono">${escapeHtml(macHint.note)}</span>
      </div>
    </div>
    <label class="model-label-row">
      <span>Custom model / note (optional)</span>
      <input type="text" class="model-input" id="custom-model-input" value="${escapeHtml(dev.customModel || "")}" placeholder="e.g. Dell Latitude 5420, ASUS TUF, iPhone 15 Pro..." />
    </label>
    <div class="recognize-box ${dev.flagged ? "flagged" : dev.trusted ? "recognized" : ""}">
      <div>
        <strong>Do you recognize this device?</strong>
        <p>${
          dev.flagged
            ? "Flagged as unrecognized. Check your router's DHCP list, block this MAC, or change your Wi-Fi password."
            : dev.trusted
              ? "Marked as your device. You can still inspect its open ports below."
              : "Confirm whether this hardware belongs to your home or a guest."
        }</p>
      </div>
      <div class="recognize-actions">
        <button class="btn btn-sm ${dev.trusted ? "btn-primary" : ""}" type="button" data-recognize="yes">Yes, I own it</button>
        <button class="btn btn-sm ${dev.flagged ? "btn-danger" : ""}" type="button" data-recognize="no">No, flag it</button>
      </div>
    </div>
  `;

  const metaHtml = `
    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
      ${statusTag}
      <span class="status-tag tag-neutral">${dev.trusted ? "Trusted" : "Unverified"}</span>
      ${dev.flagged ? `<span class="status-tag tag-risk">Flagged</span>` : ""}
      ${dev.changedPorts ? `<span class="status-tag tag-new">Ports changed</span>` : ""}
    </div>
    ${previewHtml}
    <div class="meta-grid">
      <div class="meta-item"><span>IP address</span><strong class="mono">${escapeHtml(dev.ip)}</strong></div>
      <div class="meta-item"><span>MAC address</span><strong class="mono">${escapeHtml(dev.mac || "Unknown")}</strong></div>
      <div class="meta-item"><span>Vendor</span><strong>${escapeHtml(dev.vendor || "Unknown")}</strong></div>
      <div class="meta-item"><span>Latency</span><strong class="mono">${dev.latencyMs !== null ? `${escapeHtml(dev.latencyMs)} ms` : "n/a"}</strong></div>
    </div>
    ${dev.notes ? `<p class="empty-msg">${escapeHtml(dev.notes)}</p>` : ""}
  `;

  const coachCards = [];

  if (dev.isNew) {
    coachCards.push(`
      <div class="coach-card">
        <div class="coach-head">
          <strong>New device detected</strong>
          <span class="status-tag tag-new">Action</span>
        </div>
        <p>This device was not in the previous view. Verify it belongs to your household before trusting it.</p>
        <ul>
          <li>Match its MAC address in your router's connected devices list.</li>
          <li>If unrecognized, block it or rotate your Wi-Fi password.</li>
        </ul>
      </div>
    `);
  }

  if (!dev.trusted) {
    coachCards.push(`
      <div class="coach-card">
        <div class="coach-head">
          <strong>Unverified ownership (-${info.trustPenalty} pts)</strong>
          <span class="status-tag tag-warn">Review</span>
        </div>
        <p>Unknown devices on a LAN can probe local services and file shares.</p>
        <ul>
          <li>Use <strong>Mark trusted</strong> above once you confirm ownership.</li>
        </ul>
      </div>
    `);
  }

  for (const f of info.findings) {
    const tagCls = f.fixed
      ? "tag-ok"
      : f.severity === "high"
        ? "tag-risk"
        : f.severity === "medium"
          ? "tag-warn"
          : "tag-neutral";
    const steps = f.fix.map((s) => `<li>${escapeHtml(s)}</li>`).join("");
    const penaltyText = f.penalty > 0
      ? (f.fixed ? ` (saved ${f.penalty} pts)` : ` (-${f.penalty} pts)`)
      : "";
    const checkId = `fix-${dev.id}-${f.port}`;

    coachCards.push(`
      <div class="coach-card ${f.fixed ? "fixed" : ""}">
        <div class="coach-head">
          <strong>Port ${f.port} (${escapeHtml(f.name)})${penaltyText}</strong>
          <span class="status-tag ${tagCls}">${f.fixed ? "Fixed" : escapeHtml(f.severity)}</span>
        </div>
        <p><strong>${escapeHtml(f.summary)}</strong> ${escapeHtml(f.why)}</p>
        <ul>${steps}</ul>
        ${f.penalty > 0 ? `
          <label class="fix-toggle" for="${escapeHtml(checkId)}">
            <input type="checkbox" id="${escapeHtml(checkId)}" data-fix-device="${escapeHtml(dev.id)}" data-fix-port="${f.port}" ${f.fixed ? "checked" : ""} />
            Mark as fixed (simulate remediation)
          </label>
        ` : ""}
      </div>
    `);
  }

  if (coachCards.length === 0) {
    coachCards.push(`
      <div class="coach-card">
        <div class="coach-head">
          <strong>Clean posture</strong>
          <span class="status-tag tag-ok">OK</span>
        </div>
        <p>This device is trusted and exposes no risky inbound ports in this scan.</p>
        <ul>
          <li>Keep automatic security updates enabled.</li>
        </ul>
      </div>
    `);
  }

  el.inspectorBody.innerHTML = `${metaHtml}<div class="coach-list">${coachCards.join("")}</div>`;

  const customModelInput = document.getElementById("custom-model-input");
  if (customModelInput) {
    customModelInput.addEventListener("input", () => {
      dev.customModel = customModelInput.value;
    });
  }

  el.inspectorBody.querySelectorAll("[data-recognize]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const answer = btn.getAttribute("data-recognize");
      if (answer === "yes") {
        dev.trusted = true;
        dev.flagged = false;
      } else {
        dev.trusted = false;
        dev.flagged = true;
      }
      renderAll();
    });
  });

  el.inspectorBody.querySelectorAll("input[data-fix-device]").forEach((cb) => {
    cb.addEventListener("change", () => {
      const id = cb.getAttribute("data-fix-device");
      const port = Number(cb.getAttribute("data-fix-port"));
      const key = fixKey(id, port);
      if (cb.checked) state.mitigatedFixes.add(key);
      else state.mitigatedFixes.delete(key);
      renderAll();
    });
  });
}

function renderTable(analysis) {
  const query = state.search.trim().toLowerCase();
  const filter = state.riskFilter;

  const filtered = state.snapshot.devices.filter((dev) => {
    const info = analysis.deviceAnalyses.get(dev.id);
    if (filter === "high" && info.riskLevel !== "high") return false;
    if (filter === "medium" && info.riskLevel !== "medium") return false;
    if (filter === "untrusted" && dev.trusted) return false;
    if (filter === "clean" && info.riskLevel !== "clean") return false;

    if (!query) return true;
    const portLabels = info.ports.map((p) => `${p} ${getPortRule(p).name}`).join(" ");
    const haystack = [dev.name, dev.ip, dev.mac, dev.vendor, dev.type, dev.notes, portLabels].join(" ").toLowerCase();
    return haystack.includes(query);
  });

  if (filtered.length === 0) {
    el.deviceTbody.innerHTML = `<tr><td colspan="6" class="empty-msg" style="text-align:center; padding:22px;">No devices match the current filter.</td></tr>`;
    return;
  }

  el.deviceTbody.innerHTML = filtered.map((dev) => {
    const info = analysis.deviceAnalyses.get(dev.id);
    const isSelected = dev.id === state.selectedId;
    const portsText = info.ports.length > 0 ? info.ports.join(", ") : "None";
    const statusTag = dev.isNew
      ? `<span class="status-tag tag-new">New</span>`
      : info.riskLevel === "high"
        ? `<span class="status-tag tag-risk">High risk</span>`
        : info.riskLevel === "medium"
          ? `<span class="status-tag tag-warn">Review</span>`
          : `<span class="status-tag tag-ok">Clean</span>`;

    return `
      <tr class="${isSelected ? "selected" : ""}" data-id="${escapeHtml(dev.id)}" tabindex="0">
        <td><strong>${escapeHtml(dev.name)}</strong>${!dev.trusted ? ` <span class="status-tag tag-neutral" style="margin-left:4px;">Unverified</span>` : ""}</td>
        <td class="mono">${escapeHtml(dev.ip)}</td>
        <td><div>${escapeHtml(dev.vendor || "Unknown")}</div><div class="mono metric-sub">${escapeHtml(dev.mac || "Unknown")}</div></td>
        <td class="mono">${escapeHtml(portsText)}</td>
        <td class="mono">${dev.latencyMs !== null ? `${escapeHtml(dev.latencyMs)} ms` : "n/a"}</td>
        <td>${statusTag}</td>
      </tr>
    `;
  }).join("");

  el.deviceTbody.querySelectorAll("tr[data-id]").forEach((row) => {
    const id = row.getAttribute("data-id");
    const choose = () => {
      state.selectedId = id;
      renderAll();
    };
    row.addEventListener("click", choose);
    row.addEventListener("mouseenter", () => setHoveredDevice(id));
    row.addEventListener("mouseleave", () => setHoveredDevice(null));
    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        choose();
      }
    });
  });
}

function renderAll() {
  if (!state.snapshot) return;
  const analysis = analyzeNetwork(state.snapshot);
  renderDiffBanner();
  renderStats(analysis);
  renderHistory();
  renderTopology(analysis);
  renderInspector(analysis);
  renderTable(analysis);
}

// --- Report Export ---

function exportReport() {
  const analysis = analyzeNetwork(state.snapshot);
  const net = state.snapshot.network;
  const timestamp = new Date().toISOString();

  const rows = state.snapshot.devices.map((dev) => {
    const info = analysis.deviceAnalyses.get(dev.id);
    const fixes = info.findings
      .filter((f) => f.severity !== "info")
      .map((f) => `<li><strong>Port ${f.port} (${escapeHtml(f.name)}):</strong> ${f.fixed ? "[Marked fixed] " : ""}${escapeHtml(f.fix[0] || f.summary)}</li>`)
      .join("");
    return `
      <tr>
        <td><strong>${escapeHtml(dev.name)}</strong><br><small>${escapeHtml(dev.vendor || "Unknown")} (${dev.trusted ? "Trusted" : "Unverified"})</small></td>
        <td><code>${escapeHtml(dev.ip)}</code><br><small><code>${escapeHtml(dev.mac || "Unknown")}</code></small></td>
        <td><code>${info.ports.length ? info.ports.join(", ") : "None"}</code></td>
        <td>${escapeHtml(info.riskLevel.toUpperCase())}</td>
        <td>${fixes ? `<ul>${fixes}</ul>` : "No urgent action"}</td>
      </tr>
    `;
  }).join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Lanward Report: ${escapeHtml(net.name || "Network")}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #142030; max-width: 980px; margin: 32px auto; padding: 0 20px; line-height: 1.5; }
  h1 { margin: 0 0 4px; font-size: 1.5rem; }
  .meta { color: #4b5b6e; font-size: 0.9rem; margin-bottom: 20px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 22px; }
  .kpi { border: 1px solid #d5dbe2; border-radius: 6px; padding: 12px; background: #f7f8fa; }
  .kpi span { display: block; font-size: 0.78rem; color: #4b5b6e; }
  .kpi strong { font-size: 1.25rem; }
  table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
  th, td { border: 1px solid #d5dbe2; padding: 10px; text-align: left; vertical-align: top; }
  th { background: #f1f3f5; font-size: 0.8rem; }
  ul { margin: 0; padding-left: 16px; }
  footer { margin-top: 24px; font-size: 0.8rem; color: #4b5b6e; }
</style>
</head>
<body>
  <h1>Lanward security and privacy report</h1>
  <div class="meta">Network: <strong>${escapeHtml(net.name || "Local")}</strong> (${escapeHtml(net.subnet || "n/a")}), Wi-Fi: ${escapeHtml(net.encryption || "Unknown")}, DNS: ${escapeHtml(net.dns || "Unknown")}, Generated: ${escapeHtml(timestamp)}</div>
  <div class="kpis">
    <div class="kpi"><span>Privacy and safety score</span><strong>${analysis.score}/100 (${escapeHtml(analysis.tier)})</strong></div>
    <div class="kpi"><span>Devices</span><strong>${state.snapshot.devices.length}</strong></div>
    <div class="kpi"><span>Unverified</span><strong>${analysis.untrustedCount}</strong></div>
    <div class="kpi"><span>High-risk ports</span><strong>${analysis.highRiskPorts}</strong></div>
  </div>
  <table>
    <thead><tr><th>Device</th><th>IP / MAC</th><th>Open ports</th><th>Risk</th><th>Recommended actions</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <footer>Generated 100% locally by Lanward (Syntax Hacks 2026). Zero data left your browser.</footer>
</body>
</html>`;

  const slug = String(net.name || "network").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "network";
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `lanward-report-${slug}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// --- Theme Management ---

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const isDark = theme === "dark";
  el.themeBtn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  el.themeBtn.title = isDark ? "Switch to light mode" : "Switch to dark mode";
  el.themeBtn.innerHTML = isDark
    ? `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`
    : `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/></svg>`;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch {
    saved = null;
  }
  if (saved === "light" || saved === "dark") {
    applyTheme(saved);
  } else {
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(prefersDark ? "dark" : "light");
  }
}

// --- Init ---

async function runLiveNetworkScan({ useCached = false } = {}) {
  const btn = el.liveScanBtn;
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Scanning LAN...";
  }
  state.diffSummary = "Scanning your local network via run_lanward.py (only scan networks you own)...";
  renderDiffBanner();

  try {
    const endpoint = useCached ? "/api/last-scan" : "/api/scan";
    let res = await fetch(endpoint, { method: useCached ? "GET" : "POST", headers: { "Content-Type": "application/json" }, body: useCached ? undefined : JSON.stringify({ noPing: false }) });
    if (useCached && res.status === 404) {
      res = await fetch("/api/scan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ noPing: true }) });
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    parseAndLoadJson(JSON.stringify(data), "Live LAN Scan");
  } catch {
    state.diffSummary = "Live scanning requires running Start-Lanward.bat (or: python run_lanward.py). On a hosted static site, run scanner.py and import lanward-scan.json.";
    renderDiffBanner();
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Scan my network";
    }
  }
}

function bindEvents() {
  el.scenarioSelect.addEventListener("change", (e) => selectScenario(e.target.value));
  el.simulateBtn.addEventListener("click", simulateNewDevice);
  el.sampleDiffBtn.addEventListener("click", loadSampleScan);
  if (el.liveScanBtn) el.liveScanBtn.addEventListener("click", () => runLiveNetworkScan());
  el.saveSnapshotBtn.addEventListener("click", saveCurrentSnapshot);
  el.clearHistoryBtn.addEventListener("click", () => {
    state.history = [];
    persistHistory();
    renderHistory();
  });
  el.clearDiffBtn.addEventListener("click", () => selectScenario(state.scenarioId));

  el.trustToggleBtn.addEventListener("click", () => {
    const dev = state.snapshot.devices.find((d) => d.id === state.selectedId);
    if (!dev) return;
    dev.trusted = !dev.trusted;
    renderAll();
  });

  el.searchInput.addEventListener("input", (e) => {
    state.search = e.target.value;
    const analysis = analyzeNetwork(state.snapshot);
    renderTopology(analysis);
    renderTable(analysis);
  });

  el.riskFilter.addEventListener("change", (e) => {
    state.riskFilter = e.target.value;
    const analysis = analyzeNetwork(state.snapshot);
    renderTopology(analysis);
    renderTable(analysis);
  });

  // Clicking a port in the Methodology table filters the live atlas by that port
  document.querySelectorAll("#scoring tbody tr").forEach((row) => {
    row.title = "Click to filter devices exposing this port";
    row.addEventListener("click", () => {
      const port = row.querySelector("td")?.textContent?.trim();
      if (!port) return;
      state.search = port;
      state.riskFilter = "all";
      el.searchInput.value = port;
      el.riskFilter.value = "all";
      const analysis = analyzeNetwork(state.snapshot);
      renderTopology(analysis);
      renderTable(analysis);
      document.getElementById("atlas")?.scrollIntoView({ behavior: "smooth" });
    });
  });

  el.exportBtn.addEventListener("click", exportReport);

  const copyCmdBtn = document.getElementById("copy-cmd-btn");
  if (copyCmdBtn) {
    copyCmdBtn.addEventListener("click", async () => {
      const text = copyCmdBtn.getAttribute("data-copy") || "";
      try {
        await navigator.clipboard.writeText(text);
        copyCmdBtn.textContent = "Copied";
        setTimeout(() => { copyCmdBtn.textContent = "Copy command"; }, 1800);
      } catch {
        copyCmdBtn.textContent = "Select manually";
        setTimeout(() => { copyCmdBtn.textContent = "Copy command"; }, 1800);
      }
    });
  }

  el.themeBtn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    applyTheme(current === "dark" ? "light" : "dark");
  });

  el.importFile.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => parseAndLoadJson(String(reader.result || ""), file.name);
    reader.readAsText(file);
    e.target.value = "";
  });

  ["dragenter", "dragover"].forEach((evt) => {
    el.mapStage.addEventListener(evt, (e) => {
      e.preventDefault();
      el.mapStage.classList.add("dragover");
    });
  });

  ["dragleave", "drop"].forEach((evt) => {
    el.mapStage.addEventListener(evt, (e) => {
      e.preventDefault();
      el.mapStage.classList.remove("dragover");
    });
  });

  el.mapStage.addEventListener("drop", (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => parseAndLoadJson(String(reader.result || ""), file.name);
    reader.readAsText(file);
  });
}

function populateScenarios() {
  el.scenarioSelect.innerHTML = "";
  for (const scenario of Object.values(DEMO_SCENARIOS)) {
    const opt = document.createElement("option");
    opt.value = scenario.id;
    opt.textContent = scenario.label;
    el.scenarioSelect.appendChild(opt);
  }
}

function init() {
  initTheme();
  loadHistory();
  populateScenarios();
  bindEvents();
  selectScenario("risky-smarthome");

  const params = new URLSearchParams(window.location.search);
  if (params.get("live") === "1") {
    runLiveNetworkScan({ useCached: true });
  }
}

init();

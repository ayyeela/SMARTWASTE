// ============================================================================
// SmartWaste 3D Core Controller + Swiss Industrial Showcase HUD & Popups
// Mempertahankan 100% fitur AI Teachable Machine (2zIpLkkjb, >=85%, 5-frame,
// 3s cooldown, 'bukan sampah' diabaikan), Decision Tree (model.js), SCAN UJI
// 18 ITEM, KOSONGKAN, split-screen Wokwi, #cfgModal, dan MQTT HiveMQ hooks.
// ============================================================================

const DEFAULT_MODEL_URL = "https://teachablemachine.withgoogle.com/models/2zIpLkkjb/";
const H = 30;                  // Tinggi tempat sampah (cm)
const MIN_CONFIDENCE = 0.85;   // Ambang batas akurasi minimal (85%)
const COOLDOWN_MS = 3000;      // Cooldown deteksi kamera (3 detik)
const STABILITY_FRAMES = 5;    // Frame stabil berturut-turut

const BINS = ["organik", "anorganik", "residu"];
const TO_BIN = { organik: "organik", anorganik: "anorganik", residu: "residu" };
const BG_CLASSES = new Set(["bukan sampah", "background", "kosong", "none", "empty"]);
const RATE = { organik: 2.2, anorganik: 1.6, residu: 1.1 };

const BIN_LABELS = { organik: "Organik", anorganik: "Nonorganik", residu: "Residu" };
const BIN_SERVO = { organik: 0, anorganik: 90, residu: 180 };
const BIN_COLORS = { organik: "#10B981", anorganik: "#1B82F6", residu: "#EF4444" };
const state = {};
BINS.forEach((b, i) => {
  state[b] = { fill: [55, 35, 20][i], hist: [], urgensi: "Aman", jam: 99, rate: 0, count: 0, lastItem: "" };
});

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

let currentMode = "sim"; // "sim" | "mqtt"
let wokwiVisible = localStorage.getItem("sw_wokwi_visible") === "true";
let currentModelUrl = (new URLSearchParams(location.search).get("model") || localStorage.getItem("sw_tm_url") || DEFAULT_MODEL_URL).trim();
const logsBuffer = [];
let lastDetectText = "Belum ada sampah teridentifikasi.";
let mqttStatusText = "Mode Simulasi Lokal";
let activeHighlightBin = null;
let activeHighlightTimer = null;

// ============================================================================
// Swiss Industrial Showcase HUD, Floating Popups & Callout Controller
// ============================================================================
const CAM_PRESET_ORDER = ["hero", "physical", "front", "iso", "servo", "top"];
const HUD_VIEW_LABELS = {
  hero: "Hero 3/4",
  "hero 3/4": "Hero 3/4",
  physical: "Fisik 3D",
  "fisik 3d": "Fisik 3D",
  front: "Depan",
  depan: "Depan",
  iso: "Isometrik",
  isometrik: "Isometrik",
  servo: "Servo Macro",
  "servo cam": "Servo Macro",
  "servo macro": "Servo Macro",
  top: "Top-Down",
  "top-down": "Top-Down",
  plan: "Top-Down"
};

const SUBSYSTEM_TOAST = {
  exterior: "SHOWCASE · STUDIO PBR",
  intake: "INSPECT · AI INTAKE SCANNER",
  servo: "INSPECT · SERVO 3-AXIS",
  electronics: "INSPECT · ESP32-WROOM PCB",
  bins: "INSPECT · 3 PULL-OUT BINS",
  sensors: "INSPECT · HC-SR04 SONAR",
  exploded: "INSPECT · EXPLODED ASSEMBLY"
};

function formatHudAccuracy(val) {
  if (typeof val === "number" && Number.isFinite(val)) {
    const pct = val <= 1 ? val * 100 : val;
    return pct.toFixed(2) + "%";
  }
  if (typeof val === "string" && val.trim()) {
    const t = val.trim();
    return t.endsWith("%") ? t : t + "%";
  }
  return "97.88%";
}

function normalizeViewKey(val) {
  const raw = String(val || "").trim().toLowerCase();
  if (raw === "hero" || raw === "hero 3/4") return "hero";
  if (raw === "physical" || raw === "fisik 3d") return "physical";
  if (raw === "front" || raw === "depan") return "front";
  if (raw === "iso" || raw === "isometrik") return "iso";
  if (raw === "servo" || raw === "servo cam" || raw === "servo macro") return "servo";
  if (raw === "top" || raw === "top-down" || raw === "plan") return "top";
  return "hero";
}

function normalizeServoDeg(val) {
  const n = typeof val === "string" ? parseFloat(val) : Number(val);
  if (!Number.isFinite(n)) return 90;
  const r = Math.round(n);
  if (r <= 45) return 0;
  if (r >= 135) return 180;
  return 90;
}

const hudState = {
  viewKey: "hero",
  viewLabel: "Hero 3/4",
  renderMode: "showcase", // "showcase" | "wireframe" | "campus"
  subsystem: "exterior",
  explodeFactor: 0,
  exploded: false,
  xray: false,
  calloutsOn: false,
  drawersOpen: false,
  hatchOpen: false,
  lightsOn: false,
  autoRotate: false,
  servoDeg: 90,
  audioOn: window.SmartWasteAudio ? window.SmartWasteAudio.isEnabled() : true,
  accuracy: typeof TREE !== "undefined" && typeof TREE.accuracy === "number"
    ? formatHudAccuracy(TREE.accuracy)
    : "97.88%",
  toast: "",
  toastUntil: 0,
  cameraOn: false,
  mqttMode: "sim",
  wokwiVisible
};

let toastRevertTimer = null;

function computeDefaultToast() {
  if (hudState.renderMode === "wireframe") {
    return hudState.subsystem !== "exterior"
      ? `WIREFRAME · ${hudState.subsystem.toUpperCase()}`
      : "WIREFRAME · CAD BLUEPRINT";
  }
  if (hudState.renderMode === "campus") {
    return hudState.cameraOn ? "KAMPUS LIVE · KAMERA AI AKTIF" : "KAMPUS UNESA · LIVE IOT";
  }
  if (hudState.xray) return "SHOWCASE · X-RAY BLUEPRINT";
  if (hudState.explodeFactor > 0.05) return `INSPECT · EXPLODED ${Math.round(hudState.explodeFactor * 100)}%`;
  return SUBSYSTEM_TOAST[hudState.subsystem] || "SHOWCASE · STUDIO PBR";
}

function flashToast(text, durationMs = 2600) {
  hudState.toast = String(text || "").trim();
  hudState.toastUntil = hudState.toast ? Date.now() + durationMs : 0;
  clearTimeout(toastRevertTimer);
  if (hudState.toast && durationMs > 0) {
    toastRevertTimer = setTimeout(() => {
      if (Date.now() >= hudState.toastUntil - 30) {
        hudState.toast = "";
        hudState.toastUntil = 0;
        renderShowcaseHud();
      }
    }, durationMs);
  }
  renderShowcaseHud();
}

// ============================================================================
// Popup 1 Renderer: AI Vision Camera Canvas + 4-Class Probability Bars
// ============================================================================
let lastDemoScanCard = null; // { kind, itemName, servoDeg, source, at }

function setProbBar(barId, valId, prob) {
  const pct = Math.max(0, Math.min(100, Math.round((Number(prob) || 0) * 100)));
  const bar = $(barId);
  const val = $(valId);
  if (bar) bar.style.width = `${pct}%`;
  if (val) val.textContent = `${pct}%`;
}

function updateCamProbabilityBars(preds) {
  const scores = { organik: 0, anorganik: 0, residu: 0, bg: 0 };
  if (Array.isArray(preds)) {
    preds.forEach(p => {
      const k = String(p.className || "").toLowerCase().trim();
      const v = Number(p.probability) || 0;
      if (k === "organik") scores.organik = v;
      else if (k === "anorganik") scores.anorganik = v;
      else if (k === "residu") scores.residu = v;
      else if (BG_CLASSES.has(k)) scores.bg = Math.max(scores.bg, v);
    });
  }
  setProbBar("#probBarOrg", "#probValOrg", scores.organik);
  setProbBar("#probBarNon", "#probValNon", scores.anorganik);
  setProbBar("#probBarRes", "#probValRes", scores.residu);
  setProbBar("#probBarBg", "#probValBg", scores.bg);
}

function drawSegmentationGrid(ctx, w, h, strokeColor) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1;
  const cols = 6, rows = 5;
  for (let c = 1; c < cols; c++) {
    const x = Math.round((w / cols) * c) + 0.5;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    const y = Math.round((h / rows) * r) + 0.5;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  // Corner framing reticles
  ctx.strokeStyle = "rgba(239, 68, 68, 0.85)";
  ctx.lineWidth = 2;
  const pad = 14, len = 16;
  [
    [pad, pad, 1, 1], [w - pad, pad, -1, 1],
    [pad, h - pad, 1, -1], [w - pad, h - pad, -1, -1]
  ].forEach(([x, y, sx, sy]) => {
    ctx.beginPath();
    ctx.moveTo(x + sx * len, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + sy * len);
    ctx.stroke();
  });
  ctx.restore();
}

function renderAiCamCanvas(videoCanvas, info) {
  const canvas = $("#aiCamCanvas");
  if (!canvas || typeof canvas.getContext !== "function") return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width || 380;
  const h = canvas.height || 240;

  // Update status text + live badges
  const live = Boolean(tmRunning && videoCanvas);
  const liveBadge = $("#camLiveBadge");
  if (liveBadge) {
    liveBadge.classList.toggle("is-live", live);
    liveBadge.innerHTML = `<i class="cam-live-dot" aria-hidden="true"></i>${live ? "LIVE" : "STANDBY"}`;
  }
  const utilDot = $("#utilCamDot");
  if (utilDot) utilDot.classList.toggle("is-live", tmRunning);

  const toggleBtn = $("#btnCamPopupToggle");
  const toggleLbl = $("#camToggleLabel");
  if (toggleBtn) toggleBtn.setAttribute("aria-pressed", String(tmRunning));
  if (toggleLbl) toggleLbl.textContent = tmRunning ? "Matikan Kamera AI" : "Nyalakan Kamera AI";

  const statusEl = $("#camStatusText");
  if (statusEl && info && info.statusText) {
    statusEl.textContent = info.statusText;
  }

  if (info && Array.isArray(info.preds)) {
    updateCamProbabilityBars(info.preds);
  }

  // Case 1: Active Teachable Machine Webcam Feed + Red 6x5 Segmentation Grid
  if (live && videoCanvas) {
    ctx.drawImage(videoCanvas, 0, 0, w, h);
    drawSegmentationGrid(ctx, w, h, "rgba(239, 68, 68, 0.50)");

    // Animated red laser scanline
    const sweepY = ((Date.now() * 0.08) % (h - 24)) + 12;
    const grad = ctx.createLinearGradient(0, sweepY - 12, 0, sweepY + 12);
    grad.addColorStop(0, "rgba(239,68,68,0)");
    grad.addColorStop(0.5, "rgba(239,68,68,0.55)");
    grad.addColorStop(1, "rgba(239,68,68,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(14, sweepY - 12, w - 28, 24);

    // Top-left live HUD chip
    ctx.fillStyle = "rgba(12, 19, 28, 0.78)";
    ctx.fillRect(16, 16, 148, 22);
    ctx.fillStyle = "#22C55E";
    ctx.beginPath(); ctx.arc(27, 27, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "600 10px 'JetBrains Mono', monospace";
    ctx.fillText("TM · 2zIpLkkjb · LIVE", 36, 30.5);
    return;
  }

  // Case 2: Recent SCAN UJI 18 ITEM Segmentation Recognition Card
  if (lastDemoScanCard && Date.now() - lastDemoScanCard.at < 12000) {
    const d = lastDemoScanCard;
    const accent = BIN_COLORS[d.kind] || "#1B82F6";
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#0B131E");
    bg.addColorStop(1, "#132131");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    drawSegmentationGrid(ctx, w, h, "rgba(239, 68, 68, 0.34)");

    // Centered detection bounding box
    const bx = 36, by = 38, bw = w - 72, bh = h - 76;
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);

    // Top badge row inside detection box
    ctx.fillStyle = accent;
    ctx.fillRect(bx, by - 18, 128, 18);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 9.5px 'JetBrains Mono', monospace";
    ctx.fillText(`SEGMENTED · ${BIN_LABELS[d.kind].toUpperCase()}`, bx + 7, by - 6);

    ctx.fillStyle = "rgba(248, 250, 252, 0.9)";
    ctx.font = "600 10px 'JetBrains Mono', monospace";
    ctx.fillText(`SERVO ${d.servoDeg}°`, bx + bw - 68, by - 6);

    // Scanned item name & details
    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 9.5px 'JetBrains Mono', monospace";
    ctx.fillText("WASTE ITEM RECOGNITION · LOCKED 96%", bx + 16, by + 32);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 20px 'Inter', sans-serif";
    const name = d.itemName || BIN_LABELS[d.kind];
    ctx.fillText(name.length > 26 ? name.slice(0, 25) + "…" : name, bx + 16, by + 64);

    // Category pill + Servo route + Origin tag
    ctx.fillStyle = accent;
    ctx.fillRect(bx + 16, by + 84, 92, 22);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 10px 'JetBrains Mono', monospace";
    ctx.fillText(BIN_LABELS[d.kind].toUpperCase(), bx + 26, by + 98.5);

    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(bx + 116, by + 84, 88, 22);
    ctx.fillStyle = "#E2E8F0";
    ctx.fillText(`GATE ${d.servoDeg}°`, bx + 130, by + 98.5);

    ctx.fillStyle = "#CBD5E1";
    ctx.font = "500 9.5px 'JetBrains Mono', monospace";
    ctx.fillText(`SUMBER: ${String(d.source || "SCAN UJI · 18 ITEM").toUpperCase()}`, bx + 16, by + 130);
    return;
  }

  // Case 3: Clean Standby Reticle + Grid Preview
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#0C131C");
  bg.addColorStop(1, "#131D2A");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  drawSegmentationGrid(ctx, w, h, "rgba(239, 68, 68, 0.24)");

  // Center CAD reticle
  const cx = w / 2, cy = h / 2 - 12;
  ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 14, cy);
  ctx.moveTo(cx + 14, cy); ctx.lineTo(cx + 34, cy);
  ctx.moveTo(cx, cy - 34); ctx.lineTo(cx, cy - 14);
  ctx.moveTo(cx, cy + 14); ctx.lineTo(cx, cy + 34);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#E2E8F0";
  ctx.font = "600 11px 'JetBrains Mono', monospace";
  ctx.fillText("AI VISION STANDBY · 6×5 LASER GRID", cx, cy + 50);
  ctx.fillStyle = "#94A3B8";
  ctx.font = "400 11px 'Inter', sans-serif";
  ctx.fillText("Klik Nyalakan Kamera AI atau Scan Uji 18 Item", cx, cy + 70);
  ctx.textAlign = "left";
}

// ============================================================================
// Popup 2 Renderer: EcoSort Telemetry (4-KPI, 4-Step Pipeline, Sensor Grids & Log)
// ============================================================================
function renderTelemetryPopup() {
  const modePill = $("#telModeToggle");
  const modeLbl = $("#telModeLabel");
  if (modePill) modePill.classList.toggle("is-mqtt", currentMode === "mqtt");
  if (modeLbl) modeLbl.textContent = currentMode === "mqtt" ? "WOKWI MQTT" : "SIMULASI";

  const accSub = $("#telAccSub");
  const kpiAcc = $("#kpiAccDt");
  if (accSub) accSub.textContent = hudState.accuracy;
  if (kpiAcc) kpiAcc.textContent = hudState.accuracy;

  // 4-KPI summary values
  let totalSorted = 0;
  let overallUrg = "Aman";
  BINS.forEach(b => {
    const s = state[b];
    if (!s) return;
    totalSorted += s.count || 0;
    if (s.urgensi === "Angkut") overallUrg = "Angkut";
    else if (s.urgensi === "Waspada" && overallUrg !== "Angkut") overallUrg = "Waspada";
  });

  const kpiTot = $("#kpiTotalItem");
  if (kpiTot) kpiTot.textContent = String(totalSorted).padStart(2, "0");

  const kpiServo = $("#kpiServoGate");
  if (kpiServo) kpiServo.textContent = `${hudState.servoDeg}°`;

  const kpiAi = $("#kpiStatusAi");
  if (kpiAi) {
    kpiAi.textContent = overallUrg.toUpperCase();
    kpiAi.classList.toggle("is-aman", overallUrg === "Aman");
    kpiAi.classList.toggle("is-waspada", overallUrg === "Waspada");
    kpiAi.classList.toggle("is-angkut", overallUrg === "Angkut");
  }

  // 4-Step Horizontal Pipeline highlights
  const scanning = Boolean(activeHighlightBin);
  const p1 = $("#pipeStep1"), p2 = $("#pipeStep2"), p3 = $("#pipeStep3"), p4 = $("#pipeStep4");
  if (p1) p1.classList.toggle("is-active", scanning || tmRunning);
  if (p2) p2.classList.toggle("is-active", scanning);
  if (p3) p3.classList.toggle("is-active", scanning);
  if (p4) p4.classList.toggle("is-active", scanning || overallUrg === "Angkut");

  // 3 Structured Bin Telemetry Cards + Real HC-SR04 / Rate / ETA Sensor Mini-Grid
  const cards = [
    { key: "organik", card: "#telCardOrg", pct: "#telPctOrg", urg: "#telUrgOrg", bar: "#telBarOrg", dist: "#telDistOrg", rate: "#telRateOrg", eta: "#telEtaOrg", last: "#telLastOrg" },
    { key: "anorganik", card: "#telCardNon", pct: "#telPctNon", urg: "#telUrgNon", bar: "#telBarNon", dist: "#telDistNon", rate: "#telRateNon", eta: "#telEtaNon", last: "#telLastNon" },
    { key: "residu", card: "#telCardRes", pct: "#telPctRes", urg: "#telUrgRes", bar: "#telBarRes", dist: "#telDistRes", rate: "#telRateRes", eta: "#telEtaRes", last: "#telLastRes" }
  ];
  cards.forEach(c => {
    const s = state[c.key];
    if (!s) return;
    const pct = Math.min(100, Math.max(0, Math.round(s.fill)));
    const distCm = Math.max(0, (H * (100 - s.fill)) / 100);
    const rateVal = Math.max(0, Number(s.rate) || 0);
    const etaStr = s.jam >= 99 ? "Stabil" : `±${s.jam.toFixed(1)} j`;

    const cardEl = $(c.card);
    if (cardEl) cardEl.classList.toggle("is-highlighted", activeHighlightBin === c.key);
    const pctEl = $(c.pct);
    if (pctEl) pctEl.textContent = `${pct}%`;
    const urgEl = $(c.urg);
    if (urgEl) {
      urgEl.textContent = s.urgensi;
      urgEl.className = `tel-urg-badge ${s.urgensi}`;
    }
    const barEl = $(c.bar);
    if (barEl) barEl.style.width = `${pct}%`;
    const distEl = $(c.dist);
    if (distEl) distEl.textContent = `${distCm.toFixed(1)} cm`;
    const rateEl = $(c.rate);
    if (rateEl) rateEl.textContent = `${rateVal.toFixed(1)} %/j`;
    const etaEl = $(c.eta);
    if (etaEl) etaEl.textContent = etaStr;
    const lastEl = $(c.last);
    if (lastEl) lastEl.textContent = s.lastItem ? `Terakhir: ${s.lastItem}` : "Terakhir: —";
  });

  const mqttSt = $("#telMqttStatus");
  const mqttBs = $("#telMqttBase");
  if (mqttSt) mqttSt.textContent = mqttStatusText;
  if (mqttBs) mqttBs.textContent = typeof BASE !== "undefined" ? BASE : "smartwaste/kel-11-LiterasiDigital-123";

  const logList = $("#telLogList");
  if (logList) {
    const latest = logsBuffer.slice(0, 10);
    if (!latest.length) {
      logList.innerHTML = `<div class="tel-log-item"><span class="tel-log-time">--:--</span><span class="tel-log-msg">Menunggu aktivitas scan atau sensor…</span></div>`;
    } else {
      logList.innerHTML = latest.map(entry => {
        const safeTime = String(entry.time || "").replace(/</g, "&lt;");
        const safeText = String(entry.text || "").replace(/</g, "&lt;");
        return `<div class="tel-log-item"><span class="tel-log-time">[${safeTime}]</span><span class="tel-log-msg">${safeText}</span></div>`;
      }).join("");
    }
  }
}

function updateBinMetersDOM() {
  const map = [
    { key: "organik", fill: "#meterFillOrg", dot: "#meterDotOrg", btn: "#meterOrg", sys: "#sysEmptyOrg", code: "ORG" },
    { key: "anorganik", fill: "#meterFillNon", dot: "#meterDotNon", btn: "#meterNon", sys: "#sysEmptyNon", code: "NON" },
    { key: "residu", fill: "#meterFillRes", dot: "#meterDotRes", btn: "#meterRes", sys: "#sysEmptyRes", code: "RES" }
  ];
  let totalSorted = 0;
  map.forEach(m => {
    const s = state[m.key];
    if (!s) return;
    totalSorted += s.count || 0;
    const pct = Math.min(100, Math.max(0, Math.round(s.fill)));
    const isWaspada = s.urgensi === "Waspada";
    const isAngkut = s.urgensi === "Angkut";

    const fillEl = $(m.fill);
    if (fillEl) {
      fillEl.style.height = `${Math.max(8, pct)}%`;
      fillEl.classList.toggle("is-waspada", isWaspada);
      fillEl.classList.toggle("is-angkut", isAngkut);
    }
    const dotEl = $(m.dot);
    if (dotEl) {
      dotEl.classList.toggle("is-waspada", isWaspada);
      dotEl.classList.toggle("is-angkut", isAngkut);
    }
    const btnEl = $(m.btn);
    if (btnEl) {
      btnEl.title = `${BIN_LABELS[m.key]} ${pct}% (${s.urgensi}) — klik untuk kosongkan`;
    }
    const sysBtn = $(m.sys);
    if (sysBtn) {
      sysBtn.textContent = `${m.code} ${pct}%`;
    }
  });

  const countEl = $("#liveTotalCount");
  if (countEl) {
    countEl.textContent = String(totalSorted).padStart(2, "0");
  }

  renderTelemetryPopup();
}

function renderShowcaseHud() {
  const pane = $("#pane3d");
  if (!pane) return;

  pane.dataset.renderMode = hudState.renderMode;

  // Adaptive Hero & Right Spec visibility (visible ONLY in Fullscreen Showcase + Exterior assembled)
  const showHero =
    !hudState.wokwiVisible &&
    hudState.renderMode === "showcase" &&
    hudState.subsystem === "exterior" &&
    hudState.explodeFactor <= 0.05 &&
    !hudState.xray;
  pane.classList.toggle("hero-hidden", !showHero);

  // Track open floating popups so Hero/Spec gracefully give way
  const camPop = $("#camPopup");
  const telPop = $("#telPopup");
  pane.classList.toggle("cam-popup-open", Boolean(camPop && !camPop.hidden));
  pane.classList.toggle("tel-popup-open", Boolean(telPop && !telPop.hidden));

  // Top mode switcher
  $$(".sw-mode-btn").forEach(btn => {
    const active = btn.dataset.renderMode === hudState.renderMode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  // Top utility pills
  const audioBtn = $("#btnAudio");
  if (audioBtn) audioBtn.setAttribute("aria-pressed", String(hudState.audioOn));

  const telBtn = $("#btnTelPopup");
  const accLbl = $("#statusAccLabel");
  const specAcc = $("#specAccuracy");
  if (telBtn) telBtn.classList.toggle("is-mqtt", hudState.mqttMode === "mqtt");
  if (accLbl) accLbl.textContent = hudState.accuracy;
  if (specAcc) specAcc.textContent = hudState.accuracy;

  const utilDot = $("#utilCamDot");
  if (utilDot) utilDot.classList.toggle("is-live", hudState.cameraOn);

  const wokwiBtn = $("#btnWokwiToggle");
  if (wokwiBtn) {
    wokwiBtn.classList.toggle("is-active", hudState.wokwiVisible);
    wokwiBtn.setAttribute("aria-pressed", String(hudState.wokwiVisible));
  }

  // Toast vs Kampus Live shortcut bar
  const toastEl = $("#stateToast");
  const scBar = $("#shortcutBar");
  const activeCustomToast = hudState.toast && Date.now() < hudState.toastUntil;
  const isCampus = hudState.renderMode === "campus";
  if (scBar) scBar.hidden = !isCampus || activeCustomToast;
  if (toastEl) {
    toastEl.hidden = isCampus && !activeCustomToast;
    toastEl.textContent = activeCustomToast ? hudState.toast : computeDefaultToast();
  }

  // Bottom dock context switch
  const dockShow = $("#dockShowcase");
  const dockLive = $("#dockLive");
  if (dockShow) dockShow.hidden = isCampus;
  if (dockLive) dockLive.hidden = !isCampus;

  // Orbit hint fades in Kampus Live
  const orbitHint = $("#orbitHint");
  if (orbitHint && isCampus) orbitHint.classList.add("is-hidden");

  // Subsystem pills
  $$(".dock-sub-btn").forEach(btn => {
    const sub = btn.dataset.subsystem;
    const active = sub === hudState.subsystem || (sub === "exploded" && hudState.explodeFactor > 0.92 && hudState.subsystem === "exploded");
    btn.classList.toggle("is-active", active);
  });

  // Engineering Systems popover controls
  const pct = Math.round(Math.max(0, Math.min(1, hudState.explodeFactor)) * 100);
  const slider = $("#explodeSlider");
  const pctLbl = $("#explodePctLabel");
  if (slider) {
    slider.value = String(pct);
    slider.style.setProperty("--pct", `${pct}%`);
  }
  if (pctLbl) pctLbl.textContent = `${pct}%`;

  const setPressed = (id, on) => {
    const el = $(id);
    if (el) el.setAttribute("aria-pressed", String(Boolean(on)));
  };
  setPressed("#tglDrawers", hudState.drawersOpen);
  setPressed("#tglHatch", hudState.hatchOpen);
  setPressed("#tglXray", hudState.xray);
  setPressed("#tglRotate", hudState.autoRotate);
  setPressed("#tglCallouts", hudState.calloutsOn);

  // Live telemetry dock readouts & flags
  const servoEl = $("#liveServoDeg");
  if (servoEl) servoEl.textContent = `${hudState.servoDeg}°`;
  const srcFlag = $("#liveSourceFlag");
  if (srcFlag) srcFlag.textContent = hudState.mqttMode === "mqtt" ? "MQTT LIVE" : "SIMULASI";
  const lfCam = $("#lfCam");
  if (lfCam) lfCam.classList.toggle("is-on", hudState.cameraOn);
  const lfMqtt = $("#lfMqtt");
  if (lfMqtt) lfMqtt.classList.toggle("is-on", hudState.mqttMode === "mqtt");

  setPressed("#btnLiveCam", hudState.cameraOn || Boolean(camPop && !camPop.hidden));
  setPressed("#btnLiveSource", hudState.mqttMode === "mqtt");
  const liveSrcLbl = $("#liveSourceBtnLabel");
  if (liveSrcLbl) liveSrcLbl.textContent = hudState.mqttMode === "mqtt" ? "MQTT" : "Simulasi";

  // Camera preset pill & upward menu
  const camLbl = $("#camPresetLabel");
  if (camLbl) camLbl.textContent = hudState.viewLabel;
  $$(".cam-opt").forEach(opt => {
    opt.classList.toggle("is-active", opt.dataset.cam === hudState.viewKey);
  });

  if (!hudState.calloutsOn) {
    renderCalloutsList([]);
  }

  updateBinMetersDOM();
}

// 3D-to-2D Projected Callout Pin Renderer (pooled DOM for 60 FPS)
const calloutPool = new Map();
function renderCalloutsList(list) {
  const svg = $("#calloutSvg");
  const pinsWrap = $("#calloutPins");
  const pane = $("#pane3d");
  if (!svg || !pinsWrap || !pane) return;

  const items = hudState.calloutsOn && Array.isArray(list) ? list : [];
  const activeIds = new Set();
  const pw = pane.clientWidth || 880;
  const ph = pane.clientHeight || 720;
  const cx = pw * 0.5;
  let svgParts = "";

  items.forEach(item => {
    if (!item || item.visible === false || !Number.isFinite(item.x) || !Number.isFinite(item.y)) return;
    if (item.x < 12 || item.x > pw - 12 || item.y < 52 || item.y > ph - 64) return;
    const id = String(item.id || item.code || item.title);
    activeIds.add(id);

    const onRight = item.x >= cx;
    const dx = onRight ? 26 : -26;
    const dy = item.y > ph * 0.62 ? -18 : -14;
    const lx = Math.max(76, Math.min(pw - 130, item.x + dx));
    const ly = Math.max(66, Math.min(ph - 84, item.y + dy));
    const color = item.color || "#1B82F6";

    svgParts +=
      `<circle cx="${item.x.toFixed(1)}" cy="${item.y.toFixed(1)}" r="3.5" fill="${color}" stroke="#ffffff" stroke-width="1.5"/>` +
      `<polyline points="${item.x.toFixed(1)},${item.y.toFixed(1)} ${lx.toFixed(1)},${ly.toFixed(1)}" fill="none" stroke="rgba(17,24,39,0.45)" stroke-width="1.1"/>`;

    let pin = calloutPool.get(id);
    if (!pin) {
      pin = document.createElement("button");
      pin.type = "button";
      pin.className = "callout-pin";
      const codeSpan = document.createElement("span");
      codeSpan.className = "callout-code";
      const titleSpan = document.createElement("span");
      titleSpan.className = "callout-title";
      pin.append(codeSpan, titleSpan);
      pin.addEventListener("click", () => {
        const sub = pin.dataset.subsystem;
        if (window.SmartWasteAudio && window.SmartWasteAudio.playUiSwitch) window.SmartWasteAudio.playUiSwitch(true);
        if (sub && window.SmartWaste3D && typeof window.SmartWaste3D.setSubsystem === "function") {
          window.SmartWaste3D.setSubsystem(sub);
        }
      });
      pinsWrap.appendChild(pin);
      calloutPool.set(id, pin);
    }

    pin.dataset.subsystem = item.subsystem || "exterior";
    pin.title = item.detail ? `${item.title} — ${item.detail}` : (item.title || id);
    const codeSpan = pin.firstChild;
    const titleSpan = pin.lastChild;
    const codeText = item.code || id.slice(0, 3).toUpperCase();
    if (codeSpan.textContent !== codeText) codeSpan.textContent = codeText;
    if (titleSpan.textContent !== (item.title || id)) titleSpan.textContent = item.title || id;
    codeSpan.style.backgroundColor = color;

    const pinW = pin.offsetWidth || 110;
    const px = onRight ? Math.min(pw - pinW - 10, lx) : Math.max(10, lx - pinW);
    const py = Math.max(58, ly - 13);
    pin.style.display = "inline-flex";
    pin.style.transform = `translate3d(${Math.round(px)}px, ${Math.round(py)}px, 0)`;
  });

  calloutPool.forEach((pin, id) => {
    if (!activeIds.has(id)) pin.style.display = "none";
  });
  svg.innerHTML = svgParts;
}

window.SmartWasteHUD = {
  update(info) {
    if (info && typeof info === "object") {
      if (info.view !== undefined) {
        hudState.viewKey = normalizeViewKey(info.view);
        hudState.viewLabel = HUD_VIEW_LABELS[String(info.view).trim().toLowerCase()] || HUD_VIEW_LABELS[hudState.viewKey] || String(info.view);
      }
      if (info.renderMode !== undefined) {
        const rm = String(info.renderMode).toLowerCase();
        if (rm === "showcase" || rm === "wireframe" || rm === "campus") hudState.renderMode = rm;
      }
      if (info.subsystem !== undefined && info.subsystem) {
        hudState.subsystem = String(info.subsystem).toLowerCase();
      }
      if (info.explodeFactor !== undefined && Number.isFinite(Number(info.explodeFactor))) {
        hudState.explodeFactor = Math.max(0, Math.min(1, Number(info.explodeFactor)));
        if (info.exploded === undefined) hudState.exploded = hudState.explodeFactor > 0.05;
      }
      if (info.exploded !== undefined) {
        hudState.exploded = Boolean(info.exploded);
        if (info.explodeFactor === undefined) {
          hudState.explodeFactor = hudState.exploded ? 1 : 0;
        }
      }
      if (info.xray !== undefined) hudState.xray = Boolean(info.xray);
      if (info.calloutsOn !== undefined) hudState.calloutsOn = Boolean(info.calloutsOn);
      if (info.drawersOpen !== undefined) hudState.drawersOpen = Boolean(info.drawersOpen);
      if (info.hatchOpen !== undefined) hudState.hatchOpen = Boolean(info.hatchOpen);
      if (info.lightsOn !== undefined) hudState.lightsOn = Boolean(info.lightsOn);
      if (info.autoRotate !== undefined) hudState.autoRotate = Boolean(info.autoRotate);
      if (info.servoDeg !== undefined) hudState.servoDeg = normalizeServoDeg(info.servoDeg);
      if (info.audioOn !== undefined) hudState.audioOn = Boolean(info.audioOn);
      if (info.accuracy !== undefined) hudState.accuracy = formatHudAccuracy(info.accuracy);
      if (info.cameraOn !== undefined) hudState.cameraOn = Boolean(info.cameraOn);
      if (info.mqttMode !== undefined) hudState.mqttMode = info.mqttMode === "mqtt" ? "mqtt" : "sim";
      if (info.wokwiVisible !== undefined) hudState.wokwiVisible = Boolean(info.wokwiVisible);
      if (info.toast !== undefined && info.toast) {
        flashToast(info.toast, 2400);
        return;
      }
    }
    renderShowcaseHud();
  },
  renderCallouts(list) {
    renderCalloutsList(list);
  }
};

function syncInitialHud() {
  const base = {
    accuracy: typeof TREE !== "undefined" && typeof TREE.accuracy === "number" ? TREE.accuracy : "97.88%",
    audioOn: window.SmartWasteAudio ? window.SmartWasteAudio.isEnabled() : true,
    cameraOn: tmRunning,
    mqttMode: currentMode,
    wokwiVisible
  };
  if (
    window.SmartWaste3D &&
    window.SmartWaste3D.isReady &&
    window.SmartWaste3D.isReady() &&
    typeof window.SmartWaste3D.getInspectionState === "function"
  ) {
    try {
      const insp = window.SmartWaste3D.getInspectionState();
      if (insp && typeof insp === "object") {
        if (insp.view !== undefined) base.view = insp.view;
        else if (insp.preset !== undefined) base.view = insp.preset;
        if (insp.renderMode !== undefined) base.renderMode = insp.renderMode;
        if (insp.subsystem !== undefined) base.subsystem = insp.subsystem;
        if (insp.explodeFactor !== undefined) base.explodeFactor = insp.explodeFactor;
        if (insp.exploded !== undefined) base.exploded = insp.exploded;
        if (insp.xray !== undefined) base.xray = insp.xray;
        if (insp.calloutsOn !== undefined) base.calloutsOn = insp.calloutsOn;
        if (insp.drawersOpen !== undefined) base.drawersOpen = insp.drawersOpen;
        if (insp.hatchOpen !== undefined) base.hatchOpen = insp.hatchOpen;
        if (insp.lightsOn !== undefined) base.lightsOn = insp.lightsOn;
        if (insp.autoRotate !== undefined) base.autoRotate = insp.autoRotate;
        if (insp.servoDeg !== undefined) base.servoDeg = insp.servoDeg;
        if (insp.audioOn !== undefined) base.audioOn = insp.audioOn;
      }
    } catch (e) {}
  }
  window.SmartWasteHUD.update(base);
  renderAiCamCanvas(null, { statusText: "Standby · Klik Nyalakan Kamera AI atau Scan Uji 18 Item." });
}

// --- Loader library (utamakan lokal lib/, fallback ke CDN) ---
const _loadedScripts = new Set();
function loadScript(src) {
  if (_loadedScripts.has(src)) return Promise.resolve();
  return new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = () => { _loadedScripts.add(src); ok(); };
    s.onerror = () => no(new Error("tidak bisa memuat " + src));
    document.head.append(s);
  });
}
async function loadLib(lokal, cdn) {
  try { await loadScript(lokal); } catch (e) { await loadScript(cdn); }
}

// --- Model Decision Tree (dari model.js) ---
function predict(x) {
  if (typeof TREE === "undefined") return x.kapasitas_pct >= 80 ? "Angkut" : x.kapasitas_pct >= 60 ? "Waspada" : "Aman";
  let n = 0;
  while (TREE.left[n] !== -1) {
    n = x[TREE.features[TREE.feature[n]]] <= TREE.threshold[n] ? TREE.left[n] : TREE.right[n];
  }
  return TREE.labels[TREE.value[n]];
}

// --- Riwayat Aktivitas (ditampilkan di Floating Telemetry Popup) ---
function log(msg) {
  const plain = String(msg).replace(/<[^>]+>/g, "");
  logsBuffer.unshift({ time: new Date().toLocaleTimeString("id-ID"), text: plain });
  if (logsBuffer.length > 25) logsBuffer.pop();
  sync3DUi();
}

function sync3DUi(extra) {
  if (extra && typeof extra.mqttStatus === "string") {
    mqttStatusText = extra.mqttStatus;
  }
  if (window.SmartWasteHUD) {
    window.SmartWasteHUD.update({
      cameraOn: tmRunning,
      mqttMode: currentMode,
      wokwiVisible
    });
  }
  if (!window.SmartWaste3D || !window.SmartWaste3D.isReady()) return;
  window.SmartWaste3D.syncUiState(Object.assign({
    mode: currentMode,
    cameraOn: tmRunning,
    wokwiVisible,
    mqttBase: typeof BASE !== "undefined" ? BASE : "",
    accuracy: typeof TREE !== "undefined" ? (TREE.accuracy * 100).toFixed(1) + "%" : "-",
    lastText: lastDetectText,
    logs: logsBuffer
  }, extra || {}));
}

function pushHist(b) {
  const h = state[b].hist;
  h.push(state[b].fill);
  if (h.length > 7) h.shift();
}

function update(b) {
  const s = state[b], h = s.hist;
  s.rate = h.length > 6 ? Math.max(0, s.fill - h[0]) : 0;
  s.jam = s.rate > 0.05 ? Math.min(99, (100 - s.fill) / s.rate) : 99;
  const prev = s.urgensi;
  s.urgensi = predict({ kapasitas_pct: s.fill, laju_pct_jam: s.rate, est_jam_penuh: s.jam });
  if (prev !== s.urgensi && s.urgensi === "Angkut") {
    log(`Tong ${b} perlu diangkut (${s.fill.toFixed(0)}%).`);
    if (window.SmartWasteAudio) window.SmartWasteAudio.playUrgencyAlert();
    flashToast(`URGENT ANGKUT · ${(BIN_LABELS[b] || b).toUpperCase()} ${s.fill.toFixed(0)}%`, 3200);
  }
}

function refresh() {
  BINS.forEach(update);
  updateBinMetersDOM();
  if (window.SmartWaste3D && window.SmartWaste3D.isReady()) {
    window.SmartWaste3D.syncAll(state);
  }
  if (typeof window.__onRefreshMqtt === "function") {
    window.__onRefreshMqtt();
  }
}

// --- Sampah Teridentifikasi (dari Kamera AI atau Simulasi Scan AI 18 Item) ---
function register(kind, source, presetVariant) {
  const b = TO_BIN[String(kind || "").toLowerCase().trim()];
  if (!b) return;

  state[b].count = (state[b].count || 0) + 1;
  let picked = presetVariant || null;
  if (window.SmartWaste3D && window.SmartWaste3D.isReady()) {
    picked = window.SmartWaste3D.triggerDrop(b, picked && picked.id) || picked;
  }
  const label = BIN_LABELS[b] || b;
  const itemText = picked && picked.name ? `${label} (${picked.name})` : label;
  if (picked && picked.name) state[b].lastItem = picked.name;

  if (currentMode === "mqtt" && typeof window.__onWasteMqtt === "function") {
    const sent = window.__onWasteMqtt(b);
    if (sent) {
      lastDetectText = `Terdeteksi: ${itemText} → servo Wokwi + 1 lubang 3D.`;
      log(`${source}: ${itemText} → servo Wokwi`);
    } else {
      state[b].fill = Math.min(100, state[b].fill + 4);
      lastDetectText = `Terdeteksi: ${itemText} (simulasi 3D lokal).`;
      log(`${source}: ${itemText} → 3D lokal`);
    }
  } else {
    state[b].fill = Math.min(100, state[b].fill + 4);
    lastDetectText = `Terdeteksi: ${itemText} → masuk 1 lubang → kompartemen ${label}.`;
    log(`${source}: ${itemText}`);
  }

  const deg = BIN_SERVO[b] !== undefined ? BIN_SERVO[b] : 90;
  hudState.servoDeg = deg;

  // Highlight active telemetry card & draw segmentation recognition card if webcam off
  activeHighlightBin = b;
  clearTimeout(activeHighlightTimer);
  activeHighlightTimer = setTimeout(() => {
    activeHighlightBin = null;
    renderTelemetryPopup();
  }, 3400);

  if (!tmRunning) {
    lastDemoScanCard = {
      kind: b,
      itemName: (picked && picked.name) || label,
      servoDeg: deg,
      source: source || "Scan Uji · 18 Item",
      at: Date.now()
    };
    const fakePreds = [
      { className: "organik", probability: b === "organik" ? 0.96 : 0.02 },
      { className: "anorganik", probability: b === "anorganik" ? 0.96 : 0.01 },
      { className: "residu", probability: b === "residu" ? 0.96 : 0.01 },
      { className: "bukan sampah", probability: 0.01 }
    ];
    renderAiCamCanvas(null, {
      preds: fakePreds,
      statusText: `Scan Uji: ${itemText} → Servo ${deg}° (${label})`
    });
  }

  flashToast(`SCAN AI · ${label.toUpperCase()} (${deg}°)`, 2600);
  sync3DUi();
  refresh();
}

function emptyBin(b) {
  if (!state[b]) return;
  state[b].fill = 3;
  state[b].hist = [];
  state[b].count = 0;
  state[b].lastItem = "";
  const label = BIN_LABELS[b] || b;
  lastDetectText = `Kompartemen ${label} dikosongkan petugas (3%).`;
  log(`Kompartemen ${label} dikosongkan.`);
  flashToast(`KOSONGKAN · ${label.toUpperCase()} (3%)`, 2200);
  sync3DUi();
  refresh();
}

// --- Sumber Data Simulasi / MQTT ---
let simTimer = null;
function setMode(nextMode) {
  currentMode = nextMode === "mqtt" ? "mqtt" : "sim";
  clearInterval(simTimer);

  if (currentMode === "mqtt") {
    BINS.forEach(b => { state[b].hist = []; });
    if (typeof window.__connectMqtt === "function") window.__connectMqtt();
    log("Beralih ke mode ESP32 / Wokwi (MQTT).");
    flashToast("SUMBER · ESP32 WOKWI MQTT", 2400);
  } else {
    if (typeof window.__disconnectMqtt === "function") window.__disconnectMqtt();
    mqttStatusText = "Mode Simulasi Lokal";
    simTimer = setInterval(() => {
      BINS.forEach(b => {
        state[b].fill = Math.min(100, state[b].fill + Math.max(0, RATE[b] + (Math.random() - 0.5) * 1.6) / 6);
        pushHist(b);
      });
      refresh();
    }, 1800);
    sync3DUi({ mqttStatus: "Mode Simulasi Lokal" });
    log("Beralih ke mode Simulasi Lokal.");
  }
  sync3DUi();
  refresh();
}

function focusPhysicalEcoSortDevice() {
  hudState.subsystem = "exterior";
  hudState.explodeFactor = 0;
  hudState.exploded = false;
  hudState.xray = false;
  if (hudState.renderMode === "wireframe") hudState.renderMode = "showcase";
  hudState.viewKey = "physical";
  hudState.viewLabel = "Fisik 3D";

  if (window.SmartWaste3D && window.SmartWaste3D.isReady && window.SmartWaste3D.isReady()) {
    if (typeof window.SmartWaste3D.focusPhysicalDevice === "function") {
      window.SmartWaste3D.focusPhysicalDevice();
    } else {
      if (typeof window.SmartWaste3D.setRenderMode === "function") window.SmartWaste3D.setRenderMode("showcase");
      if (typeof window.SmartWaste3D.setSubsystem === "function") window.SmartWaste3D.setSubsystem("exterior");
      if (typeof window.SmartWaste3D.setExplodeFactor === "function") window.SmartWaste3D.setExplodeFactor(0);
      if (typeof window.SmartWaste3D.setCameraPreset === "function") window.SmartWaste3D.setCameraPreset("physical");
    }
  }
  flashToast("WOKWI LIVE · FISIK PERANGKAT ECOSORT", 2800);
}

function applyWokwiVisibility(fromToggle) {
  const vp = $("#appViewport");
  if (vp) vp.classList.toggle("wokwi-hidden", !wokwiVisible);
  sync3DUi();

  if (fromToggle) {
    if (wokwiVisible) {
      focusPhysicalEcoSortDevice();
    } else {
      hudState.viewKey = "hero";
      hudState.viewLabel = "Hero 3/4";
      if (window.SmartWaste3D && window.SmartWaste3D.isReady && window.SmartWaste3D.isReady() && typeof window.SmartWaste3D.setCameraPreset === "function") {
        window.SmartWaste3D.setCameraPreset("hero");
      }
      renderShowcaseHud();
    }
  }
}

// ============================================================================
// Teachable Machine Webcam (Popup #camPopup + Built-in 3D Camera Lens Status)
// ============================================================================
let tmModel = null;
let tmModelUrlLoaded = null;
let tmCam = null;
let tmRunning = false;
let tmLoopId = null;
let cooldownUntil = 0;

function stopCamera() {
  tmRunning = false;
  if (tmLoopId) { cancelAnimationFrame(tmLoopId); tmLoopId = null; }
  if (tmCam) {
    try { tmCam.stop(); } catch (e) {}
    if (tmCam.webcam && tmCam.webcam.srcObject) {
      tmCam.webcam.srcObject.getTracks().forEach(t => t.stop());
      tmCam.webcam.srcObject = null;
    }
    tmCam = null;
  }
  const offInfo = {
    active: false,
    preds: [],
    statusText: "Kamera dimatikan. Klik Nyalakan Kamera AI atau Scan Uji 18 Item."
  };
  renderAiCamCanvas(null, offInfo);
  if (window.SmartWaste3D && window.SmartWaste3D.isReady()) {
    window.SmartWaste3D.updateCameraFeed(null, offInfo);
  }
  sync3DUi();
}

async function toggleCamera() {
  if (tmRunning) {
    stopCamera();
    log("Kamera AI dimatikan.");
    flashToast("KAMERA AI · DIMATIKAN", 2000);
    return;
  }

  let url = (currentModelUrl || DEFAULT_MODEL_URL).trim();
  if (!url.endsWith("/")) url += "/";

  try {
    tmRunning = true;
    lastDemoScanCard = null;
    sync3DUi();
    const loadingInfo = {
      active: false,
      statusText: "Memuat model Teachable Machine & izin kamera…"
    };
    renderAiCamCanvas(null, loadingInfo);
    flashToast("KAMERA AI · MEMUAT MODEL…", 2600);
    if (window.SmartWaste3D && window.SmartWaste3D.isReady()) {
      window.SmartWaste3D.updateCameraFeed(null, loadingInfo);
    }

    if (!tmModel || tmModelUrlLoaded !== url) {
      await loadLib("lib/tf.min.js", "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.3.1/dist/tf.min.js");
      await loadLib("lib/teachablemachine-image.min.js", "https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8.5/dist/teachablemachine-image.min.js");
      tmModel = await tmImage.load(url + "model.json", url + "metadata.json");
      tmModelUrlLoaded = url;
    }

    if (!tmRunning) return;

    tmCam = new tmImage.Webcam(320, 240, true);
    await tmCam.setup({ facingMode: "environment" }).catch(() => tmCam.setup());
    await tmCam.play();

    if (!tmRunning) { stopCamera(); return; }
    log("Kamera AI menyala.");
    flashToast("KAMERA AI · AKTIF", 2200);
    sync3DUi();

    let streak = { k: null, n: 0 };

    (async function loop() {
      if (!tmRunning || !tmCam) return;
      tmCam.update();

      const preds = await tmModel.predict(tmCam.canvas);
      if (!tmRunning) return;

      const top = preds.slice().sort((a, b) => b.probability - a.probability)[0];
      const k = top.className.toLowerCase().trim();
      const persen = (top.probability * 100).toFixed(0);
      const isWaste = k in TO_BIN && !BG_CLASSES.has(k);
      const yakin = top.probability >= MIN_CONFIDENCE;
      const remMs = Math.max(0, cooldownUntil - Date.now());
      let statusText = "";

      if (remMs > 0) {
        statusText = `Cooldown aktif (${(remMs / 1000).toFixed(1)} dtk) — mencegah deteksi berulang`;
        streak = { k: null, n: 0 };
      } else if (!isWaste) {
        statusText = `Tidak ada sampah (${k} ${persen}%) — diabaikan`;
        streak = { k: null, n: 0 };
      } else if (!yakin) {
        statusText = `${k} (${persen}%) — akurasi di bawah ambang 85%`;
        streak = { k: null, n: 0 };
      } else {
        streak = (k === streak.k) ? { k, n: streak.n + 1 } : { k, n: 1 };
        statusText = `Terdeteksi: ${k} (${persen}%) — valid (${streak.n}/${STABILITY_FRAMES})`;
        if (streak.n >= STABILITY_FRAMES) {
          streak = { k: null, n: 0 };
          cooldownUntil = Date.now() + COOLDOWN_MS;
          register(k, `Kamera (${persen}%)`);
        }
      }

      const feedInfo = { active: true, preds, statusText, cooldown: remMs };
      renderAiCamCanvas(tmCam.canvas, feedInfo);
      if (window.SmartWaste3D && window.SmartWaste3D.isReady()) {
        window.SmartWaste3D.updateCameraFeed(tmCam.canvas, feedInfo);
      }

      if (tmRunning) tmLoopId = requestAnimationFrame(loop);
    })();
  } catch (err) {
    stopCamera();
    const errMsg = (err && err.message) || String(err);
    const errInfo = { active: false, statusText: `Gagal kamera: ${errMsg}` };
    renderAiCamCanvas(null, errInfo);
    if (window.SmartWaste3D && window.SmartWaste3D.isReady()) {
      window.SmartWaste3D.updateCameraFeed(null, errInfo);
    }
    log("Gagal akses kamera: " + errMsg);
  }
}

// ============================================================================
// Popup Open / Close Helpers
// ============================================================================
function setCamPopupOpen(open) {
  const camPop = $("#camPopup");
  const telPop = $("#telPopup");
  const btn = $("#btnCamPopup");
  const pane = $("#pane3d");
  if (!camPop) return;

  if (open) {
    // Keep 3D bin unobstructed on narrow split-screen widths
    if (pane && (pane.clientWidth || 1000) < 1040 && telPop && !telPop.hidden) {
      setTelPopupOpen(false);
    }
    const helpPop = $("#helpPopover");
    if (helpPop) helpPop.hidden = true;
    const btnHelp = $("#btnHelp");
    if (btnHelp) btnHelp.setAttribute("aria-expanded", "false");
  }

  camPop.hidden = !open;
  if (btn) btn.setAttribute("aria-expanded", String(Boolean(open)));
  if (open) renderAiCamCanvas(tmRunning && tmCam ? tmCam.canvas : null, null);
  renderShowcaseHud();
}

function setTelPopupOpen(open) {
  const telPop = $("#telPopup");
  const camPop = $("#camPopup");
  const btn = $("#btnTelPopup");
  const pane = $("#pane3d");
  if (!telPop) return;

  if (open) {
    if (pane && (pane.clientWidth || 1000) < 1040 && camPop && !camPop.hidden) {
      setCamPopupOpen(false);
    }
    const helpPop = $("#helpPopover");
    if (helpPop) helpPop.hidden = true;
    const btnHelp = $("#btnHelp");
    if (btnHelp) btnHelp.setAttribute("aria-expanded", "false");
  }

  telPop.hidden = !open;
  if (btn) btn.setAttribute("aria-expanded", String(Boolean(open)));
  if (open) renderTelemetryPopup();
  renderShowcaseHud();
}

function closeSmallPopovers() {
  const sysPop = $("#systemsPopover");
  const camMenu = $("#camPresetMenu");
  const helpPop = $("#helpPopover");
  if (sysPop) sysPop.hidden = true;
  if (camMenu) camMenu.hidden = true;
  if (helpPop) helpPop.hidden = true;
  ["#btnSystemsShowcase", "#btnSystemsLive", "#btnCamPreset", "#btnHelp"].forEach(sel => {
    const el = $(sel);
    if (el) el.setAttribute("aria-expanded", "false");
  });
}

function closeAllPopups() {
  closeSmallPopovers();
  setCamPopupOpen(false);
  setTelPopupOpen(false);
}

// ============================================================================
// Dispatcher Aksi dari Klik Objek 3D & Floating Showcase UI
// ============================================================================
let demoIdx = 0;
function handle3DAction(action) {
  if (!action) return;
  if (action === "open-camera-popup") {
    const camPop = $("#camPopup");
    if (camPop && camPop.hidden) {
      setCamPopupOpen(true);
      flashToast("AI VISION · CAMERA READY", 2000);
    } else {
      toggleCamera();
    }
  } else if (action === "intake-clicked") {
    const camPop = $("#camPopup");
    if (camPop && camPop.hidden) setCamPopupOpen(true);
    if (!tmRunning) {
      lastDetectText = "Nyalakan Kamera AI terlebih dahulu untuk memindai & memasukkan sampah.";
      log("Kamera wajib aktif sebelum memasukkan sampah.");
      sync3DUi();
    } else {
      lastDetectText = "Kamera aktif: arahkan sampah ke kamera untuk klasifikasi otomatis.";
      sync3DUi();
    }
  } else if (action === "demo-scan") {
    const kind = BINS[demoIdx % BINS.length];
    demoIdx++;
    let variant = null;
    if (window.SmartWaste3D && window.SmartWaste3D.isReady()) {
      variant = window.SmartWaste3D.pickVariant ? window.SmartWaste3D.pickVariant(kind) : null;
      window.SmartWaste3D.showDemoScan(kind, variant);
    }
    register(kind, "Scan AI", variant);
  } else if (action.startsWith("inspect:")) {
    const k = action.slice(8);
    const label = BIN_LABELS[k] || k;
    const cat = window.SmartWaste3D && window.SmartWaste3D.getCatalog ? window.SmartWaste3D.getCatalog()[k] : null;
    const sub = cat ? ` (${cat.subtitle})` : "";
    lastDetectText = `Kompartemen ${label}${sub}: ${state[k].fill.toFixed(0)}% · ${state[k].urgensi} — scan via Kamera AI.`;
    flashToast(`KOMPARTEMEN ${label.toUpperCase()} · ${state[k].fill.toFixed(0)}% (${state[k].urgensi.toUpperCase()})`, 2200);
    sync3DUi();
  } else if (action.startsWith("empty:")) {
    emptyBin(action.slice(6));
  } else if (action === "toggle-camera") {
    toggleCamera();
  } else if (action === "toggle-mode") {
    setMode(currentMode === "mqtt" ? "sim" : "mqtt");
  } else if (action === "open-config") {
    if (typeof window.__openConfigModal === "function") window.__openConfigModal();
  } else if (action === "toggle-wokwi") {
    wokwiVisible = !wokwiVisible;
    localStorage.setItem("sw_wokwi_visible", String(wokwiVisible));
    applyWokwiVisibility(true);
  }
}

// ============================================================================
// Wire Swiss Industrial Floating Chrome, Popups & Keyboard Shortcuts
// ============================================================================
function playUiClick() {
  if (window.SmartWasteAudio && typeof window.SmartWasteAudio.playButtonClick === "function") {
    window.SmartWasteAudio.playButtonClick();
  }
}
function playUiToggle(on) {
  if (window.SmartWasteAudio) {
    if (typeof window.SmartWasteAudio.playUiSwitch === "function") window.SmartWasteAudio.playUiSwitch(on);
    else if (typeof window.SmartWasteAudio.playButtonClick === "function") window.SmartWasteAudio.playButtonClick();
  }
}

function toggleDrawersActuator() {
  const next = !hudState.drawersOpen;
  hudState.drawersOpen = next;
  playUiToggle(next);
  if (window.SmartWaste3D && typeof window.SmartWaste3D.setActuator === "function") {
    window.SmartWaste3D.setActuator("drawers", next);
  }
  flashToast(next ? "PULL-OUT BINS · EXTENDED" : "PULL-OUT BINS · RETRACTED", 2000);
}

function initShowcaseChrome() {
  // Top mode switcher: 01 Showcase | 02 Wireframe | Kampus Live
  $$(".sw-mode-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.renderMode;
      playUiClick();
      hudState.renderMode = mode;
      if (window.SmartWaste3D && typeof window.SmartWaste3D.setRenderMode === "function") {
        window.SmartWaste3D.setRenderMode(mode);
      }
      renderShowcaseHud();
    });
  });

  // Top-right AI Vision & Telemetry Popup triggers
  const btnCamPop = $("#btnCamPopup");
  if (btnCamPop) {
    btnCamPop.addEventListener("click", () => {
      const camPop = $("#camPopup");
      const next = camPop ? camPop.hidden : true;
      playUiClick();
      setCamPopupOpen(next);
    });
  }
  const btnCloseCam = $("#btnCloseCamPopup");
  if (btnCloseCam) btnCloseCam.addEventListener("click", () => { playUiClick(); setCamPopupOpen(false); });

  const btnTelPop = $("#btnTelPopup");
  if (btnTelPop) {
    btnTelPop.addEventListener("click", () => {
      const telPop = $("#telPopup");
      const next = telPop ? telPop.hidden : true;
      playUiClick();
      setTelPopupOpen(next);
    });
  }
  const btnCloseTel = $("#btnCloseTelPopup");
  if (btnCloseTel) btnCloseTel.addEventListener("click", () => { playUiClick(); setTelPopupOpen(false); });

  // Inside Popup 1 (AI Vision Camera) controls
  const btnCamToggle = $("#btnCamPopupToggle");
  if (btnCamToggle) btnCamToggle.addEventListener("click", () => { playUiToggle(!tmRunning); toggleCamera(); });
  const btnCamScan = $("#btnCamPopupScan");
  if (btnCamScan) btnCamScan.addEventListener("click", () => { playUiClick(); handle3DAction("demo-scan"); });

  // Inside Popup 2 (Telemetry) mode toggle & config button
  const telModeToggle = $("#telModeToggle");
  if (telModeToggle) {
    telModeToggle.addEventListener("click", () => {
      playUiClick();
      handle3DAction("toggle-mode");
    });
  }
  const btnTelOpenCfg = $("#btnTelOpenCfg");
  if (btnTelOpenCfg) {
    btnTelOpenCfg.addEventListener("click", () => {
      playUiClick();
      closeSmallPopovers();
      handle3DAction("open-config");
    });
  }

  // Top-right Audio, Wokwi, Config, Help
  const btnAudio = $("#btnAudio");
  if (btnAudio) {
    btnAudio.addEventListener("click", () => {
      let nextOn = !hudState.audioOn;
      if (window.SmartWaste3D && typeof window.SmartWaste3D.toggleAudio === "function") {
        nextOn = Boolean(window.SmartWaste3D.toggleAudio());
      } else if (window.SmartWasteAudio && typeof window.SmartWasteAudio.toggle === "function") {
        nextOn = Boolean(window.SmartWasteAudio.toggle());
      }
      hudState.audioOn = nextOn;
      if (nextOn) playUiToggle(true);
      renderShowcaseHud();
    });
  }

  const btnWokwi = $("#btnWokwiToggle");
  if (btnWokwi) {
    btnWokwi.addEventListener("click", () => {
      playUiClick();
      handle3DAction("toggle-wokwi");
    });
  }

  const btnCfg = $("#btnOpenCfg");
  if (btnCfg) {
    btnCfg.addEventListener("click", () => {
      playUiClick();
      closeSmallPopovers();
      handle3DAction("open-config");
    });
  }

  const btnHelp = $("#btnHelp");
  const helpPop = $("#helpPopover");
  if (btnHelp && helpPop) {
    btnHelp.addEventListener("click", () => {
      const nextOpen = helpPop.hidden;
      closeSmallPopovers();
      helpPop.hidden = !nextOpen;
      btnHelp.setAttribute("aria-expanded", String(nextOpen));
      playUiClick();
    });
  }
  const btnCloseHelp = $("#btnCloseHelp");
  if (btnCloseHelp) btnCloseHelp.addEventListener("click", () => { playUiClick(); closeSmallPopovers(); });

  // Bottom Subsystem pills
  $$(".dock-sub-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const sub = btn.dataset.subsystem;
      playUiClick();
      hudState.subsystem = sub;
      if (sub === "exploded") {
        hudState.explodeFactor = 1;
        hudState.exploded = true;
      } else if (hudState.explodeFactor > 0.05) {
        hudState.explodeFactor = 0;
        hudState.exploded = false;
      }
      if (window.SmartWaste3D && typeof window.SmartWaste3D.setSubsystem === "function") {
        window.SmartWaste3D.setSubsystem(sub);
      } else if (sub === "exploded" && window.SmartWaste3D && typeof window.SmartWaste3D.toggleExplode === "function") {
        window.SmartWaste3D.toggleExplode(true);
      }
      renderShowcaseHud();
    });
  });

  // Systems Popover toggle (both Showcase & Live dock triggers)
  const sysPop = $("#systemsPopover");
  const toggleSystems = triggerBtn => {
    if (!sysPop) return;
    const nextOpen = sysPop.hidden;
    closeSmallPopovers();
    sysPop.hidden = !nextOpen;
    ["#btnSystemsShowcase", "#btnSystemsLive"].forEach(sel => {
      const el = $(sel);
      if (el) el.setAttribute("aria-expanded", String(nextOpen));
    });
    if (triggerBtn) triggerBtn.setAttribute("aria-expanded", String(nextOpen));
    playUiClick();
  };
  const btnSysShow = $("#btnSystemsShowcase");
  const btnSysLive = $("#btnSystemsLive");
  if (btnSysShow) btnSysShow.addEventListener("click", () => toggleSystems(btnSysShow));
  if (btnSysLive) btnSysLive.addEventListener("click", () => toggleSystems(btnSysLive));
  const btnCloseSys = $("#btnCloseSystems");
  if (btnCloseSys) btnCloseSys.addEventListener("click", () => { playUiClick(); closeSmallPopovers(); });

  // Continuous Exploded Assembly Range Slider
  const slider = $("#explodeSlider");
  if (slider) {
    slider.addEventListener("input", () => {
      const t = Math.max(0, Math.min(1, Number(slider.value) / 100));
      hudState.explodeFactor = t;
      hudState.exploded = t > 0.05;
      if (t > 0.05 && hudState.subsystem === "exterior") hudState.subsystem = "exploded";
      else if (t <= 0.02 && hudState.subsystem === "exploded") hudState.subsystem = "exterior";
      if (window.SmartWaste3D && typeof window.SmartWaste3D.setExplodeFactor === "function") {
        window.SmartWaste3D.setExplodeFactor(t);
      } else if (window.SmartWaste3D && typeof window.SmartWaste3D.toggleExplode === "function") {
        window.SmartWaste3D.toggleExplode(t > 0.5);
      }
      renderShowcaseHud();
    });
  }

  // 2x2 iOS Switch Cards (Pull-Out Bins, Intake Hatch, X-Ray Blueprint, Auto Orbit) + Callouts
  const tglDrawers = $("#tglDrawers");
  if (tglDrawers) tglDrawers.addEventListener("click", toggleDrawersActuator);

  const tglHatch = $("#tglHatch");
  if (tglHatch) {
    tglHatch.addEventListener("click", () => {
      const next = !hudState.hatchOpen;
      hudState.hatchOpen = next;
      playUiToggle(next);
      if (window.SmartWaste3D && typeof window.SmartWaste3D.setActuator === "function") {
        window.SmartWaste3D.setActuator("hatch", next);
      }
      flashToast(next ? "INTAKE HATCH · OPEN" : "INTAKE HATCH · SEALED", 2000);
    });
  }

  const tglXray = $("#tglXray");
  if (tglXray) {
    tglXray.addEventListener("click", () => {
      const next = !hudState.xray;
      hudState.xray = next;
      playUiToggle(next);
      if (window.SmartWaste3D && typeof window.SmartWaste3D.toggleXRay === "function") {
        window.SmartWaste3D.toggleXRay(next);
      }
      renderShowcaseHud();
    });
  }

  const tglRot = $("#tglRotate");
  if (tglRot) {
    tglRot.addEventListener("click", () => {
      let next = !hudState.autoRotate;
      if (window.SmartWaste3D && typeof window.SmartWaste3D.toggleAutoRotate === "function") {
        next = Boolean(window.SmartWaste3D.toggleAutoRotate());
      }
      hudState.autoRotate = next;
      playUiToggle(next);
      renderShowcaseHud();
    });
  }

  const tglCallouts = $("#tglCallouts");
  if (tglCallouts) {
    tglCallouts.addEventListener("click", () => {
      const next = !hudState.calloutsOn;
      hudState.calloutsOn = next;
      playUiToggle(next);
      if (window.SmartWaste3D && typeof window.SmartWaste3D.setCalloutsEnabled === "function") {
        window.SmartWaste3D.setCalloutsEnabled(next);
      }
      renderShowcaseHud();
    });
  }

  // Bin empty buttons (in Telemetry popup, Systems popover, and Live dock meters)
  $$("[data-empty-bin]").forEach(btn => {
    btn.addEventListener("click", () => {
      const bin = btn.dataset.emptyBin;
      playUiClick();
      emptyBin(bin);
    });
  });

  // Live Telemetry Dock Action Pills
  const btnLiveCam = $("#btnLiveCam");
  if (btnLiveCam) {
    btnLiveCam.addEventListener("click", () => {
      const camPop = $("#camPopup");
      playUiClick();
      setCamPopupOpen(camPop ? camPop.hidden : true);
    });
  }
  const btnLiveScan = $("#btnLiveScan");
  if (btnLiveScan) btnLiveScan.addEventListener("click", () => { playUiClick(); handle3DAction("demo-scan"); });
  const btnLiveSrc = $("#btnLiveSource");
  if (btnLiveSrc) btnLiveSrc.addEventListener("click", () => { playUiClick(); handle3DAction("toggle-mode"); });
  const btnLiveEmptyAll = $("#btnLiveEmptyAll");
  if (btnLiveEmptyAll) {
    btnLiveEmptyAll.addEventListener("click", () => {
      playUiClick();
      BINS.forEach(emptyBin);
      flashToast("SEMUA KOMPARTEMEN DIKOSONGKAN (3%)", 2200);
    });
  }

  // Bottom-Right Camera Preset Pill + Upward Menu
  const btnCam = $("#btnCamPreset");
  const camMenu = $("#camPresetMenu");
  if (btnCam && camMenu) {
    btnCam.addEventListener("click", () => {
      const nextOpen = camMenu.hidden;
      closeSmallPopovers();
      camMenu.hidden = !nextOpen;
      btnCam.setAttribute("aria-expanded", String(nextOpen));
      playUiClick();
    });
  }
  $$(".cam-opt").forEach(opt => {
    opt.addEventListener("click", () => {
      const preset = opt.dataset.cam;
      playUiClick();
      hudState.viewKey = preset;
      hudState.viewLabel = HUD_VIEW_LABELS[preset] || opt.textContent;
      if (window.SmartWaste3D && typeof window.SmartWaste3D.setCameraPreset === "function") {
        window.SmartWaste3D.setCameraPreset(preset);
      }
      closeSmallPopovers();
      renderShowcaseHud();
    });
  });

  // Dismiss small menus on canvas click + fade orbit hint on canvas drag
  const stageEl = $("#stage3d");
  if (stageEl) {
    let dragStart = null;
    stageEl.addEventListener("pointerdown", e => {
      dragStart = { x: e.clientX, y: e.clientY };
      closeSmallPopovers();
    });
    stageEl.addEventListener("pointermove", e => {
      if (!dragStart) return;
      if (Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 10) {
        const hint = $("#orbitHint");
        if (hint) hint.classList.add("is-hidden");
        dragStart = null;
      }
    });
    window.addEventListener("pointerup", () => { dragStart = null; });
  }

  // Keyboard Shortcuts (ignored when typing inside inputs or #cfgModal)
  window.addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const cfgModal = $("#cfgModal");
    if (cfgModal && cfgModal.open) return;
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target && e.target.isContentEditable)) return;

    if (e.key === "Escape") {
      closeAllPopups();
      return;
    }

    const k = e.key.toLowerCase();
    if (e.code === "Space") {
      e.preventDefault();
      playUiClick();
      handle3DAction("demo-scan");
    } else if (k === "k") {
      const camPop = $("#camPopup");
      playUiClick();
      setCamPopupOpen(camPop ? camPop.hidden : true);
    } else if (k === "t") {
      const telPop = $("#telPopup");
      playUiClick();
      setTelPopupOpen(telPop ? telPop.hidden : true);
    } else if (k === "d") {
      toggleDrawersActuator();
    } else if (k === "e") {
      const next = !(hudState.explodeFactor > 0.05);
      hudState.exploded = next;
      hudState.explodeFactor = next ? 1 : 0;
      hudState.subsystem = next ? "exploded" : "exterior";
      if (window.SmartWaste3D && typeof window.SmartWaste3D.toggleExplode === "function") {
        window.SmartWaste3D.toggleExplode(next);
      } else if (window.SmartWaste3D && typeof window.SmartWaste3D.setExplodeFactor === "function") {
        window.SmartWaste3D.setExplodeFactor(next ? 1 : 0);
      }
      renderShowcaseHud();
    } else if (k === "x") {
      playUiClick();
      const nextMode = hudState.renderMode === "wireframe" ? "showcase" : "wireframe";
      hudState.renderMode = nextMode;
      if (window.SmartWaste3D && typeof window.SmartWaste3D.setRenderMode === "function") {
        window.SmartWaste3D.setRenderMode(nextMode);
      }
      renderShowcaseHud();
    } else if (k === "c") {
      playUiClick();
      const idx = CAM_PRESET_ORDER.indexOf(hudState.viewKey);
      const nextPreset = CAM_PRESET_ORDER[(idx + 1) % CAM_PRESET_ORDER.length];
      hudState.viewKey = nextPreset;
      hudState.viewLabel = HUD_VIEW_LABELS[nextPreset] || nextPreset;
      if (window.SmartWaste3D && typeof window.SmartWaste3D.setCameraPreset === "function") {
        window.SmartWaste3D.setCameraPreset(nextPreset);
      }
      renderShowcaseHud();
    } else if (k === "r") {
      playUiClick();
      closeAllPopups();
      hudState.subsystem = "exterior";
      hudState.explodeFactor = 0;
      hudState.exploded = false;
      hudState.xray = false;
      hudState.drawersOpen = false;
      hudState.viewKey = "hero";
      hudState.viewLabel = "Hero 3/4";
      if (window.SmartWaste3D) {
        if (typeof window.SmartWaste3D.setSubsystem === "function") window.SmartWaste3D.setSubsystem("exterior");
        if (typeof window.SmartWaste3D.setExplodeFactor === "function") window.SmartWaste3D.setExplodeFactor(0);
        if (typeof window.SmartWaste3D.setActuator === "function") window.SmartWaste3D.setActuator("drawers", false);
        if (typeof window.SmartWaste3D.toggleXRay === "function") window.SmartWaste3D.toggleXRay(false);
        if (typeof window.SmartWaste3D.setCameraPreset === "function") window.SmartWaste3D.setCameraPreset("hero");
      }
      flashToast("RESET · HERO EXTERIOR", 1800);
    }
  });
}

// ============================================================================
// Boot Three.js 3D Full-Interactive Station
// ============================================================================
async function boot3D() {
  const stageEl = $("#stage3d");
  const tooltipEl = $("#tooltip3d");
  if (!stageEl || !window.SmartWaste3D) return;
  try {
    if (typeof THREE === "undefined") {
      await loadLib("lib/three.min.js", "https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js");
    }
    if (!THREE.OrbitControls) {
      await loadLib("lib/OrbitControls.js", "https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js");
    }
    if (window.SmartWaste3D.init(stageEl, tooltipEl, k => state[k], handle3DAction)) {
      window.SmartWaste3D.syncAll(state);
      sync3DUi();
      syncInitialHud();
      if (wokwiVisible) focusPhysicalEcoSortDevice();
    }
  } catch (err) {
    stageEl.innerHTML = `<p class="stage3d-loading">Gagal memuat Three.js: ${err.message}</p>`;
  }
}

// Inisialisasi awal
BINS.forEach(b => {
  const s = state[b];
  s.hist = Array(7).fill(0).map((_, i) => Math.max(0, s.fill - (6 - i) * RATE[b] / 6));
});
initShowcaseChrome();
applyWokwiVisibility();
syncInitialHud();
setMode("sim");
boot3D();

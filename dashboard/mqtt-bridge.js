// ============================================================================
// Jembatan Wokwi ESP32 <-> SmartWaste 3D lewat MQTT (HiveMQ WSS)
// + Pengaturan Wokwi & MQTT melalui Modal yang dipicu dari Tombol 3D 'ATUR'
// ============================================================================

const DEFAULT_BASE = "smartwaste/kel-11-LiterasiDigital-123";
const DEFAULT_WOKWI_URL = "https://wokwi.com/projects/482368336638451713";
const BROKER = "wss://broker.hivemq.com:8884/mqtt";

let BASE = (localStorage.getItem("sw_mqtt_base") || DEFAULT_BASE).trim().replace(/^\/+|\/+$/g, "") || DEFAULT_BASE;
let currentWokwiUrl = (localStorage.getItem("sw_wokwi_url") || DEFAULT_WOKWI_URL).trim();

let mq = null;
let lastPub = {};
let lastPubT = 0;

function setMqttStatus(text) {
  sync3DUi({ mqttStatus: text, mqttBase: BASE });
}

async function connectMqtt() {
  if (mq) return;
  lastPub = {};
  lastPubT = 0;
  setMqttStatus("Menghubungkan ke HiveMQ…");
  try {
    if (typeof mqtt === "undefined") {
      await loadLib("lib/mqtt.min.js", "https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js");
    }
  } catch (e) {
    setMqttStatus("Gagal memuat library MQTT");
    return;
  }

  const activeBase = BASE;
  mq = mqtt.connect(BROKER, {
    clientId: "sw-dash-" + Math.random().toString(16).slice(2, 8),
    reconnectPeriod: 3000
  });

  mq.on("connect", () => {
    mq.subscribe(activeBase + "/sensor");
    setMqttStatus("Broker terhubung · menunggu Wokwi…");
    log(`MQTT terhubung (${activeBase}).`);
  });

  mq.on("close", () => setMqttStatus("Terputus dari broker"));

  mq.on("message", (topic, buf) => {
    let d;
    try { d = JSON.parse(buf.toString()); } catch (e) { return; }
    BINS.forEach(b => {
      if (typeof d[b] === "number" && d[b] >= 0) {
        state[b].fill = Math.min(100, Math.max(0, ((H - d[b]) / H) * 100));
      }
      pushHist(b);
    });
    setMqttStatus(`● Wokwi aktif · ${new Date().toLocaleTimeString("id-ID")}`);
    refresh();
  });
}

function disconnectMqtt() {
  if (mq) { mq.end(true); mq = null; }
  setMqttStatus("Mode Simulasi Lokal");
}

window.__connectMqtt = connectMqtt;
window.__disconnectMqtt = disconnectMqtt;

// Kirim urgensi AI Decision Tree ke ESP32 Wokwi
window.__onRefreshMqtt = function () {
  if (!mq || !mq.connected || currentMode !== "mqtt") return;
  const now = Date.now(), beat = now - lastPubT > 5000;
  BINS.forEach(b => {
    const u = state[b].urgensi;
    if (beat || lastPub[b] !== u) {
      mq.publish(`${BASE}/urgensi/${b}`, u, { retain: true });
      lastPub[b] = u;
    }
  });
  if (beat) lastPubT = now;
};

// Kirim hasil klasifikasi kamera / klik tong 3D ke servo Wokwi
window.__onWasteMqtt = function (binName) {
  if (!mq || !mq.connected || currentMode !== "mqtt") return false;
  mq.publish(`${BASE}/kelas`, binName);
  return true;
};

// --- Muat Iframe Wokwi & Dialog Pengaturan (dipicu tombol 3D 'ATUR') ---
(function initWokwiAndModal() {
  const frame      = $("#wokwiFrame");
  const modal      = $("#cfgModal");
  const form       = $("#cfgForm");
  const urlInput   = $("#wokwiUrl");
  const baseInput  = $("#mqttBaseInput");
  const tmInput    = $("#tmUrlInput");
  const reloadBtn  = $("#cfgReloadWokwi");
  const openLink   = $("#cfgOpenWokwi");
  const closeBtn   = $("#cfgClose");

  function cleanUrl(raw) {
    try {
      const u = new URL(raw.trim());
      u.searchParams.delete("view");
      return u.toString();
    } catch (e) {
      return DEFAULT_WOKWI_URL;
    }
  }

  currentWokwiUrl = cleanUrl(currentWokwiUrl);
  if (openLink) openLink.href = currentWokwiUrl;
  sync3DUi({ mqttBase: BASE });

  // Muat iframe Wokwi sekali secara paralel (tanpa muat ganda)
  if (frame) {
    frame.src = currentWokwiUrl;
  }

  window.__openConfigModal = function () {
    if (!modal) return;
    urlInput.value = currentWokwiUrl;
    baseInput.value = BASE;
    tmInput.value = currentModelUrl;
    openLink.href = currentWokwiUrl;
    if (typeof modal.showModal === "function") modal.showModal();
  };

  if (form) {
    form.addEventListener("submit", e => {
      e.preventDefault();
      const newUrl = urlInput.value.trim();
      if (/^https?:\/\/(www\.)?wokwi\.com\//i.test(newUrl)) {
        const cleaned = cleanUrl(newUrl);
        if (cleaned !== currentWokwiUrl) {
          currentWokwiUrl = cleaned;
          localStorage.setItem("sw_wokwi_url", currentWokwiUrl);
          if (frame) frame.src = currentWokwiUrl;
          openLink.href = currentWokwiUrl;
          log("URL Simulator Wokwi diperbarui.");
        }
      }

      const newBase = baseInput.value.trim().replace(/^\/+|\/+$/g, "");
      if (newBase && newBase !== BASE) {
        BASE = newBase;
        localStorage.setItem("sw_mqtt_base", BASE);
        log(`Topic MQTT diubah: ${BASE}`);
        if (currentMode === "mqtt") {
          disconnectMqtt();
          BINS.forEach(b => { state[b].hist = []; });
          connectMqtt();
        } else {
          sync3DUi({ mqttBase: BASE });
        }
      }

      const newTm = tmInput.value.trim();
      if (/^https?:\/\//i.test(newTm)) {
        currentModelUrl = newTm;
        localStorage.setItem("sw_tm_url", currentModelUrl);
      }

      modal.close();
    });
  }

  if (reloadBtn && frame) {
    reloadBtn.addEventListener("click", () => {
      frame.src = "about:blank";
      setTimeout(() => { frame.src = currentWokwiUrl; }, 60);
      log("Simulator Wokwi dimuat ulang.");
      modal.close();
    });
  }

  if (closeBtn && modal) {
    closeBtn.addEventListener("click", () => modal.close());
  }
})();

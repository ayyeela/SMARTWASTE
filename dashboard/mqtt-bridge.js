// Jembatan Wokwi/ESP32 <-> Dashboard lewat MQTT (WebSocket).
// Dimuat SETELAH app.js.

// ====== GANTI: harus SAMA dengan BASE di sketch.ino ======
const BASE = "smartwaste/kel-11-LiterasiDigital-123-987-111";
// =========================================================
const BROKER = "wss://broker.hivemq.com:8884/mqtt";

let mq = null, lastPub = {}, lastPubT = 0;
const isMqtt = () => $("#mode").value === "mqtt";

const stEl = document.createElement("span");
stEl.id = "mqttStatus"; stEl.style.marginLeft = ".8rem";
document.querySelector(".source").append(stEl);
const setStatus = t => stEl.textContent = t;

async function connectMqtt(){
  if (mq) return;
  setStatus("○ Menghubungkan ke broker…");
  try{
    if (typeof mqtt === "undefined")
      await loadLib("lib/mqtt.min.js", "https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js");
  }catch(e){ setStatus("○ Gagal memuat library MQTT"); return; }

  mq = mqtt.connect(BROKER, { clientId: "sw-dash-" + Math.random().toString(16).slice(2, 8), reconnectPeriod: 3000 });
  mq.on("connect", () => {
    mq.subscribe(BASE + "/sensor");
    setStatus("● Terhubung ke broker, menunggu data ESP32…");
    log("MQTT terhubung ke broker.");
  });
  mq.on("close", () => setStatus("○ Terputus dari broker"));
  mq.on("message", (topic, buf) => {
    let d; try{ d = JSON.parse(buf.toString()); }catch(e){ return; }
    BINS.forEach(b => {
      // null / negatif = sensor timeout -> abaikan
      if (typeof d[b] === "number" && d[b] >= 0) state[b].fill = Math.min(100, Math.max(0, (H - d[b]) / H * 100));
      pushHist(b);
    });
    setStatus(`● Terhubung ke ESP32 · data terakhir ${new Date().toLocaleTimeString("id-ID")}`);
    refresh();
  });
}
function disconnectMqtt(){ if (mq){ mq.end(true); mq = null; } setStatus(""); }

// Kirim keputusan AI (Decision Tree) ke ESP32
const _refresh = refresh;
refresh = function(){
  _refresh();
  if (!mq || !mq.connected || !isMqtt()) return;
  const now = Date.now(), beat = now - lastPubT > 5000;
  BINS.forEach(b => {
    const u = state[b].urgensi;
    if (beat || lastPub[b] !== u){ mq.publish(`${BASE}/urgensi/${b}`, u, { retain: true }); lastPub[b] = u; }
  });
  if (beat) lastPubT = now;
};

// Hasil Teachable Machine -> servo ESP32
const _register = register;
register = function(kind, source){
  if (!isMqtt()) return _register(kind, source);
  if (!TO_BIN[kind]) return;
  $("#last").textContent = `Terdeteksi: ${kind}, servo mengarahkan ke tempat sampah ${TO_BIN[kind]}.`;
  log(`${source}: <b>${kind}</b> → servo ${TO_BIN[kind]}`);
  if (mq && mq.connected) mq.publish(`${BASE}/kelas`, kind);
};

$("#mode").addEventListener("change", () => {
  if (isMqtt()){ BINS.forEach(b => state[b].hist = []); connectMqtt(); }
  else disconnectMqtt();
});

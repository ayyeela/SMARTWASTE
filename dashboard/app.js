// URL model Teachable Machine (bisa ditimpa sementara lewat ?model=URL di alamat halaman)
const MODEL_URL = "https://teachablemachine.withgoogle.com/models/2zIpLkkjb/";
const H = 30;                       // tinggi tempat sampah (cm), sama dengan pipeline.py
const MIN_CONFIDENCE = 0.85;        // Ambang batas minimal akurasi deteksi (85%)

const BINS = ["organik", "anorganik", "residu"];
const COLOR = {organik:"--organik", anorganik:"--anorganik", residu:"--residu"};
const TO_BIN = {organik:"organik", anorganik:"anorganik", residu:"residu"};
const RATE = {organik:2.2, anorganik:1.6, residu:1.1};   // %/jam untuk simulasi
const state = {};
BINS.forEach((b,i)=> state[b] = {fill:[55,35,20][i], hist:[], urgensi:"Aman", jam:99, rate:0});

const $ = s => document.querySelector(s);
if (typeof TREE !== "undefined") {
  $("#acc").textContent = (TREE.accuracy*100).toFixed(1) + "%";
}

// --- model: telusuri Decision Tree hasil pelatihan ---
function predict(x){
  let n = 0;
  while (TREE.left[n] !== -1)
    n = x[TREE.features[TREE.feature[n]]] <= TREE.threshold[n] ? TREE.left[n] : TREE.right[n];
  return TREE.labels[TREE.value[n]];
}

// --- UI ---
const binsEl = $("#bins");
BINS.forEach(b => binsEl.insertAdjacentHTML("beforeend", `
  <article class="bin" style="--c:var(${COLOR[b]})" id="bin-${b}">
    <h3 class="tag">${b}</h3>
    <div class="body">
      <div class="bag"><div class="tank" role="img" aria-label="Level ${b}"><div class="fill"></div></div></div>
      <div class="info">
        <div class="pct"><span class="v">0</span><small>%</small></div>
        <div class="mid"><span class="badge">Aman</span></div>
        <button data-empty="${b}">kosongkan</button>
      </div>
    </div>
  </article>`));

function log(msg){
  const li = document.createElement("li");
  li.innerHTML = `<time>${new Date().toLocaleTimeString("id-ID")}</time><span>${msg}</span>`;
  $("#log").prepend(li);
  while ($("#log").children.length > 40) $("#log").lastChild.remove();
}

// Riwayat dicatat sekali per tick data (1 tick = 10 menit simulasi), BUKAN tiap refresh()
function pushHist(b){ const h = state[b].hist; h.push(state[b].fill); if (h.length > 7) h.shift(); }

function update(b){
  const s = state[b], h = s.hist;
  s.rate = h.length > 6 ? Math.max(0, s.fill - h[0]) : 0;           // %/jam (6 tick = 1 jam simulasi)
  s.jam = s.rate > .05 ? Math.min(99, (100 - s.fill) / s.rate) : 99;
  const prev = s.urgensi;
  s.urgensi = predict({kapasitas_pct:s.fill, laju_pct_jam:s.rate, est_jam_penuh:s.jam});
  if (prev !== s.urgensi && s.urgensi === "Angkut") log(`Tempat sampah <b>${b}</b> perlu diangkut (${s.fill.toFixed(0)}%).`);
  const el = $("#bin-"+b);
  el.querySelector(".fill").style.height = s.fill + "%";
  el.querySelector(".v").textContent = s.fill.toFixed(0);
  const bd = el.querySelector(".badge"); bd.textContent = s.urgensi; bd.className = "badge " + s.urgensi;
}

function refresh(){
  BINS.forEach(update);
  const need = BINS.filter(b => state[b].urgensi === "Angkut");
  const a = $("#alert"); a.hidden = !need.length;
  a.textContent = need.length ? "Perlu diangkut: " + need.join(", ") : "";
}

// --- sampah teridentifikasi -> masuk tempat sampah ---
function register(kind, source){
  const b = TO_BIN[kind]; if (!b) return;
  state[b].fill = Math.min(100, state[b].fill + 4);
  $("#last").textContent = `Terdeteksi: ${kind}, masuk ke tempat sampah ${b}.`;
  log(`${source}: <b>${kind}</b> → ${b}`);
  refresh();
}

document.querySelectorAll(".tests button").forEach(btn => btn.onclick = () => register(btn.dataset.k, "Uji manual"));
document.addEventListener("click", e => {
  const b = e.target.dataset && e.target.dataset.empty;
  if (b){ state[b].fill = 3; state[b].hist = []; log(`Tempat sampah <b>${b}</b> dikosongkan petugas.`); refresh(); }
});

// --- sumber data sensor ---
let timer;
function startSource(){
  clearInterval(timer);
  const mode = $("#mode").value, esp = mode === "esp";
  $("#espUrl").hidden = !esp;
  if (mode === "mqtt") return;          // data dari mqtt-bridge.js
  timer = setInterval(async () => {
    if (!esp){
      BINS.forEach(b => { state[b].fill = Math.min(100, state[b].fill + Math.max(0, RATE[b] + (Math.random()-.5)*1.6)/6); pushHist(b); });
      return refresh();
    }
    const url = $("#espUrl").value; if (!url) return;
    try{                                // ESP32 mengirim {"organik":12.3,"anorganik":20.1,"residu":25.0} (jarak cm)
      const d = await (await fetch(url)).json();
      BINS.forEach(b => { if (typeof d[b] === "number" && d[b] >= 0) state[b].fill = Math.min(100, Math.max(0, (H - d[b]) / H * 100)); pushHist(b); });
      refresh();
    }catch(err){ log("Gagal membaca ESP32: " + err.message); }
  }, esp ? 3000 : 1500);
}
$("#mode").onchange = startSource;

// --- Teachable Machine (kamera) ---
function loadScript(src){ return new Promise((ok,no)=>{ const s=document.createElement("script"); s.src=src; s.onload=ok; s.onerror=()=>no(new Error("tidak bisa memuat " + src)); document.head.append(s); }); }
async function loadLib(lokal, cdn){ try{ await loadScript(lokal); }catch(e){ await loadScript(cdn); } }   // utamakan file lokal di lib/, cadangan lewat CDN

let tmModel = null;
let tmCam = null;
let tmRunning = false;
let tmLoopId = null;

function stopCamera(){
  tmRunning = false;
  if (tmLoopId) {
    cancelAnimationFrame(tmLoopId);
    tmLoopId = null;
  }
  if (tmCam) {
    try { tmCam.stop(); } catch (e) {}
    if (tmCam.webcam && tmCam.webcam.srcObject) {
      tmCam.webcam.srcObject.getTracks().forEach(t => t.stop());
      tmCam.webcam.srcObject = null;
    }
    tmCam = null;
  }
  const box = $(".cam");
  box.innerHTML = `<p id="camHint">Klik Nyalakan kamera dan izinkan akses kamera. Tanpa kamera, pakai tombol uji di bawah.</p>`;
  $("#live").textContent = "";
  $("#tmStart").textContent = "Nyalakan kamera";
}

$("#tmStart").onclick = async () => {
  if (tmRunning) {
    stopCamera();
    return;
  }

  let url = (new URLSearchParams(location.search).get("model") || MODEL_URL).trim();
  if (!url.endsWith("/")) url += "/";
  try{
    tmRunning = true;
    $("#tmStart").textContent = "Memuat...";
    $("#tmStart").disabled = true;
    const hint = $("#camHint");
    if (hint) hint.textContent = "Memuat model...";

    if (!tmModel) {
      await loadLib("lib/tf.min.js", "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.3.1/dist/tf.min.js");
      await loadLib("lib/teachablemachine-image.min.js", "https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8.5/dist/teachablemachine-image.min.js");
      tmModel = await tmImage.load(url + "model.json", url + "metadata.json");
    }

    if (!tmRunning) {
      $("#tmStart").disabled = false;
      return;
    }

    tmCam = new tmImage.Webcam(260, 200, true);
    await tmCam.setup();
    await tmCam.play();

    if (!tmRunning) {
      stopCamera();
      $("#tmStart").disabled = false;
      return;
    }

    const box = $(".cam");
    box.innerHTML = "";
    box.append(tmCam.canvas);
    $("#tmStart").textContent = "Matikan kamera";
    $("#tmStart").disabled = false;
    
    let streak = {k:null, n:0}, armed = true, idle = 0;
    
    (async function loop(){
      if (!tmRunning || !tmCam) return;
      tmCam.update();
      // Ambil prediksi dengan probabilitas tertinggi
      const p = (await tmModel.predict(tmCam.canvas)).sort((a,b)=>b.probability-a.probability)[0];
      if (!tmRunning) return;

      const k = p.className.toLowerCase().trim();
      const sampah = k in TO_BIN;
      
      // Filter akurasi: hanya valid jika > 85% (MIN_CONFIDENCE = 0.85)
      const yakin = p.probability > MIN_CONFIDENCE; 
      const persen = (p.probability * 100).toFixed(0);

      // Update status teks live kamera
      if (sampah) {
        $("#live").textContent = yakin 
          ? `Kamera: ${k} (${persen}%) - Valid` 
          : `Kamera: ${k} (${persen}%) - Akurasi rendah (<85%)`;
      } else {
        $("#live").textContent = "Kamera: tidak ada sampah";
      }

      // Masukkan sampah ke sistem hanya jika kelas valid DAN akurasi > 85%
      if (sampah && yakin){
        streak = (k === streak.k) ? {k, n:streak.n+1} : {k, n:1}; 
        idle = 0;
        // Stabil selama ~6 frame berturut-turut dengan akurasi >85%, dihitung sekali
        if (streak.n >= 6 && armed){ 
          register(k, `Kamera (${persen}%)`); 
          armed = false; 
        }
      } else {
        // Reset hitungan frame stabil jika objek hilang atau akurasi turun di bawah 85%
        streak = {k:null, n:0};
        if (++idle >= 15) armed = true;   // sampah sudah disingkirkan -> siap menghitung sampah berikutnya
      }
      if (tmRunning) {
        tmLoopId = requestAnimationFrame(loop);
      }
    })();
  }catch(err){ 
    tmRunning = false;
    tmCam = null;
    $("#tmStart").textContent = "Nyalakan kamera";
    $("#tmStart").disabled = false;
    const box = $(".cam");
    box.innerHTML = `<p id="camHint">Gagal: ${((err && err.message) || err)}. Periksa URL model dan izin kamera (butuh HTTPS atau localhost).</p>`;
  }
};

BINS.forEach(b => { const s = state[b]; s.hist = Array(7).fill(0).map((_, i) => s.fill - (6 - i) * RATE[b] / 6); });
startSource(); refresh();
// ============================================================================
// SmartWaste 3D Full-Interactive UNESA Ketintang Campus + 1-Intake 3-Compartment Sorter
// - Logo Resmi Universitas Negeri Surabaya (logo-unesa.jpg) di menara Chevron Gedung UNESA
// - Mesin SmartWaste menghadap langsung ke trotoar & jalan raya kampus (bukan membelakangi!)
// - Arsitektur 1 Lubang Masuk Tunggal -> Bilik Kamera AI (Segmentation Grid)
//   -> Gerbang Pemilah Servo Internal 3 Arah (0° Organik | 90° Anorganik | 180° Residu)
//   -> 3 Kompartemen Dalam Transparan + Sensor HC-SR04 + LED Neon + Tombol KOSONGKAN
// - Alur Kamera-First (wajib lewat Kamera AI / Scan AI) + Diagram Klasifikasi Live di Layar 3D
// - Lalu lintas real-time: motor skutik melintas 2 arah & mahasiswa pejalan kaki di depan stasiun
// ============================================================================
(function () {
  const BIN_ORDER = ["organik", "anorganik", "residu"];

  const BIN_META = {
    organik: {
      title: "ORGANIK",
      subtitle: "Sisa Makhluk Hidup · Terurai Alami",
      servoNote: "Servo 0° · Terurai Alami",
      diagramLine1: "Sisa makhluk hidup:",
      diagramLine2: "buah, sayur, daun, tulang",
      definition: "Sisa bahan dari makhluk hidup (manusia, hewan, dan tumbuhan) yang bisa membusuk dan terurai secara alami oleh mikroorganisme.",
      examples: [
        "Kulit pisang & sisa buah",
        "Sisa sayuran & makanan",
        "Daun kering & ranting",
        "Tulang ikan / sisa hewani",
        "Cangkang telur & ampas"
      ],
      variants: [
        { id: "kulit_pisang",   name: "Kulit Pisang",              origin: "Tumbuhan · Mudah membusuk" },
        { id: "apel_sisa",      name: "Sisa Buah Apel",            origin: "Tumbuhan · Terurai mikroorganisme" },
        { id: "daun_ranting",   name: "Daun Kering & Ranting",     origin: "Tumbuhan · Kompos alami" },
        { id: "tulang_ikan",    name: "Tulang Ikan (Sisa Hewani)", origin: "Hewani · Terurai alami" },
        { id: "sisa_sayur",     name: "Sisa Sayuran & Wortel",     origin: "Tumbuhan · Sisa makanan" },
        { id: "cangkang_telur", name: "Cangkang Telur Pecah",      origin: "Hewani · Organik alami" }
      ],
      x: -0.88,
      angleRad: -0.68, // Diverter miring ke kiri (Servo 0°)
      servoDeg: 0,
      accentHex: 0x22c55e,
      accentCss: "#22c55e",
      fillHex: 0x16a34a,
      binHex: 0x16a34a,
      icon: "leaf"
    },
    anorganik: {
      title: "NONORGANIK",
      subtitle: "Botol Plastik Bersih, Kertas, Kaleng",
      servoNote: "Servo 90° · Daur Ulang",
      diagramLine1: "Material bersih bernilai:",
      diagramLine2: "botol plastik, kertas, kaleng",
      definition: "Sampah nonorganik bersih yang dapat didaur ulang kembali: botol plastik bersih, kertas, dan kaleng.",
      examples: [
        "Botol plastik bersih (PET)",
        "Kertas & catatan bekas",
        "Kertas remas / lipatan",
        "Kaleng minuman aluminium"
      ],
      variants: [
        { id: "botol_plastik",  name: "Botol Plastik Bersih (PET)", origin: "Plastik bersih · Daur ulang" },
        { id: "kertas_lembar",  name: "Kertas Bekas & Catatan",     origin: "Kertas bersih · Daur ulang pulp" },
        { id: "kaleng_minuman", name: "Kaleng Minuman Aluminium",   origin: "Kaleng logam · Daur ulang" },
        { id: "botol_hijau",    name: "Botol Plastik Hijau Bersih", origin: "Plastik PET · Daur ulang" },
        { id: "kertas_remas",   name: "Kertas Remas Bersih",        origin: "Kertas · Daur ulang serat" },
        { id: "kaleng_biru",    name: "Kaleng Minuman Bersih",      origin: "Kaleng aluminium · Daur ulang" }
      ],
      x: 0,
      angleRad: 0.0,   // Diverter lurus ke tengah (Servo 90°)
      servoDeg: 90,
      accentHex: 0x2563eb,
      accentCss: "#2563eb",
      fillHex: 0x1d4ed8,
      binHex: 0x2563eb,
      icon: "recycle"
    },
    residu: {
      title: "RESIDU",
      subtitle: "Non-Daur Ulang · Tak Bernilai Jual",
      servoNote: "Servo 180° · Non-Jual",
      diagramLine1: "Puntung, permen karet, debu,",
      diagramLine2: "lakban, keramik, perabot rusak",
      definition: "Sampah sisa yang tidak dapat didaur ulang & tidak bernilai jual: puntung rokok, permen karet, debu sapu, lakban/stiker bekas, pecahan keramik, dan perabotan rusak berat.",
      examples: [
        "Puntung rokok",
        "Permen karet bekas",
        "Debu sapu & kotoran",
        "Lakban / stiker bekas",
        "Pecahan keramik",
        "Perabotan rusak berat"
      ],
      variants: [
        { id: "puntung_rokok",   name: "Puntung Rokok",         origin: "Residu · Filter & abu" },
        { id: "permen_karet",    name: "Permen Karet Bekas",    origin: "Residu · Karet sintetis" },
        { id: "debu_sapu",       name: "Debu Sapu",             origin: "Residu · Debu & serpihan" },
        { id: "lakban_stiker",   name: "Lakban / Stiker Bekas", origin: "Residu · Perekat tak terurai" },
        { id: "pecahan_keramik", name: "Pecahan Keramik",       origin: "Residu · Beling porselen" },
        { id: "perabotan_rusak", name: "Perabotan Rusak Berat", origin: "Residu · Tak bernilai jual" }
      ],
      x: 0.88,
      angleRad: 0.68,  // Diverter miring ke kanan (Servo 180°)
      servoDeg: 180,
      accentHex: 0xef4444,
      accentCss: "#ef4444",
      fillHex: 0xdc2626,
      binHex: 0xdc2626,
      icon: "residue"
    }
  };

  const variantCursor = { organik: 0, anorganik: 0, residu: 0 };
  function resolveWasteVariant(key, variantId) {
    const meta = BIN_META[key];
    if (!meta || !meta.variants.length) return { id: "default", name: key, origin: "" };
    if (variantId) {
      const found = meta.variants.find(v => v.id === variantId);
      if (found) return found;
    }
    const v = meta.variants[variantCursor[key] % meta.variants.length];
    variantCursor[key] = (variantCursor[key] + 1) % meta.variants.length;
    return v;
  }

  const URGENCY_LED = { Aman: 0x22c55e, Waspada: 0xf59e0b, Angkut: 0xef4444 };
  const STATION_SCALE = 0.42; // Tinggi Smart Sorting Bin ~1.29m (proporsional dengan pejalan kaki 1.7m!)

  // Kamera Showcase Hero 3/4, Physical Device (Wokwi Split), Front (Kampus UNESA + Logo), ISO, Servo Macro, Top-Down
  const CAMERA_PRESETS = {
    hero:     { pos: [1.62, 1.34, 3.12], target: [0.0, 0.76, -0.22] },
    physical: { pos: [0.76, 1.24, 2.18], target: [0.0, 0.76, -0.26] },
    front:    { pos: [0.0, 1.48, 4.35],  target: [0.0, 1.02, -0.45] },
    iso:      { pos: [2.65, 1.92, 3.25], target: [0.0, 0.82, -0.18] },
    servo:    { pos: [0.22, 1.12, 1.18], target: [0.05, 1.04, -0.38] },
    top:      { pos: [0.0, 4.45, 1.95],  target: [0.0, 0.72, -0.15] }
  };

  // Preset kamera fokus khusus saat klik Subsystem Isolation di dock bawah
  const SUBSYSTEM_CAMERAS = {
    intake:      { pos: [-0.95, 1.72, 1.65], target: [-0.32, 1.18, -0.35] },
    servo:       CAMERA_PRESETS.servo,
    electronics: { pos: [0.68, 1.16, 1.24],  target: [0.32, 1.06, -0.52] },
    bins:        { pos: [0.95, 1.05, 2.55],  target: [0.0, 0.56, 0.08] },
    sensors:     { pos: [0.12, 1.02, 1.95],  target: [0.0, 0.84, -0.45] }
  };

  const SUBSYSTEM_TOASTS = {
    exterior:    "SHOWCASE · STUDIO PBR",
    intake:      "INSPECT · AI INTAKE & LASER",
    servo:       "INSPECT · SERVO 3-AXIS",
    electronics: "INSPECT · ESP32-WROOM & BUS",
    bins:        "INSPECT · 3 PULL-OUT BINS",
    sensors:     "INSPECT · HC-SR04 SONAR ARRAY",
    exploded:    "INSPECT · EXPLODED ASSEMBLY"
  };

  const REDUCED_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Dimensi Kiosk Smart Sorting Bin (koordinat lokal stationGroup — tinggi ~3.08 * 0.42 = 1.29m)
  const CAB_W = 3.24;
  const CAB_H = 3.08;
  const CAB_D = 1.98;
  const COMP_W = 0.78;
  const COMP_D = 1.66;
  const COMP_H = 1.44;
  const COMP_BASE_Y = 0.16;
  const COMP_MAX_H = 1.18;
  const INTAKE_OPEN_RAD = -Math.PI * 0.48;
  const SERVO_Y = 2.18; // Poros mekanisme servo diverter di ruang atas internal
  const SCAN_X = -0.88;
  const SCAN_Y = 2.52;
  const SCAN_Z = -0.18;
  const DRAWER_MAX_Z = 1.38;

  let scene, camera, renderer, controls, raycaster, clock;
  let containerEl = null, tooltipEl = null, getStateFn = null, onActionFn = null;
  let ready = false, autoRotate = false;

  let hoveredHit = null;
  let pointerNdc = { x: -99, y: -99 };
  let pointerLocal = { x: 0, y: 0, inside: false };
  let tooltipPos = { x: 0, y: 0, init: false };

  let activePreset = "hero";
  let camAnim = { active: false, t: 1, startPos: null, endPos: null, startTarget: null, endTarget: null };

  // State Mode Engineering Showcase (Studio PBR / Wireframe / Kampus, Subsystem Ghost Isolation, Continuous Explode, Actuators, Callouts)
  let renderMode = "showcase"; // "showcase" | "wireframe" | "campus"
  let activeSubsystem = "exterior"; // "exterior" | "intake" | "servo" | "electronics" | "bins" | "sensors" | "exploded"
  let servoAutoGhost = false;
  let explodeMode = false;
  let explodeTarget = 0; // target kontinu 0.0 .. 1.0
  let explodeT = 0; // 0 (rakit) <-> 1 (exploded), di-ease dengan easeInOutCubic
  let lastAppliedExplodeE = -1;
  let xrayMode = false;
  let drawersOpen = false;
  let drawerT = 0; // 0 (masuk) <-> 1 (ditarik keluar di atas rel stainless)
  let drawerPeekTimer = 0;
  let drawerTrayRef = null;
  let hatchHoldOpen = false;
  let lightsBoost = false;
  let calloutsEnabled = false;
  let currentServoDeg = 90;
  let audioFallbackOn = true;
  let camMiniLcd = null;

  let campusWorldGroup = null;
  let studioWorldGroup = null;
  let studioEnvMap = null;
  let outdoorEnvMap = null;
  let sunLightRef = null;
  let hemiLightRef = null;
  let skyFillRef = null;
  let bayAccentLight = null;
  let pbrCache = null;

  let stationGroup = null;
  let cabGroupRef = null;
  const interactiveMeshes = [];
  const compartments = {}; // key -> { fillMesh, fillCap, fillMat, fillCapMat, ledMat, ledGlowMat, ledHalo, oled, lastOledKey, currentFill, targetFill, urgensi, sonarRings, compAssy, sensorAssy }
  const buttons3D = {};
  const sortingItems = []; // objek sampah melewati 1 lubang -> bilik scan -> diverter -> kompartemen
  const particles = [];
  const ripples = [];
  const scanSparkles = []; // partikel holografik laser di bilik scanner AI

  // Registry seluruh mesh stasiun untuk Subsystem Ghost Isolation, Wireframe CAD, & X-Ray Blueprint
  const stationMeshRegistry = []; // { mesh, subsystem, isExterior, isGlass, origMat, origCastShadow, cadEdge }
  const calloutAnchors = []; // { id, code, title, detail, color, subsystem, anchorObj }
  const ledHaloSprites = []; // sprite bloom halus untuk LED & laser
  let ghostMat = null;
  let ghostEdgeMat = null;
  let wireBaseMat = null;
  let wireLineMat = null;
  let wireDimLineMat = null;
  let scannerGlowSprite = null;
  let lensHaloSprite = null;

  // Exploded Assembly & Blueprint X-Ray Registries
  const explodeAssemblies = []; // { group, offset: [dx,dy,dz], anchor: [ax,ay,az] }
  let explodeGuideGroup = null;
  const explodeGuides = []; // { line, dotEnd, anchor, offset }
  let explodeGuideMat = null;
  let explodeDotMat = null;

  const exteriorCasings = []; // { mesh, origMat, isGlass, origCastShadow, edgeLines }
  let xrayShellMat = null;
  let xrayGlassMat = null;
  let xrayEdgeMat = null;
  let xrayFlowGroup = null;
  const xrayFlowPaths = {}; // key -> { curve, tubeMat, beads: [{ mesh, offset }] }
  const xraySignalTraces = []; // { points, totalLen, segLens, dotMesh, speed, phase }

  // Mekanisme 1 Lubang Masuk + Bilik Scanner + Pintu Pemilah Servo Internal + Degree Arc + ESP32
  let intakeLidPivot = null;
  let diverterPivot = null;
  let diverterGlowMat = null;
  let servoPinionMesh = null;
  let servoNeedlePivot = null;
  let servoNeedleMat = null;
  let servoSectorMat = null;
  const servoArcTicks = {}; // key -> mat
  let pivotRodMat = null;
  let pivotRingMat = null;
  let scanGridMat = null;
  let scanBeamMesh = null;
  let assyScannerRef = null;
  let esp32TxLedMat = null;
  let esp32TxHaloMat = null;
  let esp32TxBoost = 0;

  let intakeAnim = { phase: "closed", t: 0, angle: 0, startAngle: 0 };
  let diverterAnim = { currentAngle: 0, targetAngle: 0, holdTimer: 0, activeKey: null };
  let scanFlashTimer = 0;

  // Scratch objects (diinisialisasi saat init() setelah THREE dimuat)
  let _tmpColor = null;
  let _tmpVecA = null;
  let _tmpVecB = null;

  // Layar 3D Kiri (Kamera & Segmentasi) & Kanan (Alur Klasifikasi & Telemetri)
  let camScreen = null;
  let telScreen = null;
  let uiState = {
    mode: "sim",
    mqttStatus: "Mode Simulasi Lokal",
    mqttBase: "",
    cameraOn: false,
    wokwiVisible: true,
    accuracy: "97.9%",
    activeClass: null,
    activeClassUntil: 0,
    lastText: "Nyalakan Kamera AI atau klik SCAN UJI untuk memilah sampah.",
    logs: []
  };

  // Elemen hidup Kampus UNESA
  const driftingClouds = [];
  const swayTrees = [];
  const movingMotorbikes = [];
  const walkingPedestrians = [];

  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOutBack = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

  function getResponsivePreset(name, aspect) {
    const p = (renderMode === "campus" && name === "front")
      ? { pos: [0, 2.25, 6.45], target: [0, 1.52, -0.6] }
      : (CAMERA_PRESETS[name] || SUBSYSTEM_CAMERAS[name] || CAMERA_PRESETS.hero);
    const target = new THREE.Vector3(...p.target);
    const basePos = new THREE.Vector3(...p.pos);
    const refAspect = name === "physical" ? 1.14 : 1.42;
    const maxScale = name === "physical" ? 1.16 : ((name === "servo" || name === "electronics") ? 1.24 : 1.75);
    const scale = aspect && aspect < refAspect ? Math.min(maxScale, refAspect / Math.max(0.65, aspect)) : 1;
    const pos = target.clone().add(basePos.sub(target).multiplyScalar(scale));
    return { pos, target };
  }

  function asSRGB(tex) {
    if (tex && typeof THREE !== "undefined" && THREE.sRGBEncoding) {
      tex.encoding = THREE.sRGBEncoding;
    }
    return tex;
  }

  function getAudioEnabled() {
    if (window.SmartWasteAudio && typeof window.SmartWasteAudio.isEnabled === "function") {
      return !!window.SmartWasteAudio.isEnabled();
    }
    return audioFallbackOn;
  }

  function getCurrentToast() {
    if (xrayMode) return "INSPECT · X-RAY BLUEPRINT";
    if (renderMode === "wireframe") return "CAD · WIREFRAME BLUEPRINT";
    if (renderMode === "campus") return "KAMPUS UNESA · LIVE";
    return SUBSYSTEM_TOASTS[activeSubsystem] || "SHOWCASE · STUDIO PBR";
  }

  function notifyHUD(customToast) {
    if (window.SmartWasteHUD && typeof window.SmartWasteHUD.update === "function") {
      window.SmartWasteHUD.update({
        view: activePreset,
        renderMode,
        subsystem: activeSubsystem,
        explodeFactor: explodeTarget,
        exploded: explodeMode,
        xray: xrayMode,
        calloutsOn: calloutsEnabled,
        drawersOpen,
        hatchOpen: hatchHoldOpen,
        lightsOn: lightsBoost,
        servoDeg: currentServoDeg,
        audioOn: getAudioEnabled(),
        autoRotate,
        toast: customToast || getCurrentToast()
      });
    }
  }

  function registerInteractive(mesh, info) {
    mesh.userData.interact = info;
    interactiveMeshes.push(mesh);
    return mesh;
  }

  function disableRaycastDeep(obj) {
    obj.traverse(c => { c.raycast = () => {}; });
  }

  // ==========================================================================
  // Helper Geometri Membulat
  // ==========================================================================
  function createRoundedRectShape(w, h, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  function createRoundedSlab(w, h, d, radius, bevel = 0.03) {
    const shape = createRoundedRectShape(w - bevel * 2, d - bevel * 2, Math.max(0.02, radius - bevel));
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.01, h - bevel * 2),
      bevelEnabled: bevel > 0, bevelSegments: 2, steps: 1, bevelSize: bevel, bevelThickness: bevel, curveSegments: 8
    });
    geo.rotateX(Math.PI / 2);
    geo.center();
    return geo;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ==========================================================================
  // Environment Map: Studio Softbox PMREM (TITAN PBR) & Luar Ruang UNESA
  // ==========================================================================
  function buildStudioEnvMap(rendererInstance) {
    const pmrem = new THREE.PMREMGenerator(rendererInstance);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0xdbe0e6);

    // Overhead studio softbox (refleksi putih tajam di kaca clearcoat & bevel satin)
    const topBox = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 14),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    );
    topBox.position.set(0, 11, 1); topBox.rotation.x = Math.PI / 2;

    // Key warm-white softbox depan-kanan
    const keyBox = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 10),
      new THREE.MeshBasicMaterial({ color: 0xfffaf0, side: THREE.DoubleSide })
    );
    keyBox.position.set(12, 6.5, 9); keyBox.lookAt(0, 0, 0);

    // Cool cyan-blue rim fill card di kiri (kontras industrial CAD!)
    const fillCard = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 9),
      new THREE.MeshBasicMaterial({ color: 0xcbe8ff, side: THREE.DoubleSide })
    );
    fillCard.position.set(-13, 5, 4); fillCard.lookAt(0, 0, 0);

    // Rear crisp rim strip
    const rearRim = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 4.5),
      new THREE.MeshBasicMaterial({ color: 0xf1f5f9, side: THREE.DoubleSide })
    );
    rearRim.position.set(0, 7, -13); rearRim.lookAt(0, 0, 0);

    // Dark studio floor absorber untuk kontras specular metal & kaca
    const floorAbs = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 46),
      new THREE.MeshBasicMaterial({ color: 0x3b424c, side: THREE.DoubleSide })
    );
    floorAbs.position.set(0, -6.5, 0); floorAbs.rotation.x = -Math.PI / 2;

    envScene.add(topBox, keyBox, fillCard, rearRim, floorAbs);
    const envRT = pmrem.fromScene(envScene, 0.035);
    pmrem.dispose();
    return envRT.texture;
  }

  function createStudioCycloramaWorld() {
    const g = new THREE.Group();

    // Lantai studio seamless radial gradient (#eef0f3 -> #e3e5e8) penerima bayangan tajam
    const fc = document.createElement("canvas"); fc.width = 512; fc.height = 512;
    const fctx = fc.getContext("2d");
    const fg = fctx.createRadialGradient(256, 256, 20, 256, 256, 256);
    fg.addColorStop(0.0, "#f3f5f8");
    fg.addColorStop(0.42, "#eaedf1");
    fg.addColorStop(0.82, "#e3e5e8");
    fg.addColorStop(1.0, "#dfe2e6");
    fctx.fillStyle = fg;
    fctx.fillRect(0, 0, 512, 512);
    const floorTex = asSRGB(new THREE.CanvasTexture(fc));

    const studioFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(96, 96),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.25 })
    );
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.position.y = 0.12;
    studioFloor.receiveShadow = true;
    g.add(studioFloor);

    // Baked soft radial Contact-AO shadow plane tepat di bawah plinth stasiun SmartWaste
    const ac = document.createElement("canvas"); ac.width = 512; ac.height = 512;
    const actx = ac.getContext("2d");
    actx.clearRect(0, 0, 512, 512);
    const ag = actx.createRadialGradient(256, 256, 48, 256, 256, 244);
    ag.addColorStop(0.0, "rgba(15, 23, 42, 0.34)");
    ag.addColorStop(0.48, "rgba(15, 23, 42, 0.20)");
    ag.addColorStop(0.78, "rgba(15, 23, 42, 0.06)");
    ag.addColorStop(1.0, "rgba(15, 23, 42, 0.0)");
    actx.fillStyle = ag;
    actx.fillRect(0, 0, 512, 512);
    const aoTex = new THREE.CanvasTexture(ac);

    const contactAo = new THREE.Mesh(
      new THREE.PlaneGeometry(2.55, 2.15),
      new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false })
    );
    contactAo.rotation.x = -Math.PI / 2;
    contactAo.position.set(0, 0.126, -0.32);
    g.add(contactAo);

    // Garis grid teknis studio super tipis di sekitar plinth (subtle CAD floor reference)
    const gridHelper = new THREE.GridHelper(18, 24, 0xcbd5e1, 0xd8dee6);
    gridHelper.position.set(0, 0.123, -0.2);
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.32;
    g.add(gridHelper);

    disableRaycastDeep(g);
    return g;
  }

  // ==========================================================================
  // Procedural PBR Maps (Micro-Grain Powder Coat, Brushed CNC Metal, Stencil, Sprite Glow)
  // ==========================================================================
  function getPbrMaps() {
    if (pbrCache) return pbrCache;

    // 1. Powder-coated micro-grain bump + roughness map (satin industrial off-white & anodized frames)
    const pc = document.createElement("canvas"); pc.width = 256; pc.height = 256;
    const pctx = pc.getContext("2d");
    const pImg = pctx.createImageData(256, 256);
    for (let i = 0; i < pImg.data.length; i += 4) {
      const idx = i >> 2;
      const n = ((Math.sin(idx * 12.9898) * 43758.5453) % 1 + 1) % 1;
      const v = Math.floor(118 + n * 24);
      pImg.data[i] = pImg.data[i + 1] = pImg.data[i + 2] = v;
      pImg.data[i + 3] = 255;
    }
    pctx.putImageData(pImg, 0, 0);
    const powderBump = new THREE.CanvasTexture(pc);
    powderBump.wrapS = powderBump.wrapT = THREE.RepeatWrapping;
    powderBump.repeat.set(4, 4);

    const prc = document.createElement("canvas"); prc.width = 256; prc.height = 256;
    const prctx = prc.getContext("2d");
    const prImg = prctx.createImageData(256, 256);
    for (let i = 0; i < prImg.data.length; i += 4) {
      const idx = i >> 2;
      const n = ((Math.sin(idx * 78.233) * 19341.123) % 1 + 1) % 1;
      // Roughness range ~0.30..0.42 (76..108)
      const v = Math.floor(78 + n * 30);
      prImg.data[i] = prImg.data[i + 1] = prImg.data[i + 2] = v;
      prImg.data[i + 3] = 255;
    }
    prctx.putImageData(prImg, 0, 0);
    const powderRough = new THREE.CanvasTexture(prc);
    powderRough.wrapS = powderRough.wrapT = THREE.RepeatWrapping;
    powderRough.repeat.set(4, 4);

    // 2. Brushed CNC Aluminum anisotropic streak map (servo gears, shafts, fasteners)
    const bc = document.createElement("canvas"); bc.width = 256; bc.height = 256;
    const bctx = bc.getContext("2d");
    bctx.fillStyle = "#808080"; bctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const lum = Math.floor(108 + (((y * 37) % 29) - 14) + Math.sin(y * 0.7) * 12);
      bctx.fillStyle = `rgb(${lum},${lum},${lum})`;
      bctx.fillRect(0, y, 256, 1);
    }
    const brushedBump = new THREE.CanvasTexture(bc);
    brushedBump.wrapS = brushedBump.wrapT = THREE.RepeatWrapping;
    brushedBump.repeat.set(2, 2);

    const brc = document.createElement("canvas"); brc.width = 256; brc.height = 256;
    const brctx = brc.getContext("2d");
    brctx.fillStyle = "#444444"; brctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const lum = Math.floor(54 + ((y * 53) % 28));
      brctx.fillStyle = `rgb(${lum},${lum},${lum})`;
      brctx.fillRect(0, y, 256, 1);
    }
    const brushedRough = new THREE.CanvasTexture(brc);
    brushedRough.wrapS = brushedRough.wrapT = THREE.RepeatWrapping;
    brushedRough.repeat.set(2, 2);

    // 3. Soft additive radial Sprite glow texture (for LEDs & laser scanner bloom)
    const gc = document.createElement("canvas"); gc.width = 128; gc.height = 128;
    const gctx = gc.getContext("2d");
    const gg = gctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    gg.addColorStop(0.0, "rgba(255,255,255,0.95)");
    gg.addColorStop(0.28, "rgba(255,255,255,0.52)");
    gg.addColorStop(0.62, "rgba(255,255,255,0.14)");
    gg.addColorStop(1.0, "rgba(255,255,255,0.0)");
    gctx.fillStyle = gg;
    gctx.fillRect(0, 0, 128, 128);
    const glowTex = asSRGB(new THREE.CanvasTexture(gc));

    pbrCache = { powderBump, powderRough, brushedBump, brushedRough, glowTex };
    return pbrCache;
  }

  function createSideStencilTexture(sideLabel) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 768;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 512, 768);

    // Panel seam hairline & technical corner marks (kontras tajam di atas bodi charcoal!)
    ctx.strokeStyle = "rgba(226, 232, 240, 0.22)";
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 464, 720);

    // Emerald-to-cobalt vertical registration bars
    ctx.fillStyle = "#0EB37E";
    ctx.fillRect(46, 56, 18, 168);
    ctx.fillStyle = "#06B6D4";
    ctx.fillRect(72, 56, 7, 168);

    // Bold industrial stencil ID: ECOSORT // UNESA
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "700 42px monospace";
    ctx.textAlign = "left";
    ctx.fillText("ECOSORT", 96, 104);
    ctx.fillStyle = "#34D399";
    ctx.font = "700 22px monospace";
    ctx.fillText("// UNESA", 288, 104);
    ctx.fillStyle = "#38BDF8";
    ctx.font = "700 17px monospace";
    ctx.fillText("SMART WASTE MANAGEMENT SYSTEM", 96, 140, 374);
    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 16px monospace";
    ctx.fillText(`AI 3-AXIS SORTER · ${sideLabel}`, 96, 170);

    // Industrial barcode (crisp silver-white on dark charcoal)
    const bars = [4, 2, 6, 3, 2, 5, 2, 4, 7, 2, 3, 5, 2, 4, 2, 6, 3, 2, 4, 5, 3, 2, 6];
    let bx = 96;
    ctx.fillStyle = "rgba(241, 245, 249, 0.85)";
    bars.forEach((bw, idx) => {
      if (idx % 2 === 0) ctx.fillRect(bx, 192, bw * 2.2, 26);
      bx += bw * 2.6;
    });

    // Safety-orange accent hazard bar & specs
    ctx.fillStyle = "#F97316";
    ctx.fillRect(46, 510, 420, 12);
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "700 22px monospace";
    ctx.fillText("⚠ SERVO 0° / 90° / 180°", 46, 562);
    ctx.fillStyle = "#CBD5E1";
    ctx.font = "600 18px monospace";
    ctx.fillText("AI VISION · TM 2zIpLkkjb", 46, 598);
    ctx.fillText("DECISION TREE ACC 97.88%", 46, 628);
    ctx.fillText("MCU: ESP32-WROOM · 3×HC-SR04", 46, 658);

    // Mini color-coded bin index chips at bottom
    const chips = [
      { t: "0° ORG", c: "#10B981", x: 46 },
      { t: "90° NON", c: "#1B82F6", x: 186 },
      { t: "180° RES", c: "#F07167", x: 326 }
    ];
    chips.forEach(ch => {
      ctx.fillStyle = ch.c;
      roundRectPath(ctx, ch.x, 682, 128, 34, 6);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 17px monospace";
      ctx.textAlign = "center";
      ctx.fillText(ch.t, ch.x + 64, 705);
    });

    const tex = asSRGB(new THREE.CanvasTexture(c));
    tex.anisotropy = 8;
    return tex;
  }

  function createHelicalSpringMesh(radius, length, turns, tubeRadius, mat) {
    const pts = [];
    const steps = turns * 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = t * turns * Math.PI * 2;
      pts.push(new THREE.Vector3((t - 0.5) * length, Math.cos(a) * radius, Math.sin(a) * radius));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.Mesh(new THREE.TubeGeometry(curve, steps, tubeRadius, 6, false), mat);
  }

  function createGlowSprite(colorHex, scaleX, scaleY) {
    const { glowTex } = getPbrMaps();
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color: colorHex,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(scaleX, scaleY || scaleX, 1);
    sp.raycast = () => {};
    ledHaloSprites.push({ sprite: sp, mat, baseOpacity: 0.45 });
    return sp;
  }

  // ==========================================================================
  // Tekstur & Geometri Kiosk Smart Sorting Bin (Solar, Fascia 4-Panel, Emblem, Mini LCD)
  // ==========================================================================
  function createChamferedSideGeo(thickness) {
    // Profil 5-titik dinding samping kiosk: lurus depan (y=0.08..2.42) -> chamfer fascia miring (z=0.99..0.44, y=2.42..3.08) -> atap datar
    const s = new THREE.Shape();
    s.moveTo(-CAB_D / 2, 0.08);
    s.lineTo(CAB_D / 2, 0.08);
    s.lineTo(CAB_D / 2, 2.42);
    s.lineTo(0.44, CAB_H);
    s.lineTo(-CAB_D / 2, CAB_H);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2
    });
    geo.rotateY(-Math.PI / 2);
    geo.translate(thickness / 2, 0, 0);
    geo.computeVertexNormals();
    return geo;
  }

  function createSolarPanelTexture() {
    const c = document.createElement("canvas"); c.width = 768; c.height = 448;
    const ctx = c.getContext("2d");
    // Latar perak busbar sel surya
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(0, 0, 768, 448);

    const cols = 6, rows = 4;
    const pad = 12, gap = 7;
    const cw = (768 - pad * 2 - gap * (cols - 1)) / cols;
    const ch = (448 - pad * 2 - gap * (rows - 1)) / rows;

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = pad + col * (cw + gap);
        const y = pad + r * (ch + gap);
        const grad = ctx.createLinearGradient(x, y, x + cw, y + ch);
        grad.addColorStop(0, "#1d3b8b");
        grad.addColorStop(0.5, "#2549a8");
        grad.addColorStop(1, "#172f73");
        ctx.fillStyle = grad;
        roundRectPath(ctx, x, y, cw, ch, 9);
        ctx.fill();

        // Garis jari silikon (fine silver fingers) & busbar vertikal
        ctx.strokeStyle = "rgba(226, 232, 240, 0.28)";
        ctx.lineWidth = 1.2;
        for (let fy = y + 12; fy < y + ch - 6; fy += 11) {
          ctx.beginPath(); ctx.moveTo(x + 4, fy); ctx.lineTo(x + cw - 4, fy); ctx.stroke();
        }
        ctx.fillStyle = "rgba(226, 232, 240, 0.52)";
        ctx.fillRect(x + cw * 0.30, y + 3, 2.2, ch - 6);
        ctx.fillRect(x + cw * 0.70, y + 3, 2.2, ch - 6);
      }
    }
    const tex = asSRGB(new THREE.CanvasTexture(c));
    tex.anisotropy = 8;
    return tex;
  }

  function drawEcoSortRecycleO(ctx, cx, cy, r) {
    // 3-arrow triangular recycling emblem (emerald #10B981 -> cyan #06B6D4 -> sky #0284C7) matching uploaded EcoSort logo!
    ctx.save();
    ctx.translate(cx, cy);
    const segs = [
      { rot: -Math.PI * 0.16, c0: "#10B981", c1: "#34D399" }, // Panah kanan-atas (emerald terang)
      { rot:  Math.PI * 0.51, c0: "#0284C7", c1: "#06B6D4" }, // Panah bawah (cyan-biru)
      { rot:  Math.PI * 1.18, c0: "#059669", c1: "#10B981" }  // Panah kiri-atas (emerald dalam)
    ];
    segs.forEach(seg => {
      ctx.save();
      ctx.rotate(seg.rot);
      const grad = ctx.createLinearGradient(-r * 0.6, -r, r * 0.6, 0);
      grad.addColorStop(0, seg.c0);
      grad.addColorStop(1, seg.c1);
      ctx.fillStyle = grad;

      // Pita panah melengkung + kepala panah segitiga tegas
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, -r * 0.66);
      ctx.quadraticCurveTo(0, -r * 1.06, r * 0.32, -r * 0.56);
      ctx.lineTo(r * 0.50, -r * 0.64);
      ctx.lineTo(r * 0.34, -r * 0.16);
      ctx.lineTo(-r * 0.14, -r * 0.34);
      ctx.lineTo(r * 0.04, -r * 0.43);
      ctx.quadraticCurveTo(-r * 0.12, -r * 0.66, -r * 0.36, -r * 0.40);
      ctx.closePath();
      ctx.fill();

      // Aksen lipatan pita 3D lembut
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }

  function createFrontEmblemTexture() {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 360;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 1024, 360);

    // Wordmark presisi "EcoS[♻]rt" meniru persis logo referensi uploaded_media_1796561859555.jpg
    const wordFont = "800 144px 'Inter', 'Segoe UI', 'Arial Black', sans-serif";
    ctx.font = wordFont;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    const wEco = ctx.measureText("Eco").width;
    const wS   = ctx.measureText("S").width;
    const wIcon = 122;
    const wRt  = ctx.measureText("rt").width;
    const gap1 = 4, gap2 = 6, gap3 = 6;
    const totalW = wEco + gap1 + wS + gap2 + wIcon + gap3 + wRt;
    let x = (1024 - totalW) / 2;
    const yWord = 148;

    // Sedikit bayangan emboss halus di panel brushed silver
    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.14)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 3;

    ctx.fillStyle = "#0EB37E";
    ctx.fillText("Eco", x, yWord);
    x += wEco + gap1;

    ctx.fillStyle = "#0E172A";
    ctx.fillText("S", x, yWord);
    x += wS + gap2;

    drawEcoSortRecycleO(ctx, x + wIcon / 2, yWord + 4, 62);
    x += wIcon + gap3;

    ctx.fillStyle = "#0E172A";
    ctx.fillText("rt", x, yWord);
    ctx.restore();

    // Garis aksen emerald-cyan tipis & subtitle tracked "SMART WASTE MANAGEMENT SYSTEM"
    const lineGrad = ctx.createLinearGradient(180, 0, 844, 0);
    lineGrad.addColorStop(0, "rgba(14,179,126,0)");
    lineGrad.addColorStop(0.25, "#0EB37E");
    lineGrad.addColorStop(0.75, "#06B6D4");
    lineGrad.addColorStop(1, "rgba(6,182,212,0)");
    ctx.fillStyle = lineGrad;
    ctx.fillRect(180, 236, 664, 4);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 32px 'Inter', 'Segoe UI', sans-serif";
    ctx.fillStyle = "#1E293B";
    const sub = "S M A R T   W A S T E   M A N A G E M E N T   S Y S T E M";
    ctx.fillText(sub, 512, 286, 940);

    const tex = asSRGB(new THREE.CanvasTexture(c));
    tex.anisotropy = 8;
    return tex;
  }

  function createFasciaCategoryTexture(key) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    const pal = {
      organik:   { top: "#22c55e", bot: "#15803d", title: "ORGANIK",    sub: "0° · TERURAI ALAMI" },
      anorganik: { top: "#3b82f6", bot: "#1d4ed8", title: "NONORGANIK", sub: "90° · DAUR ULANG" },
      residu:    { top: "#f87171", bot: "#dc2626", title: "RESIDU",     sub: "180° · NON-DAUR" }
    }[key];

    const bg = ctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, pal.top); bg.addColorStop(1, pal.bot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 240, 240);

    // Ikon kategori 1.5x bold geometris di bagian tengah atas
    const cx = 128, cy = 96;
    ctx.strokeStyle = "#ffffff";
    ctx.fillStyle = "#ffffff";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (key === "organik") {
      // Ikon daun organik + lingkaran panah
      ctx.beginPath();
      ctx.arc(cx, cy, 46, 0.35, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy + 20);
      ctx.quadraticCurveTo(cx - 24, cy - 22, cx + 24, cy - 26);
      ctx.quadraticCurveTo(cx + 22, cy + 20, cx - 18, cy + 20);
      ctx.fill();
      ctx.strokeStyle = pal.bot; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx - 14, cy + 16); ctx.lineTo(cx + 14, cy - 16); ctx.stroke();
    } else if (key === "anorganik") {
      // Ikon 3 panah daur ulang segitiga
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((i * Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.moveTo(-26, -30); ctx.lineTo(20, -30); ctx.lineTo(10, -42);
        ctx.moveTo(20, -30); ctx.lineTo(10, -18);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Ikon lingkaran silang non-daur ulang residu
      ctx.beginPath();
      ctx.arc(cx, cy, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 30, cy - 30); ctx.lineTo(cx + 30, cy + 30);
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.strokeRect(cx - 16, cy - 12, 32, 28);
    }

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 30px 'Fredoka', 'Segoe UI', sans-serif";
    ctx.fillText(pal.title, 128, 174, 232);
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = "700 17px monospace";
    ctx.fillText(pal.sub, 128, 206, 232);

    const tex = asSRGB(new THREE.CanvasTexture(c));
    tex.anisotropy = 8;
    return tex;
  }

  function createMiniLcdDisplay() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 96;
    const ctx = c.getContext("2d");
    const tex = asSRGB(new THREE.CanvasTexture(c));
    tex.anisotropy = 8;
    const lcd = { canvas: c, ctx, tex };
    drawMiniLcd(lcd, "AI READY", "KLIK KAMERA", "#38bdf8");
    return lcd;
  }

  function drawMiniLcd(lcd, line1, line2, accentCss) {
    if (!lcd) return;
    const { ctx, tex } = lcd;
    const g = ctx.createLinearGradient(0, 0, 0, 96);
    g.addColorStop(0, "#1d4ed8");
    g.addColorStop(1, "#0f2f8c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = accentCss || "#60a5fa";
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 28px monospace";
    ctx.fillText(String(line1 || "AI READY").slice(0, 14), 128, 34, 232);
    ctx.fillStyle = "#bfdbfe";
    ctx.font = "700 18px monospace";
    ctx.fillText(String(line2 || "ECOSORT").slice(0, 18), 128, 68, 232);
    tex.needsUpdate = true;
  }

  function buildOutdoorEnvMap(rendererInstance) {
    const pmrem = new THREE.PMREMGenerator(rendererInstance);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x9ad4f5);

    const sky = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.MeshBasicMaterial({ color: 0x56a3e0, side: THREE.DoubleSide }));
    sky.position.set(0, 12, 0); sky.rotation.x = Math.PI / 2;
    const sun = new THREE.Mesh(new THREE.CircleGeometry(4.2, 20), new THREE.MeshBasicMaterial({ color: 0xfff8dc, side: THREE.DoubleSide }));
    sun.position.set(11, 10, 8); sun.lookAt(0, 0, 0);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x627060, side: THREE.DoubleSide }));
    ground.position.set(0, -6, 0); ground.rotation.x = -Math.PI / 2;
    envScene.add(sky, sun, ground);

    const envRT = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return envRT.texture;
  }

  // ==========================================================================
  // Tekstur Kampus UNESA (Paving, Kanstin, Gedung Chevron + Logo Resmi UNESA!)
  // ==========================================================================
  function createPavingTexture() {
    const c = document.createElement("canvas"); c.width = 512; c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#6e7173"; ctx.fillRect(0, 0, 512, 512);
    const bw = 32, bh = 16;
    for (let r = 0; r < 512 / bh; r++) {
      const off = (r % 2) * (bw / 2);
      for (let col = -1; col <= 512 / bw; col++) {
        const v = ((r * 17 + col * 31) % 19) - 9;
        const b = 132 + v;
        ctx.fillStyle = `rgb(${b},${b + 1},${b - 1})`;
        ctx.fillRect(col * bw + off + 1.5, r * bh + 1.5, bw - 3, bh - 3);
      }
    }
    const tex = asSRGB(new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(22, 22);
    tex.anisotropy = 8;
    return tex;
  }

  function createConcretePlazaTexture() {
    const c = document.createElement("canvas"); c.width = 512; c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#c8c5bc"; ctx.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 8; col++) {
        const d = ((r * 7 + col * 13) % 11) - 5;
        ctx.fillStyle = `rgb(${202 + d},${199 + d},${190 + d})`;
        ctx.fillRect(col * 64 + 2, r * 64 + 2, 60, 60);
      }
    }
    const tex = asSRGB(new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1.5);
    tex.anisotropy = 8;
    return tex;
  }

  function createKanstinTexture() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 64;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#eceeed"; ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = "#222528"; ctx.fillRect(128, 0, 128, 64);
    ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(0, 54, 256, 10);
    const tex = asSRGB(new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  function createUnesaChevronTowerTexture() {
    const c = document.createElement("canvas"); c.width = 512; c.height = 1024;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#4b3b36";
    ctx.fillRect(0, 0, 512, 1024);

    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 4;
    for (let x = 64; x < 512; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1024); ctx.stroke();
    }

    // 4 Motif Chevron V Putih/Silver khas menara tengah Gedung UNESA Ketintang
    [350, 505, 660, 815].forEach(cy => {
      ctx.strokeStyle = "#d9d7d2";
      ctx.lineWidth = 28;
      ctx.beginPath(); ctx.moveTo(42, cy - 84); ctx.lineTo(256, cy + 40); ctx.lineTo(470, cy - 84); ctx.stroke();
      ctx.strokeStyle = "rgba(35,24,20,0.45)";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(42, cy - 64); ctx.lineTo(256, cy + 58); ctx.lineTo(470, cy - 64); ctx.stroke();
    });

    const tex = asSRGB(new THREE.CanvasTexture(c));
    tex.anisotropy = 8;
    return tex;
  }

  // Medali 3D Bulat Sempurna (1:1 tanpa distorsi oval!) untuk Logo Resmi Universitas Negeri Surabaya
  function createUnesaLogoMedallion() {
    const c = document.createElement("canvas"); c.width = 512; c.height = 512;
    const ctx = c.getContext("2d");
    const tex = asSRGB(new THREE.CanvasTexture(c));
    tex.anisotropy = 8;

    function renderLogo(img) {
      ctx.clearRect(0, 0, 512, 512);
      ctx.fillStyle = "#0e2970";
      ctx.beginPath(); ctx.arc(256, 256, 252, 0, Math.PI * 2); ctx.fill();
      if (img && img.complete && img.naturalWidth > 0) {
        // Crop tepat ke lingkaran biru UNESA (tanpa pinggiran hitam kanan/kiri pada logo-unesa.jpg)
        const side = Math.min(img.naturalWidth, img.naturalHeight) * 0.932;
        const sx = (img.naturalWidth - side) / 2;
        const sy = (img.naturalHeight - side) / 2;
        ctx.save();
        ctx.beginPath();
        ctx.arc(256, 256, 250, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, sx, sy, side, side, 6, 6, 500, 500);
        ctx.restore();
      } else {
        ctx.strokeStyle = "#f2c138"; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.arc(256, 256, 236, 0, Math.PI * 2); ctx.stroke();
      }
      tex.needsUpdate = true;
    }

    renderLogo(null);
    const img = new Image();
    img.onload = () => renderLogo(img);
    img.src = "logo-unesa.jpg";

    const g = new THREE.Group();
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 1.46, 0.16, 36),
      new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.45, metalness: 0.35 })
    );
    rim.rotation.x = Math.PI / 2;
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(1.38, 36),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    face.position.z = 0.085;
    g.add(rim, face);
    return g;
  }

  function createUnesaWingFacadeTexture(cols) {
    const c = document.createElement("canvas"); c.width = 768; c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ebe7dc"; ctx.fillRect(0, 0, 768, 512);
    const floors = 4, fh = 512 / floors;
    for (let f = 0; f < floors; f++) {
      const y0 = f * fh;
      ctx.fillStyle = "#ded9cc"; ctx.fillRect(0, y0, 768, 12);
      ctx.fillStyle = "rgba(80,70,58,0.14)"; ctx.fillRect(0, y0 + 12, 768, 3);
      const groups = cols || 4, gw = 768 / groups;
      for (let g = 0; g < groups; g++) {
        const gx = g * gw + 26;
        ctx.fillStyle = "rgba(95,88,76,0.14)"; ctx.fillRect(g * gw, y0, 2, fh);
        if (f === floors - 1) {
          ctx.fillStyle = "#2b3d46"; ctx.fillRect(gx, y0 + 28, gw - 52, fh - 40);
          ctx.strokeStyle = "#4b3b36"; ctx.lineWidth = 5; ctx.strokeRect(gx, y0 + 28, gw - 52, fh - 40);
        } else {
          const sw = (gw - 74) / 3;
          for (let s = 0; s < 3; s++) {
            const sx = gx + s * (sw + 10);
            ctx.fillStyle = "#36464f"; ctx.fillRect(sx, y0 + 30, sw, fh - 52);
            ctx.fillStyle = "rgba(165,212,240,0.28)"; ctx.fillRect(sx + 2, y0 + 32, sw - 4, (fh - 56) * 0.45);
            ctx.fillStyle = "#5c5047"; ctx.fillRect(sx, y0 + 30, sw, 5);
          }
        }
      }
    }
    const tex = asSRGB(new THREE.CanvasTexture(c));
    tex.anisotropy = 8;
    return tex;
  }

  function createSkyDomeTexture() {
    const c = document.createElement("canvas"); c.width = 64; c.height = 512;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, "#317ec9"); g.addColorStop(0.28, "#62ace5");
    g.addColorStop(0.47, "#b6ddf7"); g.addColorStop(0.53, "#e4f1fa");
    g.addColorStop(0.62, "#d8e3e6"); g.addColorStop(1.0, "#757d76");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 512);
    return asSRGB(new THREE.CanvasTexture(c));
  }

  // ==========================================================================
  // Dunia Kampus UNESA Ketintang (SmartWaste MENGHADAP JALAN & TROTOAR!)
  // Z-Layout:
  //   z = -34..-25 : Gedung Utama UNESA 4 Lantai + Logo Resmi UNESA
  //   z = -24..-3  : Halaman Parkir Paving + Mobil + Gedung Kiri/Kanan + Pergola Hijau
  //   z = -2.2..+2.5 : Trotoar Depan (SmartWaste di z = -0.35 menghadap +Z ke jalan!)
  //                    & Pejalan kaki melintas di depan SmartWaste (z = +1.75..+2.15)
  //   z = +2.7..+10.5 : Jalan Raya Paving 2 Arah Kampus UNESA (Motor melintas di depan!)
  // ==========================================================================
  function createUnesaCampusWorld(worldRoot) {
    const scene = worldRoot;
    scene.add(new THREE.Mesh(
      new THREE.SphereGeometry(95, 28, 20),
      new THREE.MeshBasicMaterial({ map: createSkyDomeTexture(), side: THREE.BackSide, fog: false })
    ));

    const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(2.4, 18, 14), new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false }));
    sunDisc.position.set(22, 26, -54);
    scene.add(sunDisc);

    // Hamparan paving block jalan & halaman parkir
    const groundPaving = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 150),
      new THREE.MeshStandardMaterial({ map: createPavingTexture(), roughness: 0.92, metalness: 0.02, envMapIntensity: 0.16 })
    );
    groundPaving.rotation.x = -Math.PI / 2;
    groundPaving.position.y = -0.02;
    groundPaving.receiveShadow = true;
    scene.add(groundPaving);

    const lawnMat = new THREE.MeshStandardMaterial({ color: 0x4b8f38, roughness: 0.94, envMapIntensity: 0.16 });
    const curbBaseTex = createKanstinTexture();

    function addCurbStrip(x, z, len, rotY) {
      const t = curbBaseTex.clone(); t.needsUpdate = true;
      t.repeat.set(Math.max(1, len / 1.15), 1);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(len, 0.22, 0.24),
        new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, envMapIntensity: 0.15 })
      );
      mesh.position.set(x, 0.09, z);
      mesh.rotation.y = rotY || 0;
      mesh.castShadow = true; mesh.receiveShadow = true;
      scene.add(mesh);
    }

    function addLawnIsland(x, z, w, d, withFlowers) {
      const grass = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), lawnMat);
      grass.position.set(x, 0.06, z); grass.receiveShadow = true;
      scene.add(grass);
      addCurbStrip(x, z + d / 2, w + 0.24, 0);
      addCurbStrip(x, z - d / 2, w + 0.24, 0);
      addCurbStrip(x - w / 2, z, d, Math.PI / 2);
      addCurbStrip(x + w / 2, z, d, Math.PI / 2);
      if (withFlowers) {
        const bushM = new THREE.MeshStandardMaterial({ color: 0x3b7d34, roughness: 0.88, envMapIntensity: 0.15 });
        const pinkM = new THREE.MeshBasicMaterial({ color: 0xe879b9 });
        const count = Math.max(3, Math.floor(w / 1.7));
        for (let i = 0; i < count; i++) {
          const fx = x - w / 2 + 0.8 + i * ((w - 1.6) / Math.max(1, count - 1));
          const fz = z + d / 2 - 0.45;
          const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), bushM);
          b.scale.set(1.2, 0.65, 1.1); b.position.set(fx, 0.22, fz);
          scene.add(b);
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), pinkM);
          fl.position.set(fx + 0.08, 0.36, fz + 0.05);
          scene.add(fl);
        }
      }
    }

    // Trotoar sisi kampus (z = -2.0 .. +2.5) — SmartWaste berdiri di sini MENGHADAP +Z (ke trotoar & jalan!)
    const walkMat = new THREE.MeshStandardMaterial({ map: createConcretePlazaTexture(), roughness: 0.88, envMapIntensity: 0.18 });
    const mainSidewalk = new THREE.Mesh(new THREE.BoxGeometry(72, 0.14, 4.7), walkMat);
    mainSidewalk.position.set(0, 0.05, 0.25);
    mainSidewalk.receiveShadow = true;
    scene.add(mainSidewalk);

    // Kanstin hitam-putih di tepi jalan depan (z = +2.65) dan batas halaman parkir belakang (z = -2.15, ada akses masuk di kiri/kanan)
    addCurbStrip(0, 2.68, 72, 0);
    addCurbStrip(-18, -2.18, 22, 0);
    addCurbStrip(18, -2.18, 22, 0);
    addCurbStrip(0, -2.18, 7.2, 0);

    // Pulau rumput taman + bunga pink di kiri & kanan SmartWaste (menghadap jalan!)
    addLawnIsland(-10.8, -0.4, 11.4, 2.8, true);
    addLawnIsland(10.8, -0.4, 11.4, 2.8, true);

    // Marka garis jalan paving 2 arah di DEPAN trotoar SmartWaste (z = +2.8 .. +10.8)
    const markMat = new THREE.MeshBasicMaterial({ color: 0xe6e8ea, transparent: true, opacity: 0.72 });
    for (let mx = -32; mx <= 32; mx += 4.2) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.14), markMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(mx, 0.005, 6.6);
      scene.add(dash);
    }

    // Trotoar seberang jalan di sisi depan (z = +11.0+)
    addCurbStrip(0, 11.1, 72, 0);
    const oppWalk = new THREE.Mesh(new THREE.BoxGeometry(72, 0.14, 3.8), walkMat);
    oppWalk.position.set(0, 0.05, 13.0);
    oppWalk.receiveShadow = true;
    scene.add(oppWalk);

    // Deretan Bola Beton Putih khas UNESA di tepi trotoar menghadap jalan
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0xebeae4, roughness: 0.72, envMapIntensity: 0.22 });
    const bollardBaseMat = new THREE.MeshStandardMaterial({ color: 0x7a7d80, roughness: 0.85, envMapIntensity: 0.18 });
    function addWhiteBollard(bx, bz) {
      const g = new THREE.Group(); g.position.set(bx, 0.12, bz);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.12, 12), bollardBaseMat); ped.position.y = 0.06;
      const sph = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), bollardMat); sph.position.y = 0.28; sph.castShadow = true;
      g.add(ped, sph); scene.add(g);
    }
    [-4.3, -3.5, -2.7, 2.7, 3.5, 4.3].forEach(bx => addWhiteBollard(bx, 2.32));
    for (let i = 0; i < 6; i++) addWhiteBollard(18.6, -11.0 + i * 1.35);

    // GEDUNG UTAMA UNESA KETINTANG (Foto 1 — Menara Chevron + Medali Bulat Sempurna Logo Resmi UNESA!)
    const mainBldg = new THREE.Group();
    mainBldg.position.set(0, 0, -34.5);
    mainBldg.scale.set(0.92, 0.78, 0.92);

    const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xebe7dc, roughness: 0.86, envMapIntensity: 0.18 });
    const brownTrimMat = new THREE.MeshStandardMaterial({ color: 0x4b3b36, roughness: 0.82, envMapIntensity: 0.2 });
    const glassCurtainMat = new THREE.MeshStandardMaterial({ color: 0x2f4d5c, roughness: 0.18, metalness: 0.45, envMapIntensity: 1.1 });
    const wingTexL = createUnesaWingFacadeTexture(3);
    const wingTexR = createUnesaWingFacadeTexture(5);

    const leftWing = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 13.5, 8.5),
      [creamWallMat, creamWallMat, creamWallMat, creamWallMat, new THREE.MeshStandardMaterial({ map: wingTexL, roughness: 0.84, envMapIntensity: 0.2 }), creamWallMat]
    );
    leftWing.position.set(-10.2, 6.75, 1.2); leftWing.castShadow = true; leftWing.receiveShadow = true;
    mainBldg.add(leftWing);

    const rightWing = new THREE.Mesh(
      new THREE.BoxGeometry(17.5, 13.5, 8.5),
      [creamWallMat, creamWallMat, creamWallMat, creamWallMat, new THREE.MeshStandardMaterial({ map: wingTexR, roughness: 0.84, envMapIntensity: 0.2 }), creamWallMat]
    );
    rightWing.position.set(13.2, 6.75, 0.2); rightWing.castShadow = true; rightWing.receiveShadow = true;
    mainBldg.add(rightWing);

    const centerLobby = new THREE.Mesh(new THREE.BoxGeometry(9.6, 14.0, 8.2), creamWallMat);
    centerLobby.position.set(-0.2, 7.0, -0.4); centerLobby.castShadow = true;
    mainBldg.add(centerLobby);

    [-3.1, 2.7].forEach(gx => {
      const glassBay = new THREE.Mesh(new THREE.BoxGeometry(2.2, 12.6, 0.25), glassCurtainMat);
      glassBay.position.set(gx, 6.6, 3.72); mainBldg.add(glassBay);
      for (let fy = 3.2; fy <= 11.5; fy += 3.1) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.28, 0.34), brownTrimMat);
        mullion.position.set(gx, fy, 3.75); mainBldg.add(mullion);
      }
    });

    const chevronTower = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 15.2, 1.35),
      [brownTrimMat, brownTrimMat, brownTrimMat, brownTrimMat, new THREE.MeshStandardMaterial({ map: createUnesaChevronTowerTexture(), roughness: 0.68, envMapIntensity: 0.22 }), brownTrimMat]
    );
    // Menonjol di depan parapet atap (z = 4.9) agar logo UNESA & menara Chevron 100% utuh tanpa terpotong!
    chevronTower.position.set(-0.2, 7.7, 4.55); chevronTower.castShadow = true;
    mainBldg.add(chevronTower);

    // Pasang Medali 3D Bulat Sempurna Logo Resmi UNESA di puncak menara (kompensasi scale Y agar bulat 1:1!)
    const logoMedallion = createUnesaLogoMedallion();
    logoMedallion.position.set(-0.2, 13.15, 5.26);
    logoMedallion.scale.set(1.0, 0.92 / 0.78, 1.0);
    mainBldg.add(logoMedallion);

    const lobbyCanopy = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.32, 2.6), creamWallMat);
    lobbyCanopy.position.set(-0.2, 3.4, 5.6); lobbyCanopy.castShadow = true; mainBldg.add(lobbyCanopy);
    const lobbyDoor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.2, 0.3), glassCurtainMat);
    lobbyDoor.position.set(-0.2, 1.6, 4.4); mainBldg.add(lobbyDoor);
    const roofParapet = new THREE.Mesh(new THREE.BoxGeometry(39.5, 0.45, 9.2), brownTrimMat);
    roofParapet.position.set(3.2, 13.7, 0.3); mainBldg.add(roofParapet);
    scene.add(mainBldg);

    // Gedung Samping Kiri & Kanan (bebas overlap!)
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb85232, roughness: 0.86, envMapIntensity: 0.18 });
    const unesaGreenMat = new THREE.MeshStandardMaterial({ color: 0x1e7a48, roughness: 0.72, envMapIntensity: 0.22 });

    const leftSideBldg = new THREE.Group();
    leftSideBldg.position.set(-28.0, 0, -22.0); leftSideBldg.rotation.y = 0.34; leftSideBldg.scale.set(0.88, 0.84, 0.88);
    const lbBody = new THREE.Mesh(new THREE.BoxGeometry(11.5, 10.2, 9.0), [creamWallMat, creamWallMat, creamWallMat, creamWallMat, new THREE.MeshStandardMaterial({ map: wingTexL, roughness: 0.85, envMapIntensity: 0.2 }), creamWallMat]);
    lbBody.position.y = 5.1; lbBody.castShadow = true; leftSideBldg.add(lbBody);
    const lbRoof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 3.2, 4), terracottaMat);
    lbRoof.rotation.y = Math.PI / 4; lbRoof.position.y = 11.7; lbRoof.castShadow = true; leftSideBldg.add(lbRoof);
    scene.add(leftSideBldg);

    const rightSideBldg = new THREE.Group();
    rightSideBldg.position.set(28.5, 0, -14.0); rightSideBldg.rotation.y = -Math.PI * 0.44; rightSideBldg.scale.set(0.9, 0.88, 0.9);
    const rbBody = new THREE.Mesh(new THREE.BoxGeometry(14.5, 7.6, 8.5), creamWallMat);
    rbBody.position.y = 3.8; rbBody.castShadow = true; rightSideBldg.add(rbBody);
    const rbTrim = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.55, 9.2), unesaGreenMat); rbTrim.position.y = 7.7; rightSideBldg.add(rbTrim);
    const rbRoof = new THREE.Mesh(new THREE.ConeGeometry(10.6, 3.4, 4), terracottaMat);
    rbRoof.rotation.y = Math.PI / 4; rbRoof.scale.set(1.25, 1, 0.85); rbRoof.position.y = 9.5; rbRoof.castShadow = true; rightSideBldg.add(rbRoof);
    for (let wx = -5.2; wx <= 5.2; wx += 3.4) {
      [2.2, 5.4].forEach(wy => {
        const wPane = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 0.2), glassCurtainMat);
        wPane.position.set(wx, wy, 4.25); rightSideBldg.add(wPane);
      });
    }
    const canopyDarkMat = new THREE.MeshStandardMaterial({ color: 0x3f4345, roughness: 0.82, envMapIntensity: 0.2 });
    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.2, 3.8), canopyDarkMat);
    canopyRoof.position.set(-1.0, 3.45, 6.2); canopyRoof.rotation.x = 0.08; canopyRoof.castShadow = true; rightSideBldg.add(canopyRoof);
    for (let px = -5.8; px <= 4.0; px += 3.2) {
      [4.7, 7.6].forEach(pz => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.3, 8), unesaGreenMat); post.position.set(px, 1.7, pz); post.castShadow = true; rightSideBldg.add(post);
        const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.55, 0.32), brownTrimMat); pBase.position.set(px, 0.28, pz); rightSideBldg.add(pBase);
      });
    }
    scene.add(rightSideBldg);

    // Lorong Pergola Hijau Tanaman Rambat (Foto 3)
    const pergolaGroup = new THREE.Group();
    pergolaGroup.position.set(-16.5, 0, -13.5);
    const vineMat = new THREE.MeshStandardMaterial({ color: 0x388233, roughness: 0.86, envMapIntensity: 0.18 });
    for (let px = -6.0; px <= 6.0; px += 2.4) {
      [-1.4, 1.4].forEach(pz => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.7, 8), unesaGreenMat); p.position.set(px, 1.35, pz); p.castShadow = true; pergolaGroup.add(p);
      });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 2.95), unesaGreenMat); bar.position.set(px, 2.72, 0); pergolaGroup.add(bar);
    }
    for (let vx = -6.2; vx <= 6.2; vx += 1.25) {
      const fol = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), vineMat);
      fol.scale.set(1.2, 0.45, 1.85); fol.position.set(vx, 2.88 + Math.sin(vx) * 0.08, 0); fol.castShadow = true; pergolaGroup.add(fol);
    }
    scene.add(pergolaGroup);

    // Mobil Terparkir di Halaman Parkir UNESA (di belakang SmartWaste, Foto 1!)
    function addParkedCar(cx, cz, rotY, colorHex) {
      const car = new THREE.Group(); car.position.set(cx, 0, cz); car.rotation.y = rotY;
      const bodyM = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.45, envMapIntensity: 0.85 });
      const tireM = new THREE.MeshStandardMaterial({ color: 0x1f2326, roughness: 0.9 });
      const lower = new THREE.Mesh(createRoundedSlab(1.85, 0.72, 4.1, 0.25, 0.06), bodyM); lower.position.y = 0.65; lower.castShadow = true;
      const cabin = new THREE.Mesh(createRoundedSlab(1.62, 0.62, 2.1, 0.22, 0.06), glassCurtainMat); cabin.position.set(0, 1.25, -0.15);
      const roof = new THREE.Mesh(createRoundedSlab(1.56, 0.1, 1.85, 0.18, 0.02), bodyM); roof.position.set(0, 1.56, -0.15);
      car.add(lower, cabin, roof);
      [[-0.86, 1.25], [0.86, 1.25], [-0.86, -1.25], [0.86, -1.25]].forEach(([wx, wz]) => {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14), tireM); wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.32, wz); car.add(wh);
      });
      scene.add(car);
    }
    addParkedCar(-7.2, -21.8, 0.12, 0xf2f4f7);
    addParkedCar(-4.2, -22.2, 0.08, 0x262a30);
    addParkedCar(4.8, -22.2, -0.1, 0xcfd5db);
    addParkedCar(7.8, -21.9, -0.14, 0xf4f5f7);
    addParkedCar(11.4, -20.5, -0.22, 0x1e293b);

    // Pohon Tropis Rindang & Lampu Jalan Kampus
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.92, envMapIntensity: 0.15 });
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: 0x2d7432, roughness: 0.86, envMapIntensity: 0.18 }),
      new THREE.MeshStandardMaterial({ color: 0x3d8b3b, roughness: 0.84, envMapIntensity: 0.18 }),
      new THREE.MeshStandardMaterial({ color: 0x24632b, roughness: 0.88, envMapIntensity: 0.18 })
    ];
    function addTropicalTree(tx, tz, sc) {
      const tree = new THREE.Group(); tree.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * sc, 0.24 * sc, 2.9 * sc, 8), trunkMat);
      trunk.position.y = 1.45 * sc; trunk.castShadow = true; tree.add(trunk);
      const crown = new THREE.Group(); crown.position.y = 3.2 * sc;
      const mat = leafMats[Math.abs(Math.round(tx * 3 + tz * 7)) % leafMats.length];
      [[0, 0.55, 0, 1.45], [-1.05, 0.05, 0.35, 1.05], [1.05, 0.12, -0.25, 1.1], [0.2, 0.22, -0.95, 0.98], [-0.35, 0.15, 0.95, 0.95]].forEach(([cx, cy, cz, cr]) => {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr * sc, 1), mat);
        puff.scale.set(1.18, 0.78, 1.15); puff.position.set(cx * sc, cy * sc, cz * sc); puff.castShadow = true; crown.add(puff);
      });
      tree.add(crown); scene.add(tree);
      swayTrees.push({ obj: crown, phase: tx * 0.5 + tz * 0.3, amp: 0.014 });
    }
    [[-7.5, -0.4, 0.92], [7.5, -0.4, 0.92], [-13.8, -0.4, 1.2], [14.0, -0.4, 1.2], [-10.5, -13.5, 1.05], [10.5, -13.5, 1.05], [-16.5, -20.5, 1.25], [18.0, -18.5, 1.3], [-14.0, 12.8, 1.1], [14.0, 12.8, 1.1]].forEach(([x, z, s]) => addTropicalTree(x, z, s));

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x6b747a, roughness: 0.45, metalness: 0.7 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
    [[-6.8, 2.2], [6.8, 2.2], [-13.5, -11.0], [13.5, -11.0]].forEach(([lx, lz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 6.2, 8), poleMat); pole.position.set(lx, 3.1, lz); pole.castShadow = true; scene.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), poleMat); arm.position.set(lx, 6.1, lz + (lz > 0 ? 0.5 : -0.5)); arm.rotation.y = Math.PI / 2; scene.add(arm);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.45), lampMat); bulb.position.set(lx, 6.02, lz + (lz > 0 ? 0.95 : -0.95)); scene.add(bulb);
    });

    // Awan Cumulus Cerah
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdff2ff, emissiveIntensity: 0.34, roughness: 0.94, envMapIntensity: 0.2, fog: false });
    [[-18, 17.5, -48, 1.4], [-2, 19.0, -52, 1.55], [15, 17.8, -50, 1.45], [-30, 16.5, -46, 1.3]].forEach(([cx, cy, cz, cs], idx) => {
      const cloud = new THREE.Group(); cloud.position.set(cx, cy, cz);
      [[0, 0, 0, 1.8], [-1.5, -0.25, 0.2, 1.25], [1.6, -0.2, -0.15, 1.3], [0.45, 0.45, -0.2, 1.15]].forEach(([ox, oy, oz, r]) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r * cs, 12, 10), cloudMat);
        puff.scale.set(1.28, 0.62, 0.95); puff.position.set(ox * cs, oy * cs, oz * cs); cloud.add(puff);
      });
      scene.add(cloud);
      driftingClouds.push({ obj: cloud, speed: 0.24 + idx * 0.05 });
    });

    createCampusTraffic(worldRoot);
  }

  // ==========================================================================
  // Lalu Lintas Real-Time: Motor Melintas di DEPAN Trotoar & Mahasiswa Pejalan Kaki
  // ==========================================================================
  function createMotorbikeWithRider(bodyColor, jacketColor, helmetColor) {
    const moto = new THREE.Group();
    const bodyMat   = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.32, metalness: 0.45, envMapIntensity: 0.8 });
    const darkMat   = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.82 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe5ef, roughness: 0.25, metalness: 0.85 });
    const skinMat   = new THREE.MeshStandardMaterial({ color: 0xe2b18d, roughness: 0.72, envMapIntensity: 0.15 });
    const jacketMat = new THREE.MeshStandardMaterial({ color: jacketColor, roughness: 0.8, envMapIntensity: 0.16 });
    const pantsMat  = new THREE.MeshStandardMaterial({ color: 0x262f3b, roughness: 0.85, envMapIntensity: 0.15 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: helmetColor, roughness: 0.28, metalness: 0.25 });

    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.14, 14); wheelGeo.rotateX(Math.PI / 2);
    const wFront = new THREE.Mesh(wheelGeo, darkMat); wFront.position.set(0.68, 0.24, 0); wFront.castShadow = true;
    const wRear  = new THREE.Mesh(wheelGeo, darkMat); wRear.position.set(-0.62, 0.24, 0); wRear.castShadow = true;
    moto.add(wFront, wRear);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.42), darkMat); deck.position.set(0.02, 0.36, 0);
    const rearBody = new THREE.Mesh(createRoundedSlab(0.82, 0.36, 0.44, 0.12, 0.03), bodyMat); rearBody.position.set(-0.46, 0.62, 0); rearBody.castShadow = true;
    const seat = new THREE.Mesh(createRoundedSlab(0.72, 0.14, 0.36, 0.08, 0.02), darkMat); seat.position.set(-0.32, 0.82, 0);
    const frontShield = new THREE.Mesh(createRoundedSlab(0.32, 0.66, 0.44, 0.1, 0.03), bodyMat); frontShield.position.set(0.56, 0.72, 0); frontShield.rotation.z = 0.22; frontShield.castShadow = true;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.32), new THREE.MeshStandardMaterial({ color: 0x16222c, transparent: true, opacity: 0.72 })); visor.position.set(0.58, 1.12, 0); visor.rotation.z = 0.35;
    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8), chromeMat); handleBar.rotation.x = Math.PI / 2; handleBar.position.set(0.46, 1.0, 0);
    const headLight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.22), new THREE.MeshBasicMaterial({ color: 0xfffce0 })); headLight.position.set(0.72, 0.78, 0);
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.22), new THREE.MeshBasicMaterial({ color: 0xef4444 })); tailLight.position.set(-0.88, 0.72, 0);
    moto.add(deck, rearBody, seat, frontShield, visor, handleBar, headLight, tailLight);

    const torso = new THREE.Mesh(createRoundedSlab(0.32, 0.54, 0.38, 0.09, 0.02), jacketMat); torso.position.set(-0.14, 1.18, 0); torso.rotation.z = -0.14; torso.castShadow = true;
    const backpack = new THREE.Mesh(createRoundedSlab(0.22, 0.42, 0.32, 0.07, 0.02), darkMat); backpack.position.set(-0.36, 1.2, 0); backpack.rotation.z = -0.14;
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), helmetMat); helmet.position.set(-0.08, 1.58, 0); helmet.castShadow = true;
    const hVisor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.22), darkMat); hVisor.position.set(0.04, 1.57, 0);
    [-0.2, 0.2].forEach(sz => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.52, 8), jacketMat); arm.position.set(0.16, 1.14, sz); arm.rotation.z = 1.12;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.052, 0.52, 8), pantsMat); leg.position.set(0.05, 0.65, sz * 0.95); leg.rotation.z = 0.35;
      moto.add(arm, leg);
    });
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.1, 8), skinMat); neck.position.set(-0.1, 1.44, 0);
    moto.add(torso, backpack, helmet, hVisor, neck);
    disableRaycastDeep(moto); // Jangan halangi klik pengguna ke objek SmartWaste!
    return { group: moto, wFront, wRear };
  }

  function createWalkingStudent(shirtColor, pantsColor, hasHijab) {
    const ped = new THREE.Group();
    const skinMat  = new THREE.MeshStandardMaterial({ color: 0xe3b38e, roughness: 0.72, envMapIntensity: 0.15 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.82, envMapIntensity: 0.16 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.86, envMapIntensity: 0.15 });
    const hairMat  = new THREE.MeshStandardMaterial({ color: hasHijab ? 0x1e293b : 0x221b17, roughness: 0.85 });
    const bagMat   = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });

    const torso = new THREE.Mesh(createRoundedSlab(0.24, 0.52, 0.38, 0.08, 0.02), shirtMat); torso.position.y = 1.12; torso.castShadow = true;
    const backpack = new THREE.Mesh(createRoundedSlab(0.16, 0.36, 0.28, 0.06, 0.02), bagMat); backpack.position.set(-0.18, 1.14, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12), skinMat); head.position.set(0.02, 1.53, 0); head.castShadow = true;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), hairMat); hair.position.set(hasHijab ? -0.015 : -0.025, hasHijab ? 1.54 : 1.57, 0);
    if (hasHijab) {
      const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.2, 0.28, 12), hairMat); drape.position.set(-0.01, 1.38, 0); ped.add(drape);
    }

    const armL = new THREE.Group(); armL.position.set(0, 1.32, 0.23);
    const armR = new THREE.Group(); armR.position.set(0, 1.32, -0.23);
    const armGeo = new THREE.CylinderGeometry(0.044, 0.038, 0.5, 8); armGeo.translate(0, -0.25, 0);
    armL.add(new THREE.Mesh(armGeo, shirtMat)); armR.add(new THREE.Mesh(armGeo, shirtMat));

    const legL = new THREE.Group(); legL.position.set(0, 0.86, 0.1);
    const legR = new THREE.Group(); legR.position.set(0, 0.86, -0.1);
    const legGeo = new THREE.CylinderGeometry(0.058, 0.048, 0.82, 8); legGeo.translate(0, -0.41, 0);
    const mL = new THREE.Mesh(legGeo, pantsMat); mL.castShadow = true;
    const mR = new THREE.Mesh(legGeo, pantsMat); mR.castShadow = true;
    legL.add(mL); legR.add(mR);

    ped.add(torso, backpack, head, hair, armL, armR, legL, legR);
    disableRaycastDeep(ped); // Jangan halangi klik pengguna ke objek SmartWaste!
    return { group: ped, armL, armR, legL, legR };
  }

  function createCampusTraffic(worldRoot) {
    const scene = worldRoot;
    // 4 Motor melintas di jalan raya paving DI DEPAN trotoar SmartWaste (z = +4.4 ke kanan, z = +8.5 ke kiri)
    [
      { laneZ: 4.4, dir:  1, x: -4.8, speed: 6.2, body: 0x1e2228, jacket: 0xd6d3cb, helmet: 0x1e293b },
      { laneZ: 4.4, dir:  1, x:  14,  speed: 5.5, body: 0xb91c1c, jacket: 0x1e3a5f, helmet: 0xf8fafc },
      { laneZ: 8.5, dir: -1, x:  6.0, speed: 6.6, body: 0xf1f5f9, jacket: 0x2f4858, helmet: 0x111827 },
      { laneZ: 8.5, dir: -1, x: -16,  speed: 5.8, body: 0x1d4ed8, jacket: 0x374151, helmet: 0x334155 }
    ].forEach((sp, i) => {
      const m = createMotorbikeWithRider(sp.body, sp.jacket, sp.helmet);
      m.group.position.set(sp.x, 0, sp.laneZ);
      m.group.rotation.y = sp.dir > 0 ? 0 : Math.PI;
      scene.add(m.group);
      movingMotorbikes.push({ group: m.group, wFront: m.wFront, wRear: m.wRear, dir: sp.dir, speed: sp.speed, phase: i * 1.9 });
    });

    // 5 Mahasiswa berjalan di trotoar depan (DI DEPAN SmartWaste!) & halaman belakang
    [
      { z:  1.72, dir:  1, x: -3.6, speed: 1.22, shirt: 0xe2e8f0, pants: 0x1e293b, hijab: true  },
      { z:  1.95, dir: -1, x:  4.0, speed: 1.3,  shirt: 0x1e40af, pants: 0x27272a, hijab: false },
      { z: -4.2,  dir:  1, x: -5.5, speed: 1.15, shirt: 0x166534, pants: 0x1f2937, hijab: false },
      { z: -4.6,  dir: -1, x:  8.5, speed: 1.25, shirt: 0xf4f4f5, pants: 0x334155, hijab: true  },
      { z:  1.8,  dir:  1, x:  13.5,speed: 1.18, shirt: 0xb45309, pants: 0x1f2937, hijab: false }
    ].forEach((sp, i) => {
      const p = createWalkingStudent(sp.shirt, sp.pants, sp.hijab);
      const by = sp.z > -2.2 ? 0.12 : 0.0;
      p.group.position.set(sp.x, by, sp.z);
      p.group.rotation.y = sp.dir > 0 ? 0 : Math.PI;
      scene.add(p.group);
      walkingPedestrians.push({ group: p.group, armL: p.armL, armR: p.armR, legL: p.legL, legR: p.legR, dir: sp.dir, speed: sp.speed, baseY: by, phase: i * 1.4 });
    });
  }

  // ==========================================================================
  // Tekstur UI 3D: Tombol, OLED Kompartemen, Layar Kamera, & Diagram Klasifikasi
  // ==========================================================================
  function drawButtonFace(ctx, tex, title, sub, accentCss, isActive) {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = isActive ? "#123846" : "#0b1c24";
    roundRectPath(ctx, 6, 6, w - 12, h - 12, 22); ctx.fill();
    ctx.strokeStyle = isActive ? accentCss : "rgba(180,220,235,0.35)";
    ctx.lineWidth = isActive ? 7 : 4;
    roundRectPath(ctx, 8, 8, w - 16, h - 16, 20); ctx.stroke();

    ctx.fillStyle = isActive ? accentCss : "rgba(255,255,255,0.22)";
    roundRectPath(ctx, w / 2 - 28, 16, 56, 10, 5); ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${sub ? 33 : 38}px 'Fredoka', 'Segoe UI', sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(title, w / 2, sub ? h * 0.52 : h * 0.6, w - 24);

    if (sub) {
      ctx.fillStyle = isActive ? accentCss : "rgba(210,232,240,0.78)";
      ctx.font = "600 20px 'Fredoka', 'Segoe UI', sans-serif";
      ctx.fillText(sub, w / 2, h * 0.81, w - 24);
    }
    tex.needsUpdate = true;
  }

  function createOledDisplay(meta) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 140;
    const ctx = c.getContext("2d");
    const tex = asSRGB(new THREE.CanvasTexture(c)); tex.anisotropy = 8;
    drawOled(ctx, tex, 0, "Aman", meta);
    return { canvas: c, ctx, tex };
  }

  function drawOled(ctx, tex, pct, urgensi, meta) {
    ctx.clearRect(0, 0, 512, 140);
    ctx.fillStyle = "#08151c"; roundRectPath(ctx, 4, 4, 504, 132, 20); ctx.fill();
    const statusCol = urgensi === "Angkut" ? "#ef4444" : urgensi === "Waspada" ? "#f59e0b" : "#22c55e";
    ctx.strokeStyle = meta.accentCss; ctx.lineWidth = 5; roundRectPath(ctx, 6, 6, 500, 128, 18); ctx.stroke();

    ctx.fillStyle = "#ffffff"; ctx.font = "700 38px 'Fredoka', sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(meta.title, 26, 46, 286);

    ctx.fillStyle = statusCol; roundRectPath(ctx, 326, 22, 160, 44, 22); ctx.fill();
    ctx.fillStyle = "#061117"; ctx.font = "700 24px 'Fredoka', sans-serif"; ctx.textAlign = "center";
    ctx.fillText(urgensi.toUpperCase(), 406, 45);

    ctx.fillStyle = "#e2f4fa"; ctx.font = "700 32px 'Fredoka', sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`${Math.round(pct)}%`, 26, 98);

    ctx.fillStyle = "rgba(255,255,255,0.14)"; roundRectPath(ctx, 118, 90, 368, 18, 9); ctx.fill();
    ctx.fillStyle = urgensi === "Angkut" ? "#ef4444" : urgensi === "Waspada" ? "#f59e0b" : meta.accentCss;
    roundRectPath(ctx, 118, 90, Math.max(18, (368 * Math.min(100, Math.max(0, pct))) / 100), 18, 9); ctx.fill();
    tex.needsUpdate = true;
  }

  function createIntakeSignTexture() {
    const c = document.createElement("canvas"); c.width = 960; c.height = 84;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#081720"; roundRectPath(ctx, 4, 4, 952, 76, 16); ctx.fill();
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 4; roundRectPath(ctx, 6, 6, 948, 72, 14); ctx.stroke();
    ctx.fillStyle = "#7dd3fc"; ctx.font = "700 28px 'Fredoka', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("▲ 1 LUBANG MASUK · PEMILAH SERVO 3 KOMPARTEMEN ▲", 480, 43, 916);
    const tex = asSRGB(new THREE.CanvasTexture(c)); tex.anisotropy = 8;
    return tex;
  }

  function drawCameraScreen(videoCanvas, info) {
    if (!camScreen) return;
    const { ctx, tex } = camScreen;
    const W = 640, H = 400;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0b1e28"); bg.addColorStop(1, "#061016");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fillRect(0, 0, W, 54);
    const active = !!(info && info.active);
    ctx.fillStyle = active ? "#22c55e" : "#f07167";
    ctx.beginPath(); ctx.arc(26, 27, 8, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#ffffff"; ctx.font = "700 22px 'Fredoka', sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText("WASTE SEGMENTATION & AI CAMERA", 46, 28);
    ctx.fillStyle = active ? "#4ade80" : "#94a3b8"; ctx.font = "600 17px 'Fredoka', sans-serif"; ctx.textAlign = "right";
    ctx.fillText(active ? "● LIVE" : "○ KLIK AKTIFKAN", W - 20, 28);

    if (active && videoCanvas) {
      const vx = 20, vy = 68, vw = 336, vh = 252;
      ctx.save(); roundRectPath(ctx, vx, vy, vw, vh, 14); ctx.clip();
      ctx.drawImage(videoCanvas, vx, vy, vw, vh);
      // Grid Segmentasi Merah (mengikuti Gambar 2: Waste Segmentation!)
      ctx.strokeStyle = "rgba(239, 68, 68, 0.55)"; ctx.lineWidth = 1.8;
      for (let gx = 1; gx < 6; gx++) { ctx.beginPath(); ctx.moveTo(vx + (vw * gx) / 6, vy); ctx.lineTo(vx + (vw * gx) / 6, vy + vh); ctx.stroke(); }
      for (let gy = 1; gy < 5; gy++) { ctx.beginPath(); ctx.moveTo(vx, vy + (vh * gy) / 5); ctx.lineTo(vx + vw, vy + (vh * gy) / 5); ctx.stroke(); }
      ctx.restore();
      ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 4; roundRectPath(ctx, vx, vy, vw, vh, 14); ctx.stroke();

      const px = 376, pw = 244;
      const preds = (info && info.preds) || [];
      const map = {}; preds.forEach(p => { map[p.className.toLowerCase().trim()] = p.probability; });
      [
        { k: "organik", label: "Organik", col: "#34d399" },
        { k: "anorganik", label: "Nonorganik", col: "#38bdf8" },
        { k: "residu", label: "Residu", col: "#f07167" },
        { k: "bukan sampah", label: "Bukan Sampah", col: "#94a3b8" }
      ].forEach((c, i) => {
        const y = 82 + i * 61, prob = map[c.k] || 0, pct = Math.round(prob * 100);
        ctx.fillStyle = "#e2f4fa"; ctx.font = "600 18px 'Fredoka', sans-serif"; ctx.textAlign = "left";
        ctx.fillText(c.label, px, y);
        ctx.textAlign = "right"; ctx.fillStyle = prob >= 0.85 && c.k !== "bukan sampah" ? "#4ade80" : "#cbd5e1";
        ctx.fillText(`${pct}%`, px + pw, y);
        ctx.fillStyle = "rgba(255,255,255,0.12)"; roundRectPath(ctx, px, y + 14, pw, 16, 8); ctx.fill();
        ctx.fillStyle = c.col; roundRectPath(ctx, px, y + 14, Math.max(8, (pw * pct) / 100), 16, 8); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillRect(px + pw * 0.85, y + 12, 2, 20);
      });
    } else if (info && info.demoKind) {
      // Visualisasi Grid Segmentasi saat Demo Scan dipicu (lengkap dengan nama variasi objek!)
      const vx = 34, vy = 70, vw = 572, vh = 258;
      ctx.fillStyle = "rgba(15, 38, 48, 0.92)"; roundRectPath(ctx, vx, vy, vw, vh, 16); ctx.fill();
      ctx.strokeStyle = "rgba(239, 68, 68, 0.65)"; ctx.lineWidth = 2;
      for (let gx = 1; gx < 8; gx++) { ctx.beginPath(); ctx.moveTo(vx + (vw * gx) / 8, vy); ctx.lineTo(vx + (vw * gx) / 8, vy + vh); ctx.stroke(); }
      for (let gy = 1; gy < 4; gy++) { ctx.beginPath(); ctx.moveTo(vx, vy + (vh * gy) / 4); ctx.lineTo(vx + vw, vy + (vh * gy) / 4); ctx.stroke(); }
      const m = BIN_META[info.demoKind];
      const itemName = (info.demoItem && info.demoItem.name) || m.subtitle;
      const itemOrigin = (info.demoItem && info.demoItem.origin) || m.servoNote;
      ctx.fillStyle = "rgba(7, 18, 25, 0.82)";
      roundRectPath(ctx, 74, 96, 492, 204, 18); ctx.fill();
      ctx.strokeStyle = m.accentCss; ctx.lineWidth = 5; roundRectPath(ctx, 74, 96, 492, 204, 18); ctx.stroke();
      ctx.fillStyle = m.accentCss; ctx.font = "700 18px 'Fredoka', sans-serif"; ctx.textAlign = "center";
      ctx.fillText(`KLASIFIKASI AI · ${m.title} (SERVO ${m.servoDeg}°)`, 320, 130);
      ctx.fillStyle = "#ffffff"; ctx.font = "700 32px 'Fredoka', sans-serif";
      ctx.fillText(itemName, 320, 178, 456);
      ctx.fillStyle = "#cbd5e1"; ctx.font = "600 17px 'Fredoka', sans-serif";
      ctx.fillText(itemOrigin, 320, 218, 456);
      ctx.fillStyle = "rgba(186,230,253,0.88)"; ctx.font = "500 15px 'Fredoka', sans-serif";
      ctx.fillText(`${m.diagramLine1} ${m.diagramLine2}`, 320, 260, 456);
    } else {
      // Standby dengan ilustrasi grid segmentasi halus + ikon kamera + ringkasan 3 kategori
      const cx = W / 2, cy = 166;
      ctx.strokeStyle = "rgba(239, 68, 68, 0.25)"; ctx.lineWidth = 1.5;
      for (let gx = 120; gx <= 520; gx += 50) { ctx.beginPath(); ctx.moveTo(gx, 72); ctx.lineTo(gx, 240); ctx.stroke(); }
      for (let gy = 72; gy <= 240; gy += 42) { ctx.beginPath(); ctx.moveTo(120, gy); ctx.lineTo(520, gy); ctx.stroke(); }

      ctx.fillStyle = "rgba(8,22,30,0.85)"; ctx.beginPath(); ctx.arc(cx, cy, 48, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, 48, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4; roundRectPath(ctx, cx - 22, cy - 14, 44, 30, 8); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy + 1, 8.5, 0, Math.PI * 2); ctx.stroke();

      ctx.fillStyle = "#ffffff"; ctx.font = "700 21px 'Fredoka', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("KLIK LAYAR INI UNTUK NYALAKAN KAMERA AI", cx, 256);
      ctx.fillStyle = "rgba(186,230,253,0.86)"; ctx.font = "500 15.5px 'Fredoka', sans-serif";
      ctx.fillText("Wajib scan lewat Kamera AI sebelum sampah masuk ke 1 lubang atas", cx, 284);
      ctx.fillStyle = "#94a3b8"; ctx.font = "600 13.5px 'Fredoka', sans-serif";
      ctx.fillText("Organik: makhluk hidup  |  Nonorganik: botol/kertas/kaleng  |  Residu: puntung/keramik/dll", cx, 318, 608);
    }

    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(0, H - 52, W, 52);
    ctx.fillStyle = info && info.cooldown > 0 ? "#fbbf24" : "#e2f4fa";
    ctx.font = "600 17px 'Fredoka', sans-serif"; ctx.textAlign = "left";
    ctx.fillText((info && info.statusText) || "Alur: Kamera AI (Segmentation) → 1 Lubang → Pemilah 3 Kompartemen", 18, H - 26);
    tex.needsUpdate = true;
  }

  // Layar Kanan 3D: Diagram Logika Klasifikasi (adaptasi Gambar 2 untuk 3 Kategori!) + Telemetri & Riwayat
  function drawTelemetryScreen() {
    if (!telScreen) return;
    const { ctx, tex } = telScreen;
    const W = 640, H = 400;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0b1e28"); bg.addColorStop(1, "#061016");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Header
    ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fillRect(0, 0, W, 50);
    ctx.fillStyle = "#ffffff"; ctx.font = "700 21px 'Fredoka', sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText("WASTE CLASSIFICATION LOGIC & TELEMETRY", 18, 26);
    const isMqttMode = uiState.mode === "mqtt";
    ctx.fillStyle = isMqttMode ? "#0284c7" : "#15803d"; roundRectPath(ctx, W - 160, 10, 144, 30, 15); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "700 15px 'Fredoka', sans-serif"; ctx.textAlign = "center";
    ctx.fillText(isMqttMode ? "WOKWI MQTT" : "SIMULASI", W - 88, 26);

    // Diagram Alur Klasifikasi (Adaptasi Gambar 2 -> 3 Kategori Kita!)
    const activeCls = Date.now() < uiState.activeClassUntil ? uiState.activeClass : null;
    // Kotak 1: Waste Segmentation -> Waste Recognition
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.5;
    ctx.fillStyle = "rgba(56,189,248,0.14)"; roundRectPath(ctx, 20, 58, 178, 38, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e0f2fe"; ctx.font = "700 15px 'Fredoka', sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Waste Segmentation", 109, 77);

    // Panah ke Recognition
    ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(198, 77); ctx.lineTo(234, 77); ctx.stroke();

    ctx.fillStyle = activeCls ? "rgba(34,197,94,0.22)" : "rgba(56,189,248,0.14)";
    ctx.strokeStyle = activeCls ? "#4ade80" : "#38bdf8";
    roundRectPath(ctx, 234, 58, 198, 38, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.fillText("Waste Item Recognition", 333, 77);

    // Badge Decision Tree di kanan atas
    const need = BIN_ORDER.filter(k => getStateFn && getStateFn(k) && getStateFn(k).urgensi === "Angkut");
    ctx.fillStyle = need.length ? "rgba(239,68,68,0.28)" : "rgba(34,197,94,0.16)";
    ctx.strokeStyle = need.length ? "#ef4444" : "#22c55e";
    roundRectPath(ctx, 448, 58, 172, 38, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = need.length ? "#fca5a5" : "#86efac"; ctx.font = "700 14px 'Fredoka', sans-serif";
    ctx.fillText(need.length ? `⚠ ANGKUT: ${need.length}` : `● AMAN · DT ${uiState.accuracy}`, 534, 77);

    // Percabangan 3 panah dari Recognition ke 3 Kategori Detail Kita!
    const nodes = [
      { k: "organik",   x: 112, num: "1." },
      { k: "anorganik", x: 320, num: "2." },
      { k: "residu",    x: 528, num: "3." }
    ];
    ctx.strokeStyle = "rgba(186,230,253,0.45)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(333, 96); ctx.lineTo(333, 110); ctx.moveTo(112, 110); ctx.lineTo(528, 110); ctx.stroke();

    nodes.forEach(n => {
      const m = BIN_META[n.k];
      const isHit = activeCls === n.k;
      const st = getStateFn ? getStateFn(n.k) : null;
      ctx.strokeStyle = isHit ? m.accentCss : "rgba(186,230,253,0.45)"; ctx.lineWidth = isHit ? 4 : 2.5;
      ctx.beginPath(); ctx.moveTo(n.x, 110); ctx.lineTo(n.x, 122); ctx.stroke();

      ctx.fillStyle = isHit ? "rgba(255,255,255,0.18)" : "rgba(10,28,36,0.92)";
      ctx.strokeStyle = m.accentCss; ctx.lineWidth = isHit ? 4 : 2;
      roundRectPath(ctx, n.x - 95, 122, 190, 88, 12); ctx.fill(); ctx.stroke();

      ctx.fillStyle = "#ffffff"; ctx.font = "700 15.5px 'Fredoka', sans-serif"; ctx.textAlign = "center";
      ctx.fillText(`${n.num} ${m.title} (${st ? Math.round(st.fill) : 0}%)`, n.x, 140, 178);
      ctx.fillStyle = m.accentCss; ctx.font = "600 12.5px 'Fredoka', sans-serif";
      ctx.fillText(m.servoNote, n.x, 159, 178);
      ctx.fillStyle = "#cbd5e1"; ctx.font = "500 11.5px 'Fredoka', sans-serif";
      ctx.fillText(m.diagramLine1, n.x, 179, 178);
      ctx.fillStyle = "#e2f4fa"; ctx.font = "600 11.5px 'Fredoka', sans-serif";
      ctx.fillText(m.diagramLine2, n.x, 196, 178);
    });

    // Status MQTT & Riwayat Live
    ctx.fillStyle = "#93c5fd"; ctx.font = "600 14px 'Fredoka', sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`${uiState.mqttStatus}  |  Topic: ${uiState.mqttBase || "-"}`, 20, 228, W - 40);

    ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(20, 240, W - 40, 2);

    const logs = uiState.logs.slice(0, 4);
    if (!logs.length) {
      ctx.fillStyle = "rgba(203,213,225,0.68)"; ctx.font = "500 16px 'Fredoka', sans-serif";
      ctx.fillText("Nyalakan Kamera AI atau klik SCAN UJI di konsol bawah.", 20, 274);
    } else {
      logs.forEach((entry, i) => {
        const y = 260 + i * 24;
        ctx.fillStyle = "#64748b"; ctx.font = "600 14px monospace"; ctx.fillText(entry.time, 20, y);
        ctx.fillStyle = "#e2f4fa"; ctx.font = "500 15px 'Fredoka', sans-serif";
        ctx.fillText(entry.text.length > 52 ? entry.text.slice(0, 51) + "…" : entry.text, 106, y, W - 124);
      });
    }

    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(0, H - 42, W, 42);
    ctx.fillStyle = "#cbd5e1"; ctx.font = "600 14.5px 'Fredoka', sans-serif";
    ctx.fillText(uiState.lastText.length > 68 ? uiState.lastText.slice(0, 67) + "…" : uiState.lastText, 18, H - 21, W - 36);
    tex.needsUpdate = true;
  }

  // ==========================================================================
  // Helper Engineering Showcase: X-Ray Blueprint, Explode CAD, Gear, Arc, ESP32
  // ==========================================================================
  function ensureXRayMaterials() {
    if (xrayShellMat) return;
    xrayShellMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.14,
      roughness: 0.18,
      metalness: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    xrayGlassMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.08,
      roughness: 0.1,
      metalness: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    xrayEdgeMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78
    });
    ghostMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.42,
      metalness: 0.08,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    ghostEdgeMat = new THREE.LineBasicMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.18
    });
    wireBaseMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.88,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1
    });
    wireLineMat = new THREE.LineBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.82
    });
    wireDimLineMat = new THREE.LineBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.22
    });
  }

  function registerExteriorCasing(mesh, isGlass = false) {
    ensureXRayMaterials();
    const edgeGeo = new THREE.EdgesGeometry(mesh.geometry, 18);
    const edgeLines = new THREE.LineSegments(edgeGeo, xrayEdgeMat);
    edgeLines.visible = false;
    edgeLines.raycast = () => {};
    mesh.add(edgeLines);
    exteriorCasings.push({
      mesh,
      origMat: mesh.material,
      isGlass: !!isGlass,
      origCastShadow: !!mesh.castShadow,
      edgeLines
    });
    mesh.userData._isExterior = true;
    mesh.userData._isGlass = !!isGlass;
    mesh.userData._cadEdge = edgeLines;
    return mesh;
  }

  function tagSubsystemTree(rootObj, subsystem) {
    if (!rootObj) return rootObj;
    rootObj.traverse(obj => {
      if (!obj.isMesh || obj.userData._regEntry) return;
      if (!obj.material) return;
      if (!Array.isArray(obj.material) && obj.material.visible === false) return;
      const entry = {
        mesh: obj,
        subsystem,
        isExterior: !!obj.userData._isExterior,
        isGlass: !!obj.userData._isGlass,
        isInstanced: !!obj.isInstancedMesh,
        origMat: obj.material,
        origCastShadow: !!obj.castShadow,
        cadEdge: obj.userData._cadEdge || null
      };
      obj.userData._regEntry = entry;
      stationMeshRegistry.push(entry);
    });
    return rootObj;
  }

  function registerCalloutAnchor(parent, localPos, info) {
    const anchorObj = new THREE.Object3D();
    anchorObj.position.set(localPos[0], localPos[1], localPos[2]);
    parent.add(anchorObj);
    calloutAnchors.push(Object.assign({ anchorObj }, info));
    return anchorObj;
  }

  function ensureEntryCadEdge(entry) {
    if (entry.cadEdge || entry.isInstanced || !entry.mesh.geometry) return entry.cadEdge;
    const edgeGeo = new THREE.EdgesGeometry(entry.mesh.geometry, 18);
    const edgeLines = new THREE.LineSegments(edgeGeo, wireLineMat);
    edgeLines.visible = false;
    edgeLines.raycast = () => {};
    entry.mesh.add(edgeLines);
    entry.cadEdge = edgeLines;
    return edgeLines;
  }

  function refreshStationVisualState() {
    ensureXRayMaterials();
    const isolating = activeSubsystem !== "exterior" && activeSubsystem !== "exploded";
    const isWire = renderMode === "wireframe";

    for (let i = 0; i < stationMeshRegistry.length; i++) {
      const e = stationMeshRegistry[i];
      const inFocus = !isolating || e.subsystem === activeSubsystem;

      if (xrayMode) {
        if (e.isExterior) {
          e.mesh.material = e.isGlass ? xrayGlassMat : xrayShellMat;
          e.mesh.castShadow = false;
          if (e.cadEdge) {
            e.cadEdge.material = xrayEdgeMat;
            e.cadEdge.visible = true;
          }
        } else if (!inFocus) {
          e.mesh.material = ghostMat;
          e.mesh.castShadow = false;
          if (e.cadEdge) e.cadEdge.visible = false;
        } else {
          e.mesh.material = e.origMat;
          e.mesh.castShadow = e.origCastShadow;
          if (e.cadEdge) e.cadEdge.visible = false;
        }
      } else if (isWire) {
        if (!inFocus) {
          e.mesh.material = ghostMat;
          e.mesh.castShadow = false;
          const ed = ensureEntryCadEdge(e);
          if (ed) { ed.material = wireDimLineMat; ed.visible = true; }
        } else {
          e.mesh.material = e.isGlass ? xrayGlassMat : wireBaseMat;
          e.mesh.castShadow = false;
          const ed = ensureEntryCadEdge(e);
          if (ed) { ed.material = wireLineMat; ed.visible = true; }
        }
      } else if (isolating) {
        if (inFocus) {
          e.mesh.material = e.origMat;
          e.mesh.castShadow = e.origCastShadow;
          if (e.cadEdge) e.cadEdge.visible = false;
        } else {
          e.mesh.material = ghostMat;
          e.mesh.castShadow = false;
          if (e.isExterior && e.cadEdge) {
            e.cadEdge.material = ghostEdgeMat;
            e.cadEdge.visible = true;
          } else if (e.cadEdge) {
            e.cadEdge.visible = false;
          }
        }
      } else {
        e.mesh.material = e.origMat;
        e.mesh.castShadow = e.origCastShadow;
        if (e.cadEdge) e.cadEdge.visible = false;
      }
    }

    if (xrayFlowGroup) xrayFlowGroup.visible = xrayMode;
    const boostPivot = xrayMode || explodeMode || activeSubsystem === "servo";
    if (pivotRodMat) pivotRodMat.opacity = boostPivot ? 0.92 : 0.48;
    if (pivotRingMat) pivotRingMat.opacity = boostPivot ? 0.95 : 0.55;
  }

  function registerExplodeAssembly(group, offset, anchor) {
    explodeAssemblies.push({ group, offset, anchor });
    return group;
  }

  function createServoDegreeArcTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const ctx = c.getContext("2d");
    const cx = 256, cy = 256;
    ctx.clearRect(0, 0, 512, 512);

    const aStart = Math.PI / 2 - 0.92; // Kanan (Residu 180°)
    const aEnd   = Math.PI / 2 + 0.92; // Kiri (Organik 0°)

    // Pita protractor semi-transparan gelap agar skala tajam di siang hari
    ctx.beginPath();
    ctx.arc(cx, cy, 222, aStart, aEnd, false);
    ctx.arc(cx, cy, 114, aEnd, aStart, true);
    ctx.closePath();
    ctx.fillStyle = "rgba(6, 20, 30, 0.56)";
    ctx.fill();

    // Busur konsentris CAD cyan
    [114, 152, 192, 222].forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, aStart, aEnd, false);
      ctx.strokeStyle = idx === 3 ? "rgba(56, 189, 248, 0.85)" : "rgba(125, 211, 252, 0.34)";
      ctx.lineWidth = idx === 3 ? 3.5 : 1.8;
      ctx.stroke();
    });

    // Garis radial tick per 10° (dari 0° kiri ke 180° kanan)
    for (let deg = 0; deg <= 180; deg += 10) {
      const norm = (deg - 90) / 90; // -1 (kiri 0°) .. 0 (tengah 90°) .. +1 (kanan 180°)
      const ang = Math.PI / 2 - norm * 0.68;
      const isMajor = deg === 0 || deg === 90 || deg === 180;
      const isMid = deg % 30 === 0;
      const rIn = isMajor ? 116 : isMid ? 132 : 142;
      const rOut = isMajor ? 168 : isMid ? 160 : 154;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
      ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
      ctx.strokeStyle = deg === 0 ? "#34d399" : deg === 90 ? "#38bdf8" : deg === 180 ? "#f07167" : "rgba(186, 230, 253, 0.55)";
      ctx.lineWidth = isMajor ? 5 : isMid ? 2.5 : 1.4;
      ctx.stroke();
    }

    // Label derajat & kategori pada 0°, 90°, 180°
    const marks = [
      { ang: Math.PI / 2 + 0.68, deg: "0°",   tag: "ORG", col: "#34d399" },
      { ang: Math.PI / 2,        deg: "90°",  tag: "NON", col: "#38bdf8" },
      { ang: Math.PI / 2 - 0.68, deg: "180°", tag: "RES", col: "#f07167" }
    ];
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    marks.forEach(m => {
      const lx = cx + Math.cos(m.ang) * 194;
      const ly = cy + Math.sin(m.ang) * 194;
      ctx.fillStyle = "rgba(6, 18, 26, 0.86)";
      roundRectPath(ctx, lx - 34, ly - 20, 68, 40, 10);
      ctx.fill();
      ctx.strokeStyle = m.col;
      ctx.lineWidth = 2.6;
      roundRectPath(ctx, lx - 34, ly - 20, 68, 40, 10);
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 18px 'Fredoka', monospace";
      ctx.fillText(m.deg, lx, ly - 6);
      ctx.fillStyle = m.col;
      ctx.font = "700 13px 'Fredoka', sans-serif";
      ctx.fillText(m.tag, lx, ly + 11);
    });

    const tex = asSRGB(new THREE.CanvasTexture(c));
    tex.anisotropy = 8;
    return tex;
  }

  function createToothedGearMesh(radius, thickness, teethCount, bodyMat, toothMat) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.84, radius * 0.84, thickness, 20), bodyMat);
    core.rotation.x = Math.PI / 2;
    g.add(core);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.34, radius * 0.34, thickness + 0.04, 16), toothMat);
    hub.rotation.x = Math.PI / 2;
    g.add(hub);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.58, thickness * 0.18, 8, 20), toothMat);
    g.add(rim);

    const toothW = (2 * Math.PI * radius) / (teethCount * 2.15);
    const toothH = radius * 0.24;
    const toothGeo = new THREE.BoxGeometry(toothW, toothH, thickness * 0.92);
    for (let i = 0; i < teethCount; i++) {
      const a = (i / teethCount) * Math.PI * 2;
      const tMesh = new THREE.Mesh(toothGeo, toothMat);
      tMesh.position.set(Math.cos(a) * (radius * 0.88), Math.sin(a) * (radius * 0.88), 0);
      tMesh.rotation.z = a - Math.PI / 2;
      g.add(tMesh);
    }
    return g;
  }

  function createEsp32RfShieldTexture() {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, "#d4dde6");
    grad.addColorStop(0.5, "#9aa7b5");
    grad.addColorStop(1, "#cfd8e3");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = "rgba(30, 41, 59, 0.55)";
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 236, 236);

    // Ikon gelombang WiFi kecil
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(128, 82, 12 + i * 11, -Math.PI * 0.78, -Math.PI * 0.22);
      ctx.stroke();
    }
    ctx.fillStyle = "#1e293b";
    ctx.beginPath(); ctx.arc(128, 86, 4.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 20px monospace";
    ctx.fillText("ESPRESSIF", 128, 114);
    ctx.font = "700 28px monospace";
    ctx.fillText("ESP32-WROOM", 128, 152, 224);
    ctx.fillStyle = "#334155";
    ctx.font = "700 17px monospace";
    ctx.fillText("32D · WiFi/BLE", 128, 186);
    ctx.font = "600 15px monospace";
    ctx.fillText("MQTT · PWM · 3×SR04", 128, 218, 224);

    const tex = asSRGB(new THREE.CanvasTexture(c));
    tex.anisotropy = 8;
    return tex;
  }

  function createEsp32PcbTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 320;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#0b2d26";
    ctx.fillRect(0, 0, 512, 320);

    // Garis border silkscreen & jalur tembaga halus
    ctx.strokeStyle = "rgba(52, 211, 153, 0.22)";
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, 496, 304);

    // Jalur PCB meander antena WiFi 2.4GHz di ujung kiri
    ctx.strokeStyle = "#eab308";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(24, 240); ctx.lineTo(24, 78); ctx.lineTo(46, 78); ctx.lineTo(46, 210);
    ctx.lineTo(68, 210); ctx.lineTo(68, 78); ctx.lineTo(90, 78); ctx.lineTo(90, 232);
    ctx.stroke();

    // Trace tembaga dekoratif
    ctx.strokeStyle = "rgba(56, 189, 248, 0.32)";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) {
      const y = 66 + i * 36;
      ctx.beginPath(); ctx.moveTo(310, y); ctx.lineTo(420, y); ctx.lineTo(436, y + 10); ctx.stroke();
    }

    // Pad emas baris pin atas & bawah
    ctx.fillStyle = "#eab308";
    for (let i = 0; i < 14; i++) {
      const px = 48 + i * 30;
      ctx.beginPath(); ctx.arc(px, 26, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px, 294, 6, 0, Math.PI * 2); ctx.fill();
    }

    // Silkscreen label
    ctx.fillStyle = "#e2f4fa";
    ctx.font = "700 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("SMARTWASTE IOT v2", 316, 62);
    ctx.fillStyle = "#86efac";
    ctx.font = "700 14px monospace";
    ctx.fillText("PWR", 380, 102);
    ctx.fillStyle = "#7dd3fc";
    ctx.fillText("TX/MQTT", 365, 224);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 13px monospace";
    ctx.fillText("3V3 GND D13 D12 D14 D27 D26 D25", 42, 46);
    ctx.fillText("VIN GND D15 D02 D04 RX2 TX2 D18", 42, 276);

    const tex = asSRGB(new THREE.CanvasTexture(c));
    tex.anisotropy = 8;
    return tex;
  }

  function createEsp32BoardGroup() {
    const g = new THREE.Group();
    const W = 0.72, H = 0.44, T = 0.036;

    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0b2d26, roughness: 0.72, metalness: 0.14 });
    const pcbBody = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), pcbMat);
    g.add(pcbBody);

    const pcbFace = new THREE.Mesh(
      new THREE.PlaneGeometry(W - 0.008, H - 0.008),
      new THREE.MeshBasicMaterial({ map: createEsp32PcbTexture() })
    );
    pcbFace.position.z = T / 2 + 0.002;
    g.add(pcbFace);

    // Metallic RF Shield dengan CanvasTexture "ESP32-WROOM"
    const rfSideMat = new THREE.MeshStandardMaterial({ color: 0xb8c4d0, roughness: 0.25, metalness: 0.88 });
    const rfTopMat = new THREE.MeshStandardMaterial({ map: createEsp32RfShieldTexture(), roughness: 0.28, metalness: 0.72 });
    const rfShield = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.26, 0.044),
      [rfSideMat, rfSideMat, rfSideMat, rfSideMat, rfTopMat, rfSideMat]
    );
    rfShield.position.set(-0.07, 0.0, T / 2 + 0.022);
    g.add(rfShield);

    // Header Pin Emas (2 baris x 14 pin)
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5b942, roughness: 0.22, metalness: 0.92 });
    const headerBlockMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });
    [-0.188, 0.188].forEach(py => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.032, 0.026), headerBlockMat);
      rail.position.set(-0.01, py, T / 2 + 0.013);
      g.add(rail);
      for (let i = 0; i < 14; i++) {
        const px = -0.275 + i * 0.041;
        const pin = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.056), goldMat);
        pin.position.set(px, py, T / 2 + 0.028);
        g.add(pin);
      }
    });

    // Port USB-C / Micro-USB metalik di sisi kanan
    const usbMat = new THREE.MeshStandardMaterial({ color: 0xdbe5ef, roughness: 0.22, metalness: 0.92 });
    const usbPort = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.125, 0.048), usbMat);
    usbPort.position.set(W / 2 - 0.02, 0, T / 2 + 0.022);
    const usbSlot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.085, 0.024), headerBlockMat);
    usbSlot.position.set(W / 2 + 0.018, 0, T / 2 + 0.022);
    g.add(usbPort, usbSlot);

    // Tombol mikro EN & BOOT + kapasitor SMD
    const btnSilver = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.8 });
    [-0.085, 0.085].forEach(by => {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.032, 0.022), btnSilver);
      sw.position.set(0.265, by, T / 2 + 0.012);
      g.add(sw);
    });

    // 4 Standoff kuningan penopang PCB di dinding belakang
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a017, roughness: 0.35, metalness: 0.85 });
    [[-0.31, -0.17], [0.31, -0.17], [-0.31, 0.17], [0.31, 0.17]].forEach(([sx, sy]) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 8), brassMat);
      st.rotation.x = Math.PI / 2;
      st.position.set(sx, sy, -T / 2 - 0.032);
      g.add(st);
    });

    // Green Power LED (steady)
    const pwrLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.018, 0.016),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 2.0 })
    );
    pwrLed.position.set(0.185, 0.082, T / 2 + 0.01);
    const pwrHalo = new THREE.Mesh(
      new THREE.CircleGeometry(0.038, 12),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    pwrHalo.position.set(0.185, 0.082, T / 2 + 0.022);
    g.add(pwrLed, pwrHalo);

    // Blinking Cyan TX/MQTT LED
    esp32TxLedMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.8 });
    const txLed = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.018, 0.016), esp32TxLedMat);
    txLed.position.set(0.185, -0.082, T / 2 + 0.01);
    esp32TxHaloMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const txHalo = new THREE.Mesh(new THREE.CircleGeometry(0.044, 12), esp32TxHaloMat);
    txHalo.position.set(0.185, -0.082, T / 2 + 0.022);
    g.add(txLed, txHalo);

    // Hitbox interaktif untuk tooltip hover ESP32-WROOM
    const espHit = registerInteractive(
      new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, H + 0.08, 0.14), new THREE.MeshBasicMaterial({ visible: false })),
      {
        kind: "hardware",
        action: "inspect:esp32",
        title: "ESP32-WROOM-32 · IOT CONTROLLER",
        accent: "#38bdf8",
        desc: "Mikrokontroler internal pengendali gerbang pemilah servo PWM, pembacaan 3× sensor ultrasonik HC-SR04, dan sinkronisasi 2 arah MQTT HiveMQ.",
        specs: [
          ["Modul RF", "ESP32-WROOM-32D (WiFi/BLE)"],
          ["Aktuator", "Servo PWM 0° / 90° / 180°"],
          ["Sensor", "3× HC-SR04 Ultrasonic"],
          ["Telemetry", "MQTT WSS · HiveMQ Bridge"]
        ]
      }
    );
    espHit.position.z = 0.03;
    g.add(espHit);

    return g;
  }

  function addManhattanTrace(parent, pointsArr, colorHex, radius, speed, phase) {
    const pts = pointsArr.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    const traceMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const nodeGeo = new THREE.SphereGeometry(radius * 2.1, 8, 8);
    const segLens = [];
    let totalLen = 0;

    for (let i = 0; i < pts.length; i++) {
      const node = new THREE.Mesh(nodeGeo, traceMat);
      node.position.copy(pts[i]);
      parent.add(node);

      if (i < pts.length - 1) {
        const a = pts[i], b = pts[i + 1];
        const dir = new THREE.Vector3().subVectors(b, a);
        const len = dir.length();
        segLens.push(len);
        totalLen += len;
        if (len > 0.001) {
          const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 6), traceMat);
          cyl.position.copy(a).addScaledVector(dir, 0.5);
          cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          parent.add(cyl);
        }
      }
    }

    const dotMesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 3.1, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })
    );
    const dotHalo = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 5.2, 10, 8),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    dotMesh.add(dotHalo);
    dotMesh.position.copy(pts[0]);
    parent.add(dotMesh);

    xraySignalTraces.push({ points: pts, segLens, totalLen: Math.max(0.01, totalLen), dotMesh, speed, phase });
  }

  function buildXRayFlowOverlay(parentCab) {
    xrayFlowGroup = new THREE.Group();
    xrayFlowGroup.visible = false;

    // A. Mechanical Flow Paths: 3 glowing spline TubeGeometry dari 1-lubang atas kiri -> bilik laser -> servo tengah -> 3 pull-out bins
    const pathDefs = {
      organik: [
        [-1.04, 3.16, -0.24],
        [SCAN_X, SCAN_Y, SCAN_Z],
        [-0.36, 2.30, -0.10],
        [0, SERVO_Y, -0.05],
        [-0.58, 1.84, 0.0],
        [-0.88, 1.48, 0.05],
        [-0.88, 0.72, 0.05]
      ],
      anorganik: [
        [-1.04, 3.16, -0.24],
        [SCAN_X, SCAN_Y, SCAN_Z],
        [-0.36, 2.30, -0.10],
        [0, SERVO_Y, -0.05],
        [0, 1.54, 0.05],
        [0, 0.72, 0.05]
      ],
      residu: [
        [-1.04, 3.16, -0.24],
        [SCAN_X, SCAN_Y, SCAN_Z],
        [-0.36, 2.30, -0.10],
        [0, SERVO_Y, -0.05],
        [0.58, 1.84, 0.0],
        [0.88, 1.48, 0.05],
        [0.88, 0.72, 0.05]
      ]
    };

    BIN_ORDER.forEach((key, idx) => {
      const meta = BIN_META[key];
      const curve = new THREE.CatmullRomCurve3(pathDefs[key].map(p => new THREE.Vector3(p[0], p[1], p[2])));
      const tubeMat = new THREE.MeshBasicMaterial({
        color: meta.accentHex,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const tubeMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.024, 8, false), tubeMat);
      xrayFlowGroup.add(tubeMesh);

      const beads = [];
      for (let b = 0; b < 3; b++) {
        const bead = new THREE.Mesh(
          new THREE.SphereGeometry(0.052, 10, 8),
          new THREE.MeshBasicMaterial({ color: meta.accentHex, transparent: true, opacity: 0.92 })
        );
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 10, 8),
          new THREE.MeshBasicMaterial({ color: meta.accentHex, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        bead.add(halo);
        xrayFlowGroup.add(bead);
        beads.push({ mesh: bead, offset: (b / 3) + idx * 0.11 });
      }
      xrayFlowPaths[key] = { curve, tubeMat, beads };
    });

    // B. Electronic & Sensor Traces (90°-routed PCB circuit traces: Built-in AI Camera -> ESP32 -> Servo & 3x HC-SR04)
    // 1) Built-in AI Camera Lens -> ESP32 Vision Input (hijau neon)
    addManhattanTrace(xrayFlowGroup, [
      [-1.11, 2.82, 0.62],
      [-1.11, 2.82, -0.56],
      [0.86, 2.82, -0.56],
      [0.86, 2.56, -0.56]
    ], 0x4ade80, 0.013, 0.38, 0.0);

    // 2) ESP32 -> Servo Motor PWM Control (amber emas)
    addManhattanTrace(xrayFlowGroup, [
      [0.50, SERVO_Y, -0.56],
      [0.0, SERVO_Y, -0.56],
      [0.0, SERVO_Y, -0.32]
    ], 0xfbbf24, 0.014, 0.48, 0.25);

    // 3) ESP32 -> 3× HC-SR04 Ultrasonic Sensor Bus (cyan elektrik)
    const srY = 1.66;
    const srZ = -0.52;
    addManhattanTrace(xrayFlowGroup, [
      [0.86, 2.12, -0.56],
      [0.86, 1.78, srZ],
      [-0.88, 1.78, srZ],
      [-0.88, srY, srZ]
    ], 0x22d3ee, 0.012, 0.34, 0.1);

    addManhattanTrace(xrayFlowGroup, [
      [0.86, 2.12, -0.56],
      [0.86, 1.78, srZ],
      [0.0, 1.78, srZ],
      [0.0, srY, srZ]
    ], 0x22d3ee, 0.012, 0.44, 0.42);

    addManhattanTrace(xrayFlowGroup, [
      [0.86, 2.12, -0.56],
      [0.86, 1.78, srZ],
      [0.88, 1.78, srZ],
      [0.88, srY, srZ]
    ], 0x22d3ee, 0.012, 0.38, 0.72);

    disableRaycastDeep(xrayFlowGroup);
    parentCab.add(xrayFlowGroup);
  }

  function buildExplodeGuides(parentCab) {
    explodeGuideGroup = new THREE.Group();
    explodeGuideGroup.visible = false;

    explodeGuideMat = new THREE.LineDashedMaterial({
      color: 0x38bdf8,
      dashSize: 0.12,
      gapSize: 0.08,
      transparent: true,
      opacity: 0.0
    });
    explodeDotMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.0
    });
    const dotGeo = new THREE.SphereGeometry(0.036, 8, 8);

    explodeAssemblies.forEach(item => {
      const [ax, ay, az] = item.anchor;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute([ax, ay, az, ax, ay, az], 3));
      const line = new THREE.Line(geo, explodeGuideMat);
      line.computeLineDistances();
      const dotStart = new THREE.Mesh(dotGeo, explodeDotMat);
      dotStart.position.set(ax, ay, az);
      const dotEnd = new THREE.Mesh(dotGeo, explodeDotMat);
      dotEnd.position.set(ax, ay, az);
      explodeGuideGroup.add(line, dotStart, dotEnd);
      explodeGuides.push({ line, dotEnd, anchor: item.anchor, offset: item.offset });
    });

    disableRaycastDeep(explodeGuideGroup);
    parentCab.add(explodeGuideGroup);
  }

  function applyXRayMode(active) {
    xrayMode = !!active;
    refreshStationVisualState();
  }

  function updateExplodedPositions(e) {
    for (let i = 0; i < explodeAssemblies.length; i++) {
      const a = explodeAssemblies[i];
      a.group.position.set(a.offset[0] * e, a.offset[1] * e, a.offset[2] * e);
    }
    if (explodeGuideGroup) {
      const show = e > 0.01;
      explodeGuideGroup.visible = show;
      if (show) {
        explodeGuideMat.opacity = e * 0.62;
        explodeDotMat.opacity = e * 0.85;
        for (let i = 0; i < explodeGuides.length; i++) {
          const g = explodeGuides[i];
          const ex = g.anchor[0] + g.offset[0] * e;
          const ey = g.anchor[1] + g.offset[1] * e;
          const ez = g.anchor[2] + g.offset[2] * e;
          const posAttr = g.line.geometry.attributes.position;
          posAttr.setXYZ(1, ex, ey, ez);
          posAttr.needsUpdate = true;
          g.line.computeLineDistances();
          g.dotEnd.position.set(ex, ey, ez);
        }
      }
    }
  }

  // ==========================================================================
  // Konstruksi Smart Sorting Bin Terpadu (Mengikuti Desain Kiosk Referensi):
  // - Atap: Panel Surya Monocrystalline (kanan) + 1 Lubang Masuk Berengsel (kiri)
  // - Fascia Miring 4 Panel: Lensa Kamera AI & Mini LCD Biru | ORGANIK | NONORGANIK | RESIDU (+ 3 LED)
  // - Fasad Depan Silver Satin + Emblem Eco Shield + Label SMART SORTING BIN · SW-03
  // - 3 Laci Tarik Warna-Warni (Hijau/Biru/Merah) di Rel Stainless + Jendela Tumpukan 18 Item 3D
  // - Inti Internal: Bilik Laser Segmentasi -> Servo 3-Arah (16T/10T + Degree Arc) -> ESP32-WROOM -> 3× HC-SR04
  // ==========================================================================
  function createUnifiedSmartWasteMachine() {
    const { powderBump, powderRough, brushedBump, brushedRough } = getPbrMaps();

    // Palet Material PBR Industrial Kiosk (Deep Satin Charcoal + Brushed Silver + Optical Clearcoat Glass)
    const charcoalMat = new THREE.MeshStandardMaterial({
      color: 0x1a1e26, roughness: 0.44, bumpMap: powderBump, bumpScale: 0.008, metalness: 0.28, envMapIntensity: 0.55
    });
    const graphiteMat = new THREE.MeshStandardMaterial({
      color: 0x141820, roughness: 0.42, metalness: 0.46, bumpMap: powderBump, bumpScale: 0.006, envMapIntensity: 0.72
    });
    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xd8dce2, roughness: 0.34, metalness: 0.44, bumpMap: brushedBump, bumpScale: 0.006, envMapIntensity: 1.15
    });
    const whiteMat = new THREE.MeshStandardMaterial({
      color: 0xf2f4f7, roughness: 1.0, roughnessMap: powderRough, bumpMap: powderBump, bumpScale: 0.006, metalness: 0.08, envMapIntensity: 0.95
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xdce4ee, roughness: 1.0, roughnessMap: brushedRough, bumpMap: brushedBump, bumpScale: 0.007, metalness: 0.88, envMapIntensity: 1.4
    });
    const cobaltMat = new THREE.MeshStandardMaterial({
      color: 0x1b82f6, roughness: 0.28, metalness: 0.65, bumpMap: brushedBump, bumpScale: 0.005, envMapIntensity: 1.35
    });
    const orangeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316, roughness: 0.34, metalness: 0.24, envMapIntensity: 0.95
    });
    const darkLiner = new THREE.MeshStandardMaterial({ color: 0x0b1017, roughness: 0.84, metalness: 0.14 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6f5ff, transparent: true, opacity: 0.16, roughness: 0.06, metalness: 0.06,
      clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.7, depthWrite: false
    });
    const tintedWinMat = new THREE.MeshPhysicalMaterial({
      color: 0x111827, transparent: true, opacity: 0.22, roughness: 0.06, metalness: 0.08,
      clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.6, depthWrite: false
    });

    function addBoltInstances(parent, positions, rotAxis) {
      if (!positions.length) return;
      const boltGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.018, 6);
      if (rotAxis === "x") boltGeo.rotateZ(Math.PI / 2);
      else if (rotAxis === "z") boltGeo.rotateX(Math.PI / 2);
      const im = new THREE.InstancedMesh(boltGeo, steelMat, positions.length);
      const dummy = new THREE.Object3D();
      positions.forEach((p, idx) => {
        dummy.position.set(p[0], p[1], p[2]);
        dummy.updateMatrix();
        im.setMatrixAt(idx, dummy.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
      im.raycast = () => {};
      parent.add(im);
      return im;
    }

    // 1. KABINET KIOSK UTAMA (Berdiri langsung di atas plinth kompak & rel stainless tanpa konsol tombol lantai!)
    const cabGroup = new THREE.Group();
    cabGroup.position.set(0, 0, 0);
    cabGroupRef = cabGroup;

    // Plinth Industri Kompak + 4 Kaki Karet Perata
    const plinth = registerExteriorCasing(
      new THREE.Mesh(createRoundedSlab(CAB_W + 0.08, 0.08, CAB_D + 0.06, 0.12, 0.015), graphiteMat)
    );
    plinth.position.set(0, 0.04, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    cabGroup.add(plinth);
    tagSubsystemTree(plinth, "exterior");

    const innerFloor = registerExteriorCasing(
      new THREE.Mesh(new THREE.BoxGeometry(CAB_W - 0.24, 0.03, CAB_D - 0.18), darkLiner)
    );
    innerFloor.position.set(0, 0.085, 0);
    cabGroup.add(innerFloor);
    tagSubsystemTree(innerFloor, "exterior");

    // Baki Rel Stainless Slide-Out (meluncur maju bersama 3 laci warna!)
    drawerTrayRef = new THREE.Group();
    const trayPlate = new THREE.Mesh(createRoundedSlab(2.74, 0.036, 1.84, 0.06, 0.008), steelMat);
    trayPlate.position.set(0, 0.102, 0.04);
    trayPlate.receiveShadow = true;
    trayPlate.castShadow = true;
    drawerTrayRef.add(trayPlate);
    [-1.31, -0.44, 0.44, 1.31].forEach(rx => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.028, 1.80), graphiteMat);
      rail.position.set(rx, 0.125, 0.04);
      drawerTrayRef.add(rail);
    });
    const trayFrontLip = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.045, 0.03), steelMat);
    trayFrontLip.position.set(0, 0.11, 0.96);
    drawerTrayRef.add(trayFrontLip);
    tagSubsystemTree(drawerTrayRef, "bins");
    cabGroup.add(drawerTrayRef);

    // Dinding Samping Kiri & Kanan (Profil Chamfer 5-Titik Charcoal Anodized + Stencil SW-03 + Louver + Baut Hex)
    const sideGeo = createChamferedSideGeo(0.12);
    const stencilTexL = createSideStencilTexture("L-BAY");
    const stencilTexR = createSideStencilTexture("R-BAY");

    const assySideL = registerExplodeAssembly(new THREE.Group(), [-1.25, 0, 0], [-CAB_W / 2 + 0.06, 1.55, 0]);
    const sideL = registerExteriorCasing(new THREE.Mesh(sideGeo, charcoalMat));
    sideL.position.set(-CAB_W / 2 + 0.06, 0, 0);
    sideL.castShadow = true; sideL.receiveShadow = true;
    const decalL = new THREE.Mesh(
      new THREE.PlaneGeometry(1.48, 2.05),
      new THREE.MeshBasicMaterial({ map: stencilTexL, transparent: true, opacity: 0.72, depthWrite: false })
    );
    decalL.rotation.y = -Math.PI / 2;
    decalL.position.set(-CAB_W / 2 - 0.018, 1.32, -0.05);
    assySideL.add(sideL, decalL);
    for (let lv = 0; lv < 5; lv++) {
      const sl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.032, 0.56), graphiteMat);
      sl.position.set(-CAB_W / 2 - 0.014, 2.38 - lv * 0.065, -0.42);
      sl.rotation.z = -0.35;
      assySideL.add(sl);
    }
    addBoltInstances(assySideL, [
      [-CAB_W / 2 - 0.015, 0.24, -0.82], [-CAB_W / 2 - 0.015, 0.24, 0.82],
      [-CAB_W / 2 - 0.015, 2.28, -0.82], [-CAB_W / 2 - 0.015, 2.28, 0.82],
      [-CAB_W / 2 - 0.015, 2.92, -0.82], [-CAB_W / 2 - 0.015, 2.92, 0.34]
    ], "x");
    tagSubsystemTree(assySideL, "exterior");
    cabGroup.add(assySideL);

    const assySideR = registerExplodeAssembly(new THREE.Group(), [1.25, 0, 0], [CAB_W / 2 - 0.06, 1.55, 0]);
    const sideR = registerExteriorCasing(new THREE.Mesh(sideGeo, charcoalMat));
    sideR.position.set(CAB_W / 2 - 0.06, 0, 0);
    sideR.castShadow = true; sideR.receiveShadow = true;
    const decalR = new THREE.Mesh(
      new THREE.PlaneGeometry(1.48, 2.05),
      new THREE.MeshBasicMaterial({ map: stencilTexR, transparent: true, opacity: 0.72, depthWrite: false })
    );
    decalR.rotation.y = Math.PI / 2;
    decalR.position.set(CAB_W / 2 + 0.018, 1.32, -0.05);
    assySideR.add(sideR, decalR);
    for (let lv = 0; lv < 5; lv++) {
      const sr = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.032, 0.56), graphiteMat);
      sr.position.set(CAB_W / 2 + 0.014, 2.38 - lv * 0.065, -0.42);
      sr.rotation.z = 0.35;
      assySideR.add(sr);
    }
    addBoltInstances(assySideR, [
      [CAB_W / 2 + 0.015, 0.24, -0.82], [CAB_W / 2 + 0.015, 0.24, 0.82],
      [CAB_W / 2 + 0.015, 2.28, -0.82], [CAB_W / 2 + 0.015, 2.28, 0.82],
      [CAB_W / 2 + 0.015, 2.92, -0.82], [CAB_W / 2 + 0.015, 2.92, 0.34]
    ], "x");
    tagSubsystemTree(assySideR, "exterior");
    cabGroup.add(assySideR);

    // Dinding Belakang Charcoal + Kisi Ventilasi Pendingin ESP32 & Servo
    const assyBack = registerExplodeAssembly(new THREE.Group(), [0, 0, -1.25], [0, 1.58, -CAB_D / 2 + 0.05]);
    const backWall = registerExteriorCasing(new THREE.Mesh(new THREE.BoxGeometry(CAB_W - 0.08, CAB_H - 0.08, 0.10), charcoalMat));
    backWall.position.set(0, 1.58, -CAB_D / 2 + 0.05);
    backWall.castShadow = true; backWall.receiveShadow = true;
    const innerBack = registerExteriorCasing(new THREE.Mesh(new THREE.PlaneGeometry(CAB_W - 0.26, CAB_H - 0.22), darkLiner));
    innerBack.position.set(0, 1.58, -CAB_D / 2 + 0.11);
    const rearVentFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.68, 0.04), graphiteMat);
    rearVentFrame.position.set(0.25, 2.24, -CAB_D / 2 - 0.01);
    assyBack.add(backWall, innerBack, rearVentFrame);
    for (let lv = 0; lv < 7; lv++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.038, 0.055), graphiteMat);
      slat.position.set(0.25, 1.98 + lv * 0.085, -CAB_D / 2 - 0.024);
      slat.rotation.x = 0.42;
      assyBack.add(slat);
    }
    const backCobaltStrip = new THREE.Mesh(new THREE.BoxGeometry(CAB_W - 0.36, 0.055, 0.032), cobaltMat);
    backCobaltStrip.position.set(0, 0.36, -CAB_D / 2 - 0.012);
    assyBack.add(backCobaltStrip);
    tagSubsystemTree(assyBack, "exterior");
    cabGroup.add(assyBack);

    // 2. FASAD DEPAN SATIN SILVER-GRAY (#D8DCE2) + EMBLEM ECO SHIELD + LABEL SMART SORTING BIN · SW-03
    const assyFront = registerExplodeAssembly(new THREE.Group(), [0, 0.62, 1.05], [0, 1.85, CAB_D / 2 - 0.02]);
    // Panel atas silver (di atas bukaan laci tarik)
    const frontUpperSilver = registerExteriorCasing(new THREE.Mesh(new THREE.BoxGeometry(CAB_W - 0.20, 0.84, 0.075), silverMat));
    frontUpperSilver.position.set(0, 2.00, CAB_D / 2 - 0.035);
    frontUpperSilver.castShadow = true; frontUpperSilver.receiveShadow = true;
    // Pilar samping silver tipis mengapit bukaan 3 laci tarik (x = -1.34..+1.34, y = 0.10..1.58)
    [-1.43, 1.43].forEach(px => {
      const pillar = registerExteriorCasing(new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.50, 0.075), silverMat));
      pillar.position.set(px, 0.83, CAB_D / 2 - 0.035);
      pillar.castShadow = true; pillar.receiveShadow = true;
      assyFront.add(pillar);
    });
    // Bibir aluminium presisi tepat di atas bukaan laci
    const bayLip = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.04, 0.09), graphiteMat);
    bayLip.position.set(0, 1.59, CAB_D / 2 - 0.035);
    // Emblem Perisai Hijau Eco + Label SMART SORTING BIN · SW-03
    const frontEmblem = new THREE.Mesh(
      new THREE.PlaneGeometry(2.34, 0.82),
      new THREE.MeshBasicMaterial({ map: createFrontEmblemTexture(), transparent: true, depthWrite: false })
    );
    frontEmblem.position.set(0, 2.00, CAB_D / 2 + 0.008);
    assyFront.add(frontUpperSilver, bayLip, frontEmblem);
    addBoltInstances(assyFront, [
      [-1.42, 2.34, CAB_D / 2 + 0.006], [1.42, 2.34, CAB_D / 2 + 0.006],
      [-1.42, 1.66, CAB_D / 2 + 0.006], [1.42, 1.66, CAB_D / 2 + 0.006],
      [-1.43, 0.22, CAB_D / 2 + 0.006], [1.43, 0.22, CAB_D / 2 + 0.006]
    ], "z");
    tagSubsystemTree(assyFront, "exterior");
    cabGroup.add(assyFront);

    // 3. ATAP PANEL SURYA MONOCRYSTALLINE (KANAN) + 1 LUBANG MASUK BERENGSEL (KIRI)
    const assyRoof = registerExplodeAssembly(new THREE.Group(), [0, 1.28, -0.15], [0, CAB_H, -0.27]);
    // Dek atap kanan (bawah panel surya) + bingkai belakang & depan mengelilingi lubang masuk kiri
    const roofRightDeck = registerExteriorCasing(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 1.44), charcoalMat));
    roofRightDeck.position.set(0.45, CAB_H - 0.04, -0.27);
    roofRightDeck.castShadow = true; roofRightDeck.receiveShadow = true;
    const roofLeftBack = registerExteriorCasing(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.16), charcoalMat));
    roofLeftBack.position.set(-1.06, CAB_H - 0.04, -0.91);
    const roofLeftFront = registerExteriorCasing(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.16), charcoalMat));
    roofLeftFront.position.set(-1.06, CAB_H - 0.04, 0.37);
    assyRoof.add(roofRightDeck, roofLeftBack, roofLeftFront);

    // Panel Surya Monocrystalline (Indigo-Blue Silicon Grid + Bezel Aluminium + Kaca Clearcoat)
    const solarGroup = new THREE.Group();
    solarGroup.position.set(0.44, CAB_H + 0.04, -0.27);
    solarGroup.rotation.x = 0.035;
    const solarFrame = new THREE.Mesh(createRoundedSlab(2.08, 0.06, 1.28, 0.05, 0.012), steelMat);
    solarFrame.castShadow = true;
    const solarCells = registerInteractive(
      new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.16), new THREE.MeshStandardMaterial({
        map: createSolarPanelTexture(), roughness: 0.22, metalness: 0.35, envMapIntensity: 1.1
      })),
      {
        kind: "hardware",
        action: "inspect:solar",
        title: "SOLAR POWER ARRAY · 60W MONO",
        accent: "#2563eb",
        desc: "Panel surya monokristalin berbingkai aluminium mengisi baterai internal 12V untuk menyuplai ESP32-WROOM, servo pemilah, dan 3× sensor ultrasonik secara mandiri.",
        specs: [
          ["Tipe Sel", "Monocrystalline Silicon 6×4"],
          ["Daya Puncak", "60W · 18V MPPT Charger"],
          ["Proteksi", "Tempered Clearcoat Glass"]
        ]
      }
    );
    solarCells.rotation.x = -Math.PI / 2;
    solarCells.position.y = 0.034;
    const solarGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.16), glassMat);
    solarGlass.rotation.x = -Math.PI / 2;
    solarGlass.position.y = 0.040;
    solarGroup.add(solarFrame, solarCells, solarGlass);
    assyRoof.add(solarGroup);
    tagSubsystemTree(assyRoof, "exterior");
    cabGroup.add(assyRoof);
    registerCalloutAnchor(assyRoof, [0.44, CAB_H + 0.14, -0.27], {
      id: "solar", code: "07", title: "SOLAR POWER ARRAY", detail: "60W Monocrystalline · Off-Grid", color: "#2563EB", subsystem: "exterior"
    });

    // 1-Lubang Masuk Atas Kiri Berengsel (White/Silver Recessed Hopper + LED Rim + Pegas Heliks Oranye)
    const intakeInteract = {
      kind: "action",
      action: "intake-clicked",
      title: "1 LUBANG MASUK · AI SCANNER",
      accent: "#1b82f6",
      desc: "Satu lubang masuk tunggal untuk semua sampah. Sampah dipindai grid laser merah lalu dipilah otomatis oleh servo 0°/90°/180°."
    };
    const assyIntakeLid = registerExplodeAssembly(new THREE.Group(), [-0.25, 1.82, 0.25], [-1.04, CAB_H + 0.04, -0.27]);
    const hopperRim = registerExteriorCasing(new THREE.Mesh(createRoundedSlab(0.86, 0.055, 1.24, 0.06, 0.01), steelMat));
    hopperRim.position.set(-1.04, CAB_H + 0.02, -0.27);
    assyIntakeLid.add(hopperRim);

    intakeLidPivot = new THREE.Group();
    intakeLidPivot.position.set(-1.04, CAB_H + 0.045, -0.84);
    const lidHinge = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.68, 12), steelMat);
    lidHinge.rotation.z = Math.PI / 2;
    intakeLidPivot.add(lidHinge);
    [-0.22, 0.22].forEach(hx => {
      const coil = createHelicalSpringMesh(0.054, 0.16, 5, 0.011, orangeMat);
      coil.position.set(hx, 0, 0);
      intakeLidPivot.add(coil);
    });
    const lidSlab = registerExteriorCasing(
      registerInteractive(new THREE.Mesh(createRoundedSlab(0.76, 0.065, 1.14, 0.06, 0.012), whiteMat), intakeInteract)
    );
    lidSlab.position.set(0, 0.025, 0.57);
    lidSlab.castShadow = true;
    const lidLedRim = new THREE.Mesh(
      createRoundedSlab(0.66, 0.02, 1.02, 0.04, 0.004),
      new THREE.MeshStandardMaterial({ color: 0x1b82f6, emissive: 0x1b82f6, emissiveIntensity: 0.72 })
    );
    lidLedRim.position.set(0, 0.058, 0.57);
    const lidLatch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.065), orangeMat);
    lidLatch.position.set(0, 0.035, 1.13);
    intakeLidPivot.add(lidSlab, lidLedRim, lidLatch);
    assyIntakeLid.add(intakeLidPivot);
    tagSubsystemTree(assyIntakeLid, "intake");
    cabGroup.add(assyIntakeLid);

    // 4. FASCIA KONTROL MIRING ATAS-DEPAN (4 Panel: Lensa Kamera AI & Mini LCD Biru | ORGANIK | NONORGANIK | RESIDU)
    const fasciaTiltX = -Math.atan2(0.55, 0.66); // ~ -39.8° (mengikuti bevel miring sisi!)
    const assyFascia = registerExplodeAssembly(new THREE.Group(), [0, 0.95, 0.85], [0, 2.75, 0.715]);
    const fasciaRig = new THREE.Group();
    fasciaRig.position.set(0, 2.75, 0.715);
    fasciaRig.rotation.x = fasciaTiltX;

    const fasciaFrame = registerExteriorCasing(new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.82, 0.065), charcoalMat));
    fasciaFrame.castShadow = true;
    fasciaRig.add(fasciaFrame);

    // Panel 1 (Kiri, Silver Brushed): Lensa Kamera AI Bulat + Mini LCD Status Biru (klik -> buka popup Kamera AI!)
    const camOpenInteract = {
      kind: "action",
      action: "open-camera-popup",
      title: "AI VISION CAMERA · BUILT-IN LENS",
      accent: "#1b82f6",
      desc: "Kamera AI Teachable Machine terintegrasi di fascia depan. Klik untuk membuka panel live AI Vision Camera & Waste Segmentation."
    };
    const camTile = registerInteractive(new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.72, 0.022), silverMat), camOpenInteract);
    camTile.position.set(-1.11, 0, 0.034);
    fasciaRig.add(camTile);

    const lensPodGroup = new THREE.Group();
    lensPodGroup.position.set(-1.11, 0.11, 0.055);
    const lensOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.18, 0.05, 24), graphiteMat);
    lensOuter.rotation.x = Math.PI / 2;
    const lensBarrel = registerInteractive(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.138, 0.065, 22), steelMat), camOpenInteract);
    lensBarrel.rotation.x = Math.PI / 2; lensBarrel.position.z = 0.015;
    const lensGlass = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 16, 12),
      new THREE.MeshPhysicalMaterial({ color: 0x0b172a, roughness: 0.05, metalness: 0.75, clearcoat: 1.0, envMapIntensity: 1.8 })
    );
    lensGlass.scale.set(1, 1, 0.42); lensGlass.position.z = 0.036;
    const lensRingMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.15 });
    const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.016, 10, 24), lensRingMat);
    lensRing.position.z = 0.052;
    lensHaloSprite = createGlowSprite(0x38bdf8, 0.46, 0.46);
    lensHaloSprite.position.z = 0.075;
    lensPodGroup.add(lensOuter, lensBarrel, lensGlass, lensRing, lensHaloSprite);
    fasciaRig.add(lensPodGroup);

    // Compact Glowing Blue Mini LCD Strip tepat di bawah lensa
    camMiniLcd = createMiniLcdDisplay();
    const miniLcdBezel = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.21, 0.025), graphiteMat);
    miniLcdBezel.position.set(-1.11, -0.21, 0.046);
    const miniLcdPlane = registerInteractive(
      new THREE.Mesh(new THREE.PlaneGeometry(0.49, 0.17), new THREE.MeshBasicMaterial({ map: camMiniLcd.tex })),
      camOpenInteract
    );
    miniLcdPlane.position.set(-1.11, -0.21, 0.061);
    fasciaRig.add(miniLcdBezel, miniLcdPlane);

    camScreen = { lensRingMat };
    telScreen = null;

    // Panel 2, 3, 4 (Hijau ORGANIK | Biru NONORGANIK | Merah RESIDU) + 3 Mini Status LED per Panel!
    const fasciaSlots = [
      { key: "organik",   x: -0.37 },
      { key: "anorganik", x:  0.37 },
      { key: "residu",    x:  1.11 }
    ];
    const fasciaLedRefs = {};
    fasciaSlots.forEach(slot => {
      const meta = BIN_META[slot.key];
      const info = {
        kind: "bin",
        binKey: slot.key,
        action: `inspect:${slot.key}`,
        title: `PANEL ${meta.title}`,
        accent: meta.accentCss
      };
      const tile = registerInteractive(
        new THREE.Mesh(new THREE.PlaneGeometry(0.71, 0.72), new THREE.MeshBasicMaterial({ map: createFasciaCategoryTexture(slot.key) })),
        info
      );
      tile.position.set(slot.x, 0, 0.046);
      fasciaRig.add(tile);

      // 3 Mini Status LED 3D di bagian bawah tiap panel kategori
      const ledMats = [];
      [-0.17, 0.0, 0.17].forEach((lx, li) => {
        const col = li === 0 ? 0x22c55e : li === 1 ? 0xf59e0b : 0xef4444;
        const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: li === 0 ? 1.5 : 0.15, roughness: 0.25 });
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), m);
        dot.scale.set(1, 1, 0.55);
        dot.position.set(slot.x + lx, -0.295, 0.052);
        fasciaRig.add(dot);
        ledMats.push(m);
      });
      const ledHalo = createGlowSprite(URGENCY_LED.Aman, 0.44, 0.22);
      ledHalo.position.set(slot.x, -0.295, 0.08);
      fasciaRig.add(ledHalo);
      fasciaLedRefs[slot.key] = { ledMats, ledHalo };
    });

    assyFascia.add(fasciaRig);
    tagSubsystemTree(fasciaFrame, "exterior");
    tagSubsystemTree(camTile, "intake");
    tagSubsystemTree(lensPodGroup, "intake");
    tagSubsystemTree(miniLcdBezel, "electronics");
    tagSubsystemTree(miniLcdPlane, "electronics");
    tagSubsystemTree(assyFascia, "exterior");
    cabGroup.add(assyFascia);
    registerCalloutAnchor(assyFascia, [-1.11, 2.86, 0.72], {
      id: "cam", code: "01", title: "AI VISION LENS", detail: "Built-in Camera · ≥85% · 5-Frame", color: "#1B82F6", subsystem: "intake"
    });

    // 5. 3 TALL COLOR-CODED PULL-OUT SORTING BINS (Hijau ORGANIK | Biru NONORGANIK | Merah RESIDU) + 3× HC-SR04
    const sensorExplodeOffsets = {
      organik:   [-0.45, 0.48, -0.35],
      anorganik: [ 0.0,  0.48, -0.35],
      residu:    [ 0.45, 0.48, -0.35]
    };
    const binFanX = { organik: -0.26, anorganik: 0.0, residu: 0.26 };
    const sensorPcbMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.48, metalness: 0.2 });
    const meshCoreMat  = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
    const goldPinMat   = new THREE.MeshStandardMaterial({ color: 0xf5b942, roughness: 0.25, metalness: 0.9 });

    BIN_ORDER.forEach(key => {
      const meta = BIN_META[key];
      const cx = meta.x;
      const inspectInfo = {
        kind: "bin",
        binKey: key,
        action: `inspect:${key}`,
        title: `KOMPARTEMEN ${meta.title}`,
        accent: meta.accentCss
      };

      const binBodyMat = new THREE.MeshStandardMaterial({
        color: meta.binHex, roughness: 0.36, metalness: 0.08, bumpMap: powderBump, bumpScale: 0.004, envMapIntensity: 0.8
      });

      // Sub-Assembly Laci Tarik Warna-Warni (meluncur maju di rel stainless + menyebar halus saat Explode)
      const compAssy = new THREE.Group();
      const binOriginZ = 0.04;

      // Hitbox inspeksi mencakup seluruh bodi laci tarik
      const hitPane = registerInteractive(
        new THREE.Mesh(new THREE.BoxGeometry(COMP_W + 0.04, COMP_H + 0.04, COMP_D + 0.14), new THREE.MeshBasicMaterial({ visible: false })),
        inspectInfo
      );
      hitPane.position.set(cx, 0.14 + COMP_H / 2, binOriginZ + 0.03);
      compAssy.add(hitPane);

      // Konstruksi Bak Berongga Terbuka Atas (dinding kiri, kanan, belakang, dasar, bingkai depan + jendela inspeksi tinted!)
      const wt = 0.045;
      const bBotY = 0.13;
      const bMidY = bBotY + COMP_H / 2;

      const bFloor = new THREE.Mesh(new THREE.BoxGeometry(COMP_W, 0.04, COMP_D), binBodyMat);
      bFloor.position.set(cx, bBotY + 0.02, binOriginZ);
      bFloor.castShadow = true; bFloor.receiveShadow = true;

      const bBack = new THREE.Mesh(new THREE.BoxGeometry(COMP_W, COMP_H, wt), binBodyMat);
      bBack.position.set(cx, bMidY, binOriginZ - COMP_D / 2 + wt / 2);
      bBack.castShadow = true;

      const bLeft = new THREE.Mesh(new THREE.BoxGeometry(wt, COMP_H, COMP_D), binBodyMat);
      bLeft.position.set(cx - COMP_W / 2 + wt / 2, bMidY, binOriginZ);
      bLeft.castShadow = true;

      const bRight = new THREE.Mesh(new THREE.BoxGeometry(wt, COMP_H, COMP_D), binBodyMat);
      bRight.position.set(cx + COMP_W / 2 - wt / 2, bMidY, binOriginZ);
      bRight.castShadow = true;

      // Fasad depan laci: skirt bawah + bingkai atas/samping + Jendela Inspeksi Tinted Clearcoat!
      const fz = binOriginZ + COMP_D / 2 - wt / 2;
      const fBot = new THREE.Mesh(new THREE.BoxGeometry(COMP_W, 0.44, wt), binBodyMat);
      fBot.position.set(cx, bBotY + 0.22, fz); fBot.castShadow = true;
      const fTop = new THREE.Mesh(new THREE.BoxGeometry(COMP_W, 0.14, wt), binBodyMat);
      fTop.position.set(cx, bBotY + COMP_H - 0.07, fz);
      const fSideL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.86, wt), binBodyMat);
      fSideL.position.set(cx - COMP_W / 2 + 0.042, bBotY + 0.87, fz);
      const fSideR = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.86, wt), binBodyMat);
      fSideR.position.set(cx + COMP_W / 2 - 0.042, bBotY + 0.87, fz);
      const fWin = new THREE.Mesh(new THREE.PlaneGeometry(COMP_W - 0.16, 0.86), tintedWinMat);
      fWin.position.set(cx, bBotY + 0.87, fz + 0.018);

      // Bibir atas gelap miring khas Smart Sorting Bin (meniru uploaded_media_1!)
      const rimH = 0.055;
      const rimY = bBotY + COMP_H + rimH / 2 - 0.01;
      const rF = new THREE.Mesh(new THREE.BoxGeometry(COMP_W + 0.02, rimH, 0.06), graphiteMat); rF.position.set(cx, rimY, binOriginZ + COMP_D / 2 - 0.02);
      const rB = new THREE.Mesh(new THREE.BoxGeometry(COMP_W + 0.02, rimH, 0.06), graphiteMat); rB.position.set(cx, rimY, binOriginZ - COMP_D / 2 + 0.02);
      const rL = new THREE.Mesh(new THREE.BoxGeometry(0.06, rimH, COMP_D), graphiteMat); rL.position.set(cx - COMP_W / 2 + 0.02, rimY, binOriginZ);
      const rR = new THREE.Mesh(new THREE.BoxGeometry(0.06, rimH, COMP_D), graphiteMat); rR.position.set(cx + COMP_W / 2 - 0.02, rimY, binOriginZ);

      // Pegangan Tarik Vertikal Molded + Kantong Jari Gelap (meniru uploaded_media_1!)
      const handleRecess = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.03), graphiteMat);
      handleRecess.position.set(cx, bBotY + 0.25, fz + 0.022);
      const handleBar = new THREE.Mesh(createRoundedSlab(0.11, 0.36, 0.11, 0.035, 0.01), binBodyMat);
      handleBar.position.set(cx, bBotY + 0.25, fz + 0.075);
      handleBar.castShadow = true;
      const handleTopCap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.09), binBodyMat);
      handleTopCap.position.set(cx, bBotY + 0.42, fz + 0.045);
      const handleBotCap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.09), binBodyMat);
      handleBotCap.position.set(cx, bBotY + 0.09, fz + 0.045);

      compAssy.add(bFloor, bBack, bLeft, bRight, fBot, fTop, fSideL, fSideR, fWin, rF, rB, rL, rR, handleRecess, handleBar, handleTopCap, handleBotCap);

      // Volume indikator kapasitas semi-transparan di dalam laci
      const fillW = COMP_W - 0.14, fillD = COMP_D - 0.16;
      const fillGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(fillW, fillD, 0.05), { depth: 1, bevelEnabled: false, curveSegments: 5 });
      fillGeo.rotateX(-Math.PI / 2);
      const fillMat = new THREE.MeshStandardMaterial({
        color: meta.fillHex, emissive: meta.fillHex, emissiveIntensity: 0.22, transparent: true, opacity: 0.30, roughness: 0.18, depthWrite: false
      });
      const fillMesh = new THREE.Mesh(fillGeo, fillMat);
      fillMesh.position.set(cx, COMP_BASE_Y, binOriginZ);
      fillMesh.scale.y = 0.08;
      fillMesh.renderOrder = 2;
      compAssy.add(fillMesh);

      // Tumpukan 3D 18 Variasi Sampah Nyata di dalam laci (terlihat lewat jendela kaca depan & dari atas saat ditarik!)
      const pileGroup = new THREE.Group();
      pileGroup.position.set(cx, COMP_BASE_Y, binOriginZ);
      const pileItems = [];
      const pileLayout = [
        // Lapis 1 (bawah, 4% - 18%: langsung menampilkan keenam variasi utama!)
        { x: -0.17, z:  0.46, thr: 0.04, yFrac: 0.08, sc: 0.46 },
        { x:  0.14, z:  0.42, thr: 0.06, yFrac: 0.09, sc: 0.48 },
        { x: -0.14, z:  0.04, thr: 0.09, yFrac: 0.10, sc: 0.46 },
        { x:  0.16, z: -0.06, thr: 0.12, yFrac: 0.12, sc: 0.46 },
        { x: -0.15, z: -0.44, thr: 0.15, yFrac: 0.12, sc: 0.46 },
        { x:  0.15, z: -0.46, thr: 0.18, yFrac: 0.13, sc: 0.46 },
        // Lapis 2 (menengah, 24% - 54%)
        { x:  0.00, z:  0.48, thr: 0.24, yFrac: 0.28, sc: 0.48 },
        { x: -0.16, z:  0.22, thr: 0.30, yFrac: 0.32, sc: 0.46 },
        { x:  0.16, z:  0.18, thr: 0.36, yFrac: 0.34, sc: 0.46 },
        { x: -0.14, z: -0.22, thr: 0.42, yFrac: 0.40, sc: 0.46 },
        { x:  0.14, z: -0.26, thr: 0.48, yFrac: 0.42, sc: 0.46 },
        { x:  0.00, z:  0.02, thr: 0.54, yFrac: 0.48, sc: 0.48 },
        // Lapis 3 (atas, 60% - 88%)
        { x: -0.15, z:  0.42, thr: 0.60, yFrac: 0.60, sc: 0.46 },
        { x:  0.15, z:  0.36, thr: 0.68, yFrac: 0.66, sc: 0.46 },
        { x:  0.00, z:  0.06, thr: 0.75, yFrac: 0.68, sc: 0.48 },
        { x: -0.14, z: -0.30, thr: 0.82, yFrac: 0.76, sc: 0.46 },
        { x:  0.14, z: -0.34, thr: 0.88, yFrac: 0.82, sc: 0.46 }
      ];
      pileLayout.forEach((slot, idx) => {
        const variant = meta.variants[idx % meta.variants.length];
        const prop = createWasteMesh(key, variant.id, false);
        prop.scale.setScalar(slot.sc);
        prop.position.set(slot.x, 0.08, slot.z);
        prop.rotation.set(
          ((idx * 1.37) % 1.4) - 0.7,
          (idx * 2.13) % (Math.PI * 2),
          ((idx * 0.91) % 1.1) - 0.55
        );
        pileGroup.add(prop);
        pileItems.push({ mesh: prop, thr: slot.thr, yFrac: slot.yFrac });
      });
      compAssy.add(pileGroup);

      const fillCapMat = new THREE.MeshBasicMaterial({ color: meta.accentHex, transparent: true, opacity: 0.85 });
      const fillCap = new THREE.Mesh(createRoundedSlab(fillW - 0.02, 0.022, fillD - 0.02, 0.04, 0.004), fillCapMat);
      fillCap.position.set(cx, COMP_BASE_Y + 0.08, binOriginZ);
      compAssy.add(fillCap);

      tagSubsystemTree(compAssy, "bins");
      cabGroup.add(compAssy);

      // Sub-Assembly Sensor Ultrasonik HC-SR04 tepat di atas jalur tiap laci tarik
      const srY = 1.66;
      const srZ = -0.52;
      const sensorAssy = registerExplodeAssembly(new THREE.Group(), sensorExplodeOffsets[key], [cx, srY, srZ]);
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.036), sensorPcbMat);
      pcb.position.set(cx, srY, srZ);
      sensorAssy.add(pcb);
      [-0.10, 0.10].forEach(ox => {
        const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 14), steelMat);
        eye.rotation.x = Math.PI / 2; eye.position.set(cx + ox, srY, srZ + 0.032);
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.064, 12), meshCoreMat);
        core.rotation.x = Math.PI / 2; core.position.set(cx + ox, srY, srZ + 0.034);
        sensorAssy.add(eye, core);
      });
      const xtal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.026, 0.02), steelMat);
      xtal.position.set(cx, srY + 0.04, srZ + 0.02);
      sensorAssy.add(xtal);
      for (let p = -1.5; p <= 1.5; p += 1) {
        const pin = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.038, 0.011), goldPinMat);
        pin.position.set(cx + p * 0.03, srY - 0.078, srZ);
        sensorAssy.add(pin);
      }
      const srHit = registerInteractive(
        new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.18), new THREE.MeshBasicMaterial({ visible: false })),
        {
          kind: "hardware",
          action: `inspect:${key}`,
          title: `HC-SR04 ULTRASONIC · ${meta.title}`,
          accent: meta.accentCss,
          desc: `Sensor jarak ultrasonik 40kHz mengukur ketinggian tumpukan sampah ${meta.title.toLowerCase()} di laci tarik (tinggi efektif 30 cm).`,
          specs: [
            ["Frekuensi", "40 kHz Ultrasonic Sonar"],
            ["Kompartemen", meta.title],
            ["Output", "Jarak cm → % Isi → Decision Tree"]
          ]
        }
      );
      srHit.position.set(cx, srY, srZ + 0.03);
      sensorAssy.add(srHit);
      tagSubsystemTree(sensorAssy, "sensors");
      cabGroup.add(sensorAssy);

      // 2 Cincin Pulsa Sonar Ultrasonik HC-SR04 turun ke permukaan sampah (fillCap)
      const sonarRings = [];
      for (let r = 0; r < 2; r++) {
        const sMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8, transparent: true, opacity: 0.35, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
        });
        const sRing = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.105, 22), sMat);
        sRing.rotation.x = -Math.PI / 2;
        sRing.position.set(cx, srY - 0.10, 0);
        sRing.raycast = () => {};
        cabGroup.add(sRing);
        sonarRings.push({ mesh: sRing, mat: sMat, phaseOffset: r * 0.5 });
      }

      const fRef = fasciaLedRefs[key];
      compartments[key] = {
        key, meta, fillMesh, fillCap, fillMat, fillCapMat,
        fasciaLeds: fRef ? fRef.ledMats : [],
        ledHalo: fRef ? fRef.ledHalo : null,
        pileItems, lastItemName: "", sonarRings, compAssy, sensorAssy,
        fanX: binFanX[key],
        currentFill: 0.15, targetFill: 0.15, prevTargetFill: 0.15, urgensi: "Aman"
      };
    });

    registerCalloutAnchor(compartments.anorganik.compAssy, [0, 0.92, 0.92], {
      id: "bins", code: "06", title: "3 PULL-OUT SORTING BINS", detail: "18 Variasi Sampah · Rail Tray", color: "#10B981", subsystem: "bins"
    });
    registerCalloutAnchor(compartments.organik.sensorAssy, [-0.88, 1.66, -0.40], {
      id: "sensors", code: "05", title: "HC-SR04 SONAR ARRAY", detail: "3× 40kHz Ultrasonic Probes", color: "#0EA5E9", subsystem: "sensors"
    });

    // 6. INTI MEKANIS & ELEKTRONIK INTERNAL (Bilik Laser Segmentasi -> Servo 3-Arah -> ESP32-WROOM)
    // --- A. Bilik Laser Segmentasi Merah tepat di bawah 1-Lubang Masuk Kiri ---
    const chW = 0.78, chH = 0.72, chD = 0.92;
    const assyScanner = registerExplodeAssembly(new THREE.Group(), [-0.52, 0.88, 0.52], [SCAN_X, SCAN_Y, SCAN_Z]);
    assyScannerRef = assyScanner;

    [[-chW / 2, -chD / 2], [chW / 2, -chD / 2], [-chW / 2, chD / 2], [chW / 2, chD / 2]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.055, chH, 0.055), graphiteMat);
      col.position.set(SCAN_X + px, SCAN_Y, SCAN_Z + pz);
      assyScanner.add(col);
    });
    const chGlass = registerInteractive(new THREE.Mesh(new THREE.BoxGeometry(chW - 0.04, chH - 0.04, chD - 0.04), glassMat), intakeInteract);
    chGlass.position.set(SCAN_X, SCAN_Y, SCAN_Z);
    assyScanner.add(chGlass);

    scanGridMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.28, wireframe: true });
    const scanBox = new THREE.Mesh(new THREE.BoxGeometry(chW - 0.12, chH - 0.14, chD - 0.12, 3, 3, 3), scanGridMat);
    scanBox.position.set(SCAN_X, SCAN_Y, SCAN_Z);
    assyScanner.add(scanBox);

    scanBeamMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(chW - 0.10, chD - 0.10),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    scanBeamMesh.rotation.x = -Math.PI / 2;
    scanBeamMesh.position.set(SCAN_X, SCAN_Y, SCAN_Z);
    assyScanner.add(scanBeamMesh);

    scannerGlowSprite = createGlowSprite(0xef4444, 0.95, 0.68);
    scannerGlowSprite.material.opacity = 0.18;
    scannerGlowSprite.position.set(SCAN_X, SCAN_Y, SCAN_Z);
    assyScanner.add(scannerGlowSprite);

    // Corong pengarah miring dari bilik laser kiri menuju poros servo tengah
    const feedChute = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.045, 0.62), steelMat);
    feedChute.position.set(-0.46, 2.30, -0.12);
    feedChute.rotation.z = -0.32;
    assyScanner.add(feedChute);

    tagSubsystemTree(assyScanner, "intake");
    cabGroup.add(assyScanner);
    registerCalloutAnchor(assyScanner, [SCAN_X, SCAN_Y + 0.12, SCAN_Z + 0.35], {
      id: "intake", code: "02", title: "1-INLET LASER HOPPER", detail: "Waste Segmentation · Hinged Lid", color: "#F97316", subsystem: "intake"
    });

    // --- B. Modul Pemilah Servo 3-Arah (0° ORG | 90° NON | 180° RES) di Pusat Ruang Internal ---
    const assyServo = new THREE.Group();
    const servoZ = -0.05;
    const servoBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.52 });
    const servoMotor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.25, 0.36), servoBodyMat);
    servoMotor.position.set(0, SERVO_Y + 0.02, servoZ - 0.28);
    const servoBand = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.38), cobaltMat);
    servoBand.position.set(0, SERVO_Y + 0.02, servoZ - 0.28);
    const servoMount = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.18), steelMat);
    servoMount.position.set(0, SERVO_Y + 0.13, servoZ - 0.28);
    assyServo.add(servoMotor, servoBand, servoMount);

    diverterPivot = new THREE.Group();
    diverterPivot.position.set(0, SERVO_Y, servoZ);

    const servoAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.88, 16), steelMat);
    servoAxle.rotation.x = Math.PI / 2;
    diverterPivot.add(servoAxle);

    diverterGlowMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.72, roughness: 0.24, metalness: 0.72 });
    const diverterFlap = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.44, 0.66), diverterGlowMat);
    diverterFlap.position.set(0, -0.18, -0.02);
    diverterPivot.add(diverterFlap);

    const gearBodyMat = new THREE.MeshStandardMaterial({
      color: 0x2a3444, roughness: 1.0, roughnessMap: brushedRough, bumpMap: brushedBump, bumpScale: 0.006, metalness: 0.84, envMapIntensity: 1.35
    });
    const driveGear = createToothedGearMesh(0.155, 0.06, 16, gearBodyMat, steelMat);
    driveGear.position.set(0, 0, 0.36);
    diverterPivot.add(driveGear);
    assyServo.add(diverterPivot);

    // Pinion gear 10T meshing di kiri roda gigi utama
    servoPinionMesh = createToothedGearMesh(0.08, 0.06, 10, servoBodyMat, orangeMat);
    servoPinionMesh.position.set(-0.225, SERVO_Y + 0.035, servoZ + 0.36);
    assyServo.add(servoPinionMesh);

    // Indikator Sumbu Rotasi Pivot (Glowing Centerline Rod + Concentric Crosshair Ring)
    pivotRodMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const pivotRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.18, 10), pivotRodMat);
    pivotRod.rotation.x = Math.PI / 2;
    pivotRod.position.set(0, SERVO_Y, servoZ + 0.04);
    assyServo.add(pivotRod);

    pivotRingMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false });
    const pivotRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.009, 8, 28), pivotRingMat);
    pivotRing.position.set(0, SERVO_Y, servoZ + 0.42);
    assyServo.add(pivotRing);
    [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach(ang => {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.009, 0.009), pivotRingMat);
      tick.position.set(Math.cos(ang) * 0.165, SERVO_Y + Math.sin(ang) * 0.165, servoZ + 0.42);
      tick.rotation.z = ang;
      assyServo.add(tick);
    });

    // Illuminated Servo Degree Arc (0° ORG · 90° NON · 180° RES) dengan activeSector DI BELAKANG dial!
    const arcDial = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.92),
      new THREE.MeshBasicMaterial({ map: createServoDegreeArcTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    arcDial.position.set(0, SERVO_Y, servoZ + 0.48);
    arcDial.renderOrder = 3;
    assyServo.add(arcDial);

    BIN_ORDER.forEach(key => {
      const m = BIN_META[key];
      const tMat = new THREE.MeshBasicMaterial({ color: m.accentHex, transparent: true, opacity: 0.65 });
      const tickLed = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.068, 0.018), tMat);
      const rTick = 0.26;
      tickLed.position.set(Math.sin(m.angleRad) * rTick, SERVO_Y - Math.cos(m.angleRad) * rTick, servoZ + 0.49);
      tickLed.rotation.z = m.angleRad;
      assyServo.add(tickLed);
      servoArcTicks[key] = tMat;
    });

    servoNeedlePivot = new THREE.Group();
    servoNeedlePivot.position.set(0, SERVO_Y, servoZ + 0.50);
    servoSectorMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.14, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const activeSector = new THREE.Mesh(new THREE.CircleGeometry(0.32, 16, -Math.PI / 2 - 0.19, 0.38), servoSectorMat);
    activeSector.position.z = -0.04;
    activeSector.renderOrder = 2;
    servoNeedlePivot.add(activeSector);

    servoNeedleMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.96 });
    const needleBar = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.24, 0.014), servoNeedleMat);
    needleBar.position.set(0, -0.16, 0.005); needleBar.renderOrder = 4;
    const needleTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.068, 4), servoNeedleMat);
    needleTip.rotation.z = Math.PI; needleTip.position.set(0, -0.29, 0.005); needleTip.renderOrder = 4;
    servoNeedlePivot.add(needleBar, needleTip);
    assyServo.add(servoNeedlePivot);

    const servoHit = registerInteractive(
      new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.78), new THREE.MeshBasicMaterial({ visible: false })),
      {
        kind: "hardware",
        action: "cam:servo",
        title: "PEMILAH SERVO 3-ARAH · 0°/90°/180°",
        accent: "#1b82f6",
        desc: "Aktuator diverter bermotor mengarahkan sampah dari bilik laser ke laci Organik (0°), Nonorganik (90°), atau Residu (180°).",
        specs: [
          ["Organik", "0° (Kiri · Hijau)"],
          ["Nonorganik", "90° (Tengah · Biru)"],
          ["Residu", "180° (Kanan · Merah)"],
          ["Transmisi", "Roda Gigi 16T + Pinion 10T"]
        ]
      }
    );
    servoHit.position.set(0, SERVO_Y - 0.12, servoZ + 0.05);
    assyServo.add(servoHit);
    tagSubsystemTree(assyServo, "servo");
    cabGroup.add(assyServo);
    registerCalloutAnchor(assyServo, [0, SERVO_Y, servoZ + 0.45], {
      id: "servo", code: "03", title: "3-AXIS SERVO + 16T GEAR", detail: "0° ORG · 90° NON · 180° RES", color: "#1B82F6", subsystem: "servo"
    });

    // 2 Corong Pengarah Kiri & Kanan menuju Laci Hijau (-0.88) & Merah (+0.88)
    const chuteMat = new THREE.MeshStandardMaterial({ color: 0x2c3846, roughness: 1.0, roughnessMap: brushedRough, metalness: 0.72, envMapIntensity: 1.15 });
    const assyChuteL = registerExplodeAssembly(new THREE.Group(), [-0.45, -0.08, 0], [-0.56, 1.84, 0]);
    const chuteL = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.045, 0.84), chuteMat);
    chuteL.position.set(-0.56, 1.84, 0); chuteL.rotation.z = 0.46;
    assyChuteL.add(chuteL);
    tagSubsystemTree(assyChuteL, "servo");
    cabGroup.add(assyChuteL);

    const assyChuteR = registerExplodeAssembly(new THREE.Group(), [0.45, -0.08, 0], [0.56, 1.84, 0]);
    const chuteR = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.045, 0.84), chuteMat);
    chuteR.position.set(0.56, 1.84, 0); chuteR.rotation.z = -0.46;
    assyChuteR.add(chuteR);
    tagSubsystemTree(assyChuteR, "servo");
    cabGroup.add(assyChuteR);

    // --- C. Papan Pengendali ESP32-WROOM Internal + Braided Wire Harnesses ---
    const assyEsp32 = registerExplodeAssembly(new THREE.Group(), [0.68, 0.28, -0.58], [0.86, 2.34, -0.56]);
    const esp32Board = createEsp32BoardGroup();
    esp32Board.position.set(0.86, 2.34, -0.56);
    esp32Board.scale.setScalar(0.92);
    assyEsp32.add(esp32Board);

    const addHarnessCable = (ptsArr, mat, rad) => {
      const curve = new THREE.CatmullRomCurve3(ptsArr.map(p => new THREE.Vector3(p[0], p[1], p[2])));
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, rad || 0.018, 8, false), mat);
      cable.raycast = () => {};
      assyEsp32.add(cable);
    };
    // Safety-orange PWM servo harness + anodized cobalt 3x HC-SR04 bus + camera harness
    addHarnessCable([[0.54, 2.36, -0.54], [0.24, 2.32, -0.48], [0.02, SERVO_Y + 0.02, servoZ - 0.32]], orangeMat, 0.020);
    addHarnessCable([[0.54, 2.28, -0.54], [0.22, 2.22, -0.46], [-0.04, SERVO_Y - 0.02, servoZ - 0.30]], orangeMat, 0.015);
    addHarnessCable([[0.86, 2.14, -0.54], [0.86, 1.80, -0.54], [-0.88, 1.80, -0.54], [-0.88, 1.66, -0.52]], cobaltMat, 0.016);
    addHarnessCable([[0.86, 2.14, -0.54], [0.86, 1.80, -0.54], [0.0, 1.80, -0.54], [0.0, 1.66, -0.52]], cobaltMat, 0.016);
    addHarnessCable([[0.86, 2.14, -0.54], [0.88, 1.76, -0.54], [0.88, 1.66, -0.52]], cobaltMat, 0.016);

    tagSubsystemTree(assyEsp32, "electronics");
    cabGroup.add(assyEsp32);
    registerCalloutAnchor(assyEsp32, [0.86, 2.34, -0.42], {
      id: "esp32", code: "04", title: "ESP32-WROOM-32 PCB", detail: "WiFi · MQTT HiveMQ · PWM", color: "#F97316", subsystem: "electronics"
    });

    // Overlay X-Ray (3 jalur mekanis spline + trace PCB 90°) & CAD Alignment Guide Lines
    buildXRayFlowOverlay(cabGroup);
    buildExplodeGuides(cabGroup);

    stationGroup.add(cabGroup);
  }

  function updateButton3D(id, { title, sub, active }) {
    const b = buttons3D[id]; if (!b) return;
    if (typeof title === "string") b.title = title;
    if (typeof sub === "string") b.sub = sub;
    if (typeof active === "boolean") b.active = active;
    drawButtonFace(b.ctx, b.tex, b.title, b.sub, b.spec.accent, b.active);
  }

  function pressButtonVisual(id) {
    const b = buttons3D[id]; if (b) b.pressT = 1.0;
  }

  // ==========================================================================
  // 18 Variasi Model 3D Sampah Detail (6 Organik · 6 Nonorganik · 6 Residu)
  // ==========================================================================
  function createWasteMesh(key, variantId, castShadow = true) {
    const g = new THREE.Group();
    const vObj = resolveWasteVariant(key, variantId);
    const id = vObj.id;

    if (key === "organik") {
      if (id === "kulit_pisang") {
        // Kulit Pisang: 3 kelopak kuning melengkung + ujung cokelat + tangkai
        const peelM = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
        const tipM = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.8 });
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.14, 8), tipM);
        stem.position.y = 0.16; g.add(stem);
        for (let i = 0; i < 3; i++) {
          const ang = (i * Math.PI * 2) / 3;
          const flap = new THREE.Group(); flap.rotation.y = ang;
          const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 0.035), peelM);
          p1.position.set(0.06, 0.04, 0); p1.rotation.z = -0.58;
          const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.18, 0.03), peelM);
          p2.position.set(0.17, -0.09, 0); p2.rotation.z = -1.25;
          const tip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.032), tipM);
          tip.position.set(0.26, -0.13, 0);
          flap.add(p1, p2, tip); g.add(flap);
        }
      } else if (id === "apel_sisa") {
        // Sisa Buah Apel tergigit (inti cokelat muda + bagian atas/bawah merah + daun)
        const redM = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.36 });
        const coreM = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });
        const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), redM); topCap.scale.set(1, 0.55, 1); topCap.position.y = 0.13;
        const botCap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), redM); botCap.scale.set(1, 0.5, 1); botCap.position.y = -0.14;
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.22, 10), coreM);
        const seed1 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), new THREE.MeshStandardMaterial({ color: 0x451a03 })); seed1.position.set(0.06, 0.02, 0.02);
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.12, 6), new THREE.MeshStandardMaterial({ color: 0x713f12 })); st.position.y = 0.23;
        const lf = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshStandardMaterial({ color: 0x22c55e })); lf.scale.set(1.5, 0.22, 0.7); lf.position.set(0.09, 0.25, 0);
        g.add(topCap, botCap, core, seed1, st, lf);
      } else if (id === "daun_ranting") {
        // Daun hijau & daun kering kecokelatan + ranting tumbuhan
        const twigM = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.88 });
        const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.44, 7), twigM);
        twig.rotation.z = 0.72; g.add(twig);
        [0x22c55e, 0x84cc16, 0xd97706, 0x92400e].forEach((col, i) => {
          const lm = new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, side: THREE.DoubleSide });
          const l = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 6), lm);
          l.scale.set(1.55, 0.16, 0.78);
          l.position.set((i - 1.5) * 0.09, (i % 2 === 0 ? 0.06 : -0.05), (i - 1.5) * 0.06);
          l.rotation.set(0.35 * (i - 1), i * 1.45, 0.45);
          g.add(l);
        });
      } else if (id === "tulang_ikan") {
        // Tulang Ikan (sisa hewani): tulang punggung + 4 pasang duri + sirip ekor + kepala
        const boneM = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.42 });
        const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.46, 8), boneM);
        spine.rotation.z = Math.PI / 2; g.add(spine);
        for (let i = -1; i <= 2; i++) {
          const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 6), boneM);
          rib.position.set(i * 0.085 - 0.04, 0, 0); rib.rotation.x = 0.35; g.add(rib);
        }
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.15, 6), boneM);
        head.rotation.z = -Math.PI / 2; head.position.set(0.24, 0, 0);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.14, 4), boneM);
        tail.scale.set(1, 1, 0.28); tail.rotation.z = Math.PI / 2; tail.position.set(-0.24, 0, 0);
        g.add(head, tail);
      } else if (id === "sisa_sayur") {
        // Sisa Sayuran & Potongan Wortel + Daun Kubis
        const carM = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
        const vegM = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 });
        const riceM = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.72 });
        for (let i = 0; i < 3; i++) {
          const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.045, 10), carM);
          slice.position.set((i - 1) * 0.12, i * 0.03, (i % 2) * 0.08);
          slice.rotation.set(0.4 * i, i, 0.3); g.add(slice);
        }
        const leaf1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), vegM); leaf1.scale.set(1.4, 0.35, 1.1); leaf1.position.set(-0.08, -0.04, -0.08);
        const clump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1, 0), riceM); clump.position.set(0.1, -0.05, -0.06);
        g.add(leaf1, clump);
      } else {
        // Cangkang Telur Pecah (sisa hewani)
        const eggM = new THREE.MeshStandardMaterial({ color: 0xe7d3b7, roughness: 0.52, side: THREE.DoubleSide });
        const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), eggM);
        h1.position.set(-0.07, 0.02, 0.03); h1.rotation.set(0.4, 0.3, 0.6);
        const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54), eggM);
        h2.position.set(0.09, -0.04, -0.04); h2.rotation.set(2.3, -0.4, -0.5);
        g.add(h1, h2);
      }
    } else if (key === "anorganik") {
      if (id === "botol_plastik" || id === "botol_hijau") {
        // Botol Plastik Bersih (PET Bening / Hijau Bening) + Label + Tutup
        const isGreen = id === "botol_hijau";
        const pet = new THREE.MeshStandardMaterial({
          color: isGreen ? 0x86efac : 0xbae6fd, transparent: true, opacity: 0.72, roughness: 0.08, metalness: 0.08
        });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.145, 0.38, 14), pet);
        const lbl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.143, 0.143, 0.13, 14),
          new THREE.MeshStandardMaterial({ color: isGreen ? 0x16a34a : 0x2563eb, roughness: 0.35 })
        );
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.132, 0.13, 14), pet); neck.position.y = 0.25;
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.062, 0.062, 0.06, 12),
          new THREE.MeshStandardMaterial({ color: isGreen ? 0xfef08a : 0xf8fafc, roughness: 0.3 })
        );
        cap.position.y = 0.335;
        g.add(body, lbl, neck, cap);
      } else if (id === "kertas_lembar") {
        // Tumpukan Kertas Bersih dengan garis tulisan biru tipis
        const paperM = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
        const lineM = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
        const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.44), paperM);
        const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.025, 0.43), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.86 }));
        s2.position.set(0.03, 0.028, -0.02); s2.rotation.y = 0.18;
        g.add(s1, s2);
        for (let i = -2; i <= 2; i++) {
          const ln = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.008, 0.016), lineM);
          ln.position.set(0.03, 0.044, i * 0.065 - 0.02); ln.rotation.y = 0.18; g.add(ln);
        }
      } else if (id === "kertas_remas") {
        // Kertas Remas Bersih (gumpalan kertas berfaset + sobekan kertas krem)
        const crumpleM = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.88, flatShading: true });
        const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 0), crumpleM);
        ball.scale.set(1.15, 0.92, 1.05);
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.18), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 }));
        flap.position.set(0.12, -0.04, 0.08); flap.rotation.set(0.4, 0.5, -0.6);
        g.add(ball, flap);
      } else {
        // Kaleng Minuman Aluminium (Merah / Biru Metalik) + Rim Perak + Pull-Tab
        const isBlue = id === "kaleng_biru";
        const canMat = new THREE.MeshStandardMaterial({ color: isBlue ? 0x0284c7 : 0xe11d48, roughness: 0.22, metalness: 0.82 });
        const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.92 });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.35, 16), canMat);
        const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.138, 0.075, 16), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.3 }));
        const topRim = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.135, 0.042, 16), rimMat); topRim.position.y = 0.192;
        const botRim = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.122, 0.042, 16), rimMat); botRim.position.y = -0.192;
        const tab = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 6, 10), rimMat); tab.rotation.x = Math.PI / 2; tab.position.set(0.03, 0.218, 0);
        g.add(body, stripe, topRim, botRim, tab);
      }
    } else {
      // RESIDU: 6 Variasi Spesifik (Puntung Rokok, Permen Karet, Debu Sapu, Lakban/Stiker, Pecahan Keramik, Perabotan Rusak Berat)
      if (id === "puntung_rokok") {
        // Puntung Rokok (Filter Oranye + Kertas Putih + Ujung Gosong & Abu)
        const filtM = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 });
        const papM = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
        const charM = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.95 });
        const ashM = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.92, flatShading: true });
        for (let b = 0; b < 2; b++) {
          const cig = new THREE.Group();
          const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.18, 10), filtM); filter.position.y = -0.11;
          const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.042, 0.15, 10), papM); paper.position.y = 0.055;
          const burnt = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.041, 0.035, 10), charM); burnt.position.y = 0.145;
          const ash = new THREE.Mesh(new THREE.DodecahedronGeometry(0.042, 0), ashM); ash.position.y = 0.185;
          cig.add(filter, paper, burnt, ash);
          cig.rotation.set(0.3 + b * 0.7, b * 1.4, 1.1 - b * 0.8);
          cig.position.set(b === 0 ? -0.04 : 0.08, b * 0.05, b * 0.06);
          g.add(cig);
        }
      } else if (id === "permen_karet") {
        // Permen Karet Bekas (Gumpalan Pink/Magenta Mengkilap Pipih Tak Beraturan)
        const gumM = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.22, metalness: 0.05 });
        const gumDark = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.25 });
        const main = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), gumM); main.scale.set(1.35, 0.45, 1.1);
        const lobe1 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), gumDark); lobe1.scale.set(1.2, 0.5, 0.9); lobe1.position.set(0.13, 0.02, 0.06);
        const lobe2 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), gumM); lobe2.scale.set(1.1, 0.48, 1.2); lobe2.position.set(-0.12, -0.01, -0.07);
        const stretch = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 0.22, 8), gumM); stretch.position.set(0.06, 0.06, -0.08); stretch.rotation.z = 0.9;
        g.add(main, lobe1, lobe2, stretch);
      } else if (id === "debu_sapu") {
        // Gumpalan Debu Sapu (Cluster Abu-Abu & Cokelat Kusam + Serpihan Halus)
        const dust1 = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.96, flatShading: true });
        const dust2 = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.98, flatShading: true });
        const speckM = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.95 });
        [
          [0, 0, 0, 0.16, dust1],
          [0.12, -0.02, 0.07, 0.12, dust2],
          [-0.12, 0.02, -0.05, 0.13, dust2],
          [0.03, 0.08, -0.08, 0.11, dust1],
          [-0.07, -0.06, 0.1, 0.1, dust1]
        ].forEach(([x, y, z, r, m]) => {
          const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), m);
          puff.scale.set(1.15, 0.78, 1.05); puff.position.set(x, y, z); g.add(puff);
        });
        for (let i = 0; i < 4; i++) {
          const sp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.02, 0.035), speckM);
          sp.position.set(Math.cos(i * 1.7) * 0.18, -0.04 + i * 0.03, Math.sin(i * 1.7) * 0.16);
          sp.rotation.set(i, i * 0.7, 0.4); g.add(sp);
        }
      } else if (id === "lakban_stiker") {
        // Lakban Cokelat Menggulung / Kusut + Stiker Bekas Terkelupas
        const tapeM = new THREE.MeshStandardMaterial({ color: 0xc29563, roughness: 0.42, side: THREE.DoubleSide });
        const coreM = new THREE.MeshStandardMaterial({ color: 0x785636, roughness: 0.8 });
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 14, 1, true), tapeM);
        const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.11, 14, 1, true), coreM);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.015), tapeM);
        tail.position.set(0.16, 0.01, 0.11); tail.rotation.y = -0.35; tail.rotation.z = 0.22;
        const sticker = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.012), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.35 }));
        sticker.position.set(-0.1, 0.08, 0.1); sticker.rotation.set(0.4, 0.5, -0.3);
        const stRed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.015), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
        stRed.position.set(-0.1, 0.08, 0.106); stRed.rotation.set(0.4, 0.5, -0.3);
        g.add(ring, inner, tail, sticker, stRed);
      } else if (id === "pecahan_keramik") {
        // Pecahan Keramik / Piring Porselen Putih Mengkilap dengan Garis Biru Tajam
        const glazeM = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.14, metalness: 0.12 });
        const blueRim = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.18 });
        const clayM = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 });
        const shard1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.035, 3), glazeM);
        shard1.scale.set(1.25, 1, 0.9); shard1.rotation.set(0.35, 0.2, 0.25);
        const rim1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.032), blueRim);
        rim1.position.set(0.02, 0.01, 0.11); rim1.rotation.set(0.35, 0.2, 0.25);
        const shard2 = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 0.032, 3), glazeM);
        shard2.position.set(0.12, -0.05, -0.08); shard2.rotation.set(-0.4, 1.8, 0.5);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.036, 0.02), clayM);
        edge.position.set(-0.08, 0.02, -0.04); edge.rotation.set(0.2, 0.8, 0.1);
        g.add(shard1, rim1, shard2, edge);
      } else {
        // Perabotan Rusak Berat (Patahan Kaki Kayu + Pecahan Plastik Kursi + Sekrup Bengkok)
        const woodM = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.86 });
        const crackM = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.52 });
        const rustM = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6, metalness: 0.72 });
        const plank1 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.085, 0.1), woodM);
        plank1.rotation.set(0.2, 0.3, 0.45);
        const plank2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.09), woodM);
        plank2.position.set(0.08, -0.08, 0.07); plank2.rotation.set(-0.4, 1.1, -0.3);
        const plasticShard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.18), crackM);
        plasticShard.position.set(-0.08, 0.08, -0.06); plasticShard.rotation.set(0.5, -0.6, 0.25);
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6), rustM);
        screw.position.set(0.12, 0.08, 0.02); screw.rotation.z = 0.85;
        g.add(plank1, plank2, plasticShard, screw);
      }
    }

    if (castShadow) g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    g.userData.variant = vObj;
    return g;
  }

  function spawnSplashEffect(compObj) {
    const ox = compObj.compAssy ? compObj.compAssy.position.x : 0;
    const oy = compObj.compAssy ? compObj.compAssy.position.y : 0;
    const oz = (compObj.compAssy ? compObj.compAssy.position.z : 0) + 0.04;
    const surfaceY = COMP_BASE_Y + compObj.currentFill * COMP_MAX_H + 0.04 + oy;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.06, 0.13, 20),
      new THREE.MeshBasicMaterial({ color: compObj.meta.accentHex, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.set(compObj.meta.x + ox, surfaceY, oz);
    stationGroup.add(ring);
    ripples.push({ mesh: ring, age: 0, maxAge: 0.56 });

    if (!REDUCED_MOTION) {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + Math.random() * 0.4, spd = 0.55 + Math.random() * 0.65;
        const pm = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), new THREE.MeshBasicMaterial({ color: compObj.meta.accentHex, transparent: true, opacity: 0.95 }));
        pm.position.set(compObj.meta.x + ox, surfaceY + 0.08, oz);
        stationGroup.add(pm);
        particles.push({ mesh: pm, vx: Math.cos(ang) * spd, vy: 1.2 + Math.random() * 0.8, vz: Math.sin(ang) * spd, age: 0, maxAge: 0.52 });
      }
    }
  }

  function spawnScanSparkles(accentHex, count = 14) {
    if (REDUCED_MOTION || !stationGroup) return;
    const sx = SCAN_X + (assyScannerRef ? assyScannerRef.position.x : 0);
    const sy = SCAN_Y + (assyScannerRef ? assyScannerRef.position.y : 0);
    const sz = SCAN_Z + (assyScannerRef ? assyScannerRef.position.z : 0);

    // Cincin laser holografik mengembang di dalam bilik pemindai
    const holoRing = new THREE.Mesh(
      new THREE.RingGeometry(0.10, 0.16, 22),
      new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    holoRing.rotation.x = -Math.PI / 2;
    holoRing.position.set(sx, sy - 0.08, sz);
    stationGroup.add(holoRing);
    ripples.push({ mesh: holoRing, age: 0, maxAge: 0.52 });

    const palette = [accentHex, 0x38bdf8, 0xef4444];
    for (let i = 0; i < count; i++) {
      const col = palette[i % palette.length];
      const sp = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.032 + Math.random() * 0.016, 0),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const rad = 0.08 + Math.random() * 0.28;
      sp.position.set(
        sx + Math.cos(ang) * rad,
        sy + (Math.random() - 0.5) * 0.42,
        sz + Math.sin(ang) * (rad * 0.8)
      );
      stationGroup.add(sp);
      scanSparkles.push({
        mesh: sp,
        vx: Math.cos(ang) * (0.20 + Math.random() * 0.28),
        vy: 0.25 + Math.random() * 0.48,
        vz: Math.sin(ang) * (0.18 + Math.random() * 0.24),
        age: 0,
        maxAge: 0.62 + Math.random() * 0.38
      });
    }
  }

  function openIntakeHatch() {
    if (intakeAnim.phase === "hold") intakeAnim.t = 0;
    else { intakeAnim.startAngle = intakeAnim.angle; intakeAnim.phase = "opening"; intakeAnim.t = 0; }
  }

  // Dipanggil HANYA setelah klasifikasi Kamera AI (atau Demo Scan AI)
  function triggerDrop(key, variantId) {
    if (!ready || !compartments[key]) return null;
    const meta = BIN_META[key];
    const variant = resolveWasteVariant(key, variantId);
    compartments[key].lastItemName = variant.name;

    openIntakeHatch();
    diverterAnim.targetAngle = meta.angleRad;
    diverterAnim.holdTimer = 3.0;
    diverterAnim.activeKey = key;
    scanFlashTimer = 1.05;
    esp32TxBoost = 1.8;

    currentServoDeg = meta.servoDeg;
    notifyHUD();

    if (window.SmartWasteAudio) {
      if (typeof window.SmartWasteAudio.playLaserScan === "function") window.SmartWasteAudio.playLaserScan();
      if (typeof window.SmartWasteAudio.playServoMove === "function") window.SmartWasteAudio.playServoMove(meta.servoDeg);
    }

    spawnScanSparkles(meta.accentHex, 14);

    uiState.activeClass = key;
    uiState.activeClassUntil = Date.now() + 3400;
    drawMiniLcd(camMiniLcd, `${meta.title}`, `SERVO ${meta.servoDeg}°`, meta.accentCss);

    const mesh = createWasteMesh(key, variant.id, true);
    mesh.scale.setScalar(0.86);
    // Mulai tepat di atas 1 LUBANG MASUK ATAS KIRI!
    const scOffX = assyScannerRef ? assyScannerRef.position.x : 0;
    const scOffY = assyScannerRef ? assyScannerRef.position.y : 0;
    const scOffZ = assyScannerRef ? assyScannerRef.position.z : 0;
    mesh.position.set(SCAN_X - 0.14 + scOffX, 4.15 + scOffY, SCAN_Z - 0.06 + scOffZ);
    mesh.rotation.set(Math.random() * 2, Math.random() * 2, Math.random() * 2);
    stationGroup.add(mesh);

    sortingItems.push({
      key,
      variant,
      mesh,
      stage: "enter", // enter -> scan -> route
      t: 0,
      sparkled: false,
      targetX: meta.x
    });
    return variant;
  }

  function showDemoScan(kind, variant) {
    if (!ready) return;
    const meta = BIN_META[kind];
    const itemName = variant ? variant.name : meta.subtitle;
    drawMiniLcd(camMiniLcd, `${meta.title} ${meta.servoDeg}°`, itemName.slice(0, 16), meta.accentCss);
  }

  function disposeObject(obj) {
    obj.traverse(c => {
      if (c.geometry) c.geometry.dispose();
      if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach(m => m.dispose());
    });
  }

  // ==========================================================================
  // Tooltip Melayang
  // ==========================================================================
  function updateTooltipContent(hit) {
    if (!tooltipEl || !hit) return;
    if (hit.kind === "bin" && getStateFn) {
      const k = hit.binKey, s = getStateFn(k), meta = BIN_META[k], comp = compartments[k];
      if (!s || !meta) return;
      const est = s.jam >= 99 ? "Stabil" : `±${s.jam.toFixed(1)} jam`;
      const chips = (meta.examples || []).map(ex => `<span class="tt-chip">${ex}</span>`).join("");
      const lastItem = (comp && comp.lastItemName) || (s.lastItem || "");
      tooltipEl.innerHTML = `
        <div class="tt-head">
          <span class="tt-dot" style="background:${meta.accentCss};color:${meta.accentCss}"></span>
          <strong>KOMPARTEMEN ${meta.title}</strong>
          <span class="badge ${s.urgensi}">${s.urgensi}</span>
        </div>
        <div class="tt-bar"><span style="width:${Math.min(100, Math.max(0, s.fill)).toFixed(0)}%;background:${meta.accentCss}"></span></div>
        <p class="tt-def">${meta.definition}</p>
        <div class="tt-chips">${chips}</div>
        <div class="tt-grid">
          <span>Kapasitas</span><b>${s.fill.toFixed(0)}%</b>
          <span>Sampah masuk</span><b>${s.count || 0} item</b>
          <span>Arah Servo</span><b>${meta.servoDeg}°</b>
          <span>Est. penuh</span><b>${est}</b>
          ${lastItem ? `<span>Terakhir masuk</span><b>${lastItem}</b>` : ""}
        </div>
        <div class="tt-foot">Wajib scan via Kamera AI sebelum masuk ke 1 lubang atas</div>
      `;
    } else if (hit.kind === "hardware") {
      const specRows = (hit.specs || []).map(([k, v]) => `<span>${k}</span><b>${v}</b>`).join("");
      tooltipEl.innerHTML = `
        <div class="tt-head">
          <span class="tt-dot" style="background:${hit.accent || "#38bdf8"};color:${hit.accent || "#38bdf8"}"></span>
          <strong>${hit.title || "Hardware IoT"}</strong>
        </div>
        <p class="tt-def">${hit.desc || ""}</p>
        ${specRows ? `<div class="tt-grid">${specRows}</div>` : ""}
      `;
    } else {
      tooltipEl.innerHTML = `
        <div class="tt-head">
          <span class="tt-dot" style="background:${hit.accent || "#38bdf8"};color:${hit.accent || "#38bdf8"}"></span>
          <strong>${hit.title || "Kontrol 3D"}</strong>
        </div>
        <p class="tt-desc">${hit.desc || "Klik untuk menjalankan aksi."}</p>
      `;
    }
  }

  function positionTooltip() {
    if (!tooltipEl || !containerEl) return;
    const rect = containerEl.getBoundingClientRect();
    const tw = tooltipEl.offsetWidth || 250, th = tooltipEl.offsetHeight || 120;
    let tx = pointerLocal.x + 18, ty = pointerLocal.y - th * 0.42;
    if (tx + tw > rect.width - 12) tx = pointerLocal.x - tw - 18;
    if (ty < 12) ty = 12;
    if (ty + th > rect.height - 12) ty = rect.height - th - 12;
    if (!tooltipPos.init) { tooltipPos.x = tx; tooltipPos.y = ty; tooltipPos.init = true; }
    else { tooltipPos.x += (tx - tooltipPos.x) * 0.28; tooltipPos.y += (ty - tooltipPos.y) * 0.28; }
    tooltipEl.style.transform = `translate3d(${Math.round(tooltipPos.x)}px, ${Math.round(tooltipPos.y)}px, 0)`;
  }

  // ==========================================================================
  // Loop Animasi 60fps
  // ==========================================================================
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (camAnim.active) {
      camAnim.t = Math.min(1, camAnim.t + dt * 1.9);
      const e = easeInOutCubic(camAnim.t);
      camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, e);
      controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, e);
      if (camAnim.t >= 1) camAnim.active = false;
    }

    controls.autoRotate = autoRotate && !REDUCED_MOTION;
    controls.update();

    // Animasi Exploded Assembly View Kontinu (smooth lerp explodeT -> explodeTarget 0..1 dengan easeInOutCubic)
    if (explodeT !== explodeTarget) {
      if (REDUCED_MOTION) explodeT = explodeTarget;
      else {
        const diff = explodeTarget - explodeT;
        const step = dt * 1.85;
        explodeT = Math.abs(diff) <= step ? explodeTarget : explodeT + Math.sign(diff) * step;
      }
    }
    const explodeEase = easeInOutCubic(explodeT);
    if (Math.abs(explodeEase - lastAppliedExplodeE) > 0.0002) {
      lastAppliedExplodeE = explodeEase;
      updateExplodedPositions(explodeEase);
    }

    // Animasi Slide-Out Pull-Out Bins di atas Baki Rel Stainless (smooth glide +Z!)
    if (drawerPeekTimer > 0) drawerPeekTimer = Math.max(0, drawerPeekTimer - dt);
    const targetDrawer = Math.max(
      drawersOpen ? 1.0 : 0.0,
      activeSubsystem === "bins" ? 0.86 : 0.0,
      explodeEase * 0.92,
      drawerPeekTimer > 0 ? 0.55 : 0.0
    );
    if (drawerT !== targetDrawer) {
      if (REDUCED_MOTION) drawerT = targetDrawer;
      else {
        const dDiff = targetDrawer - drawerT;
        const dStep = dt * 2.6;
        drawerT = Math.abs(dDiff) <= dStep ? targetDrawer : drawerT + Math.sign(dDiff) * dStep;
      }
    }
    const drawerEase = easeInOutCubic(drawerT);
    const glideZ = drawerEase * DRAWER_MAX_Z;
    if (drawerTrayRef) drawerTrayRef.position.z = glideZ;
    BIN_ORDER.forEach(k => {
      const c = compartments[k];
      if (c && c.compAssy) {
        c.compAssy.position.set((c.fanX || 0) * explodeEase, 0, glideZ);
      }
    });

    // Animasi lingkungan hidup UNESA hanya saat Kampus Live aktif (hemat CPU di Studio PBR!)
    if (!REDUCED_MOTION && campusWorldGroup && campusWorldGroup.visible) {
      driftingClouds.forEach(c => { c.obj.position.x += c.speed * dt; if (c.obj.position.x > 44) c.obj.position.x = -44; });
      swayTrees.forEach(t => { t.obj.rotation.z = Math.sin(elapsed * 1.1 + t.phase) * t.amp; });

      movingMotorbikes.forEach(m => {
        m.group.position.x += m.dir * m.speed * dt;
        if (m.dir > 0 && m.group.position.x > 34) m.group.position.x = -34;
        if (m.dir < 0 && m.group.position.x < -34) m.group.position.x = 34;
        m.group.position.y = Math.abs(Math.sin(elapsed * 14 + m.phase)) * 0.015;
        m.wFront.rotation.z -= m.speed * dt * 3.8;
        m.wRear.rotation.z -= m.speed * dt * 3.8;
      });

      walkingPedestrians.forEach(p => {
        p.group.position.x += p.dir * p.speed * dt;
        if (p.dir > 0 && p.group.position.x > 28) p.group.position.x = -28;
        if (p.dir < 0 && p.group.position.x < -28) p.group.position.x = 28;
        const stride = elapsed * p.speed * 4.8 + p.phase;
        const swing = Math.sin(stride) * 0.55;
        p.legL.rotation.z = swing; p.legR.rotation.z = -swing;
        p.armL.rotation.z = -swing * 0.72; p.armR.rotation.z = swing * 0.72;
        p.group.position.y = p.baseY + Math.abs(Math.sin(stride)) * 0.042;
      });
    }

    // Animasi tombol fisik 3D
    Object.values(buttons3D).forEach(b => {
      if (b.pressT > 0) {
        b.pressT = Math.max(0, b.pressT - dt * 5.2);
        b.group.position.y = b.baseY - Math.sin(b.pressT * Math.PI) * 0.04;
      } else b.group.position.y = b.baseY;
    });

    // LED Lensa Kamera AI + Additive Sprite Halo
    if (camScreen && camScreen.lensRingMat) {
      _tmpColor.setHex(uiState.cameraOn ? 0x22c55e : 0xf07167);
      camScreen.lensRingMat.color.lerp(_tmpColor, Math.min(1, dt * 8));
      camScreen.lensRingMat.emissive.lerp(_tmpColor, Math.min(1, dt * 8));
      const boostMul = lightsBoost ? 1.45 : 1.0;
      camScreen.lensRingMat.emissiveIntensity = (uiState.cameraOn ? 1.4 + Math.sin(elapsed * 4) * 0.4 : 0.75) * boostMul;
      if (lensHaloSprite) {
        lensHaloSprite.material.color.lerp(_tmpColor, Math.min(1, dt * 8));
        lensHaloSprite.material.opacity = (uiState.cameraOn ? 0.58 : 0.28) * boostMul;
      }
    }

    // LED TX Cyan ESP32-WROOM (berkedip periodik + cepat saat kirim/pilah data!)
    if (esp32TxLedMat && esp32TxHaloMat) {
      if (esp32TxBoost > 0) esp32TxBoost = Math.max(0, esp32TxBoost - dt);
      const blink = REDUCED_MOTION
        ? 0.85
        : esp32TxBoost > 0
          ? (Math.sin(elapsed * 26) > 0 ? 1.0 : 0.15)
          : (Math.sin(elapsed * 4.2) > 0.45 ? 1.0 : 0.18);
      esp32TxLedMat.emissiveIntensity = 0.4 + blink * 2.1;
      esp32TxHaloMat.opacity = 0.12 + blink * 0.58;
    }

    // Animasi 1 Tutup Lubang Masuk Atas (mendukung actuator 'hatch' hold-open!)
    if (intakeLidPivot) {
      const openDur = REDUCED_MOTION ? 0.12 : 0.4, holdDur = 2.8, closeDur = REDUCED_MOTION ? 0.12 : 0.52;
      if (hatchHoldOpen && intakeAnim.phase === "closed") {
        intakeAnim.startAngle = intakeAnim.angle;
        intakeAnim.phase = "opening";
        intakeAnim.t = 0;
      }
      if (intakeAnim.phase === "opening") {
        intakeAnim.t += dt;
        const p = Math.min(1, intakeAnim.t / openDur);
        intakeAnim.angle = intakeAnim.startAngle + (INTAKE_OPEN_RAD - intakeAnim.startAngle) * Math.min(1.04, easeOutBack(p));
        if (p >= 1) { intakeAnim.angle = INTAKE_OPEN_RAD; intakeAnim.phase = "hold"; intakeAnim.t = 0; }
      } else if (intakeAnim.phase === "hold") {
        if (hatchHoldOpen) {
          intakeAnim.angle = INTAKE_OPEN_RAD;
          intakeAnim.t = 0;
        } else {
          intakeAnim.t += dt;
          if (intakeAnim.t >= holdDur) { intakeAnim.phase = "closing"; intakeAnim.startAngle = intakeAnim.angle; intakeAnim.t = 0; }
        }
      } else if (intakeAnim.phase === "closing") {
        if (hatchHoldOpen) {
          intakeAnim.startAngle = intakeAnim.angle;
          intakeAnim.phase = "opening";
          intakeAnim.t = 0;
        } else {
          intakeAnim.t += dt;
          const p = Math.min(1, intakeAnim.t / closeDur);
          intakeAnim.angle = intakeAnim.startAngle * (1 - easeInOutCubic(p));
          if (p >= 1) { intakeAnim.angle = 0; intakeAnim.phase = "closed"; intakeAnim.t = 0; }
        }
      }
      intakeLidPivot.rotation.x = intakeAnim.angle;
    }

    // Animasi Pintu Pemilah Servo Internal, Roda Gigi, Jarum Degree Arc & Laser Scanner
    if (diverterPivot) {
      if (diverterAnim.holdTimer > 0) {
        diverterAnim.holdTimer -= dt;
        if (diverterAnim.holdTimer <= 0) {
          diverterAnim.targetAngle = 0;
          diverterAnim.activeKey = null;
          if (currentServoDeg !== 90) {
            currentServoDeg = 90;
            notifyHUD();
          }
          drawTelemetryScreen();
        }
      }
      diverterAnim.currentAngle += (diverterAnim.targetAngle - diverterAnim.currentAngle) * Math.min(1, dt * 8);
      diverterPivot.rotation.z = diverterAnim.currentAngle;
      if (servoPinionMesh) servoPinionMesh.rotation.z = -diverterAnim.currentAngle * 1.6;
      if (servoNeedlePivot) servoNeedlePivot.rotation.z = diverterAnim.currentAngle;

      const dHex = diverterAnim.activeKey ? BIN_META[diverterAnim.activeKey].accentHex : 0x38bdf8;
      _tmpColor.setHex(dHex);
      const lerpAmt = Math.min(1, dt * 8);
      diverterGlowMat.color.lerp(_tmpColor, lerpAmt);
      diverterGlowMat.emissive.lerp(_tmpColor, lerpAmt);
      if (servoNeedleMat) servoNeedleMat.color.lerp(_tmpColor, lerpAmt);
      if (servoSectorMat) {
        servoSectorMat.color.lerp(_tmpColor, lerpAmt);
        servoSectorMat.opacity = diverterAnim.activeKey ? 0.25 : 0.13;
      }
      BIN_ORDER.forEach(k => {
        if (servoArcTicks[k]) {
          const isHit = diverterAnim.activeKey === k || (!diverterAnim.activeKey && k === "anorganik");
          servoArcTicks[k].opacity = isHit ? 1.0 : 0.42;
        }
      });
    }

    if (scanGridMat && scanBeamMesh) {
      if (scanFlashTimer > 0) {
        scanFlashTimer = Math.max(0, scanFlashTimer - dt);
        scanGridMat.color.setHex(0xef4444);
        scanGridMat.opacity = 0.65;
        scanBeamMesh.material.opacity = 0.52;
        scanBeamMesh.position.y = SCAN_Y + Math.sin(elapsed * 18) * 0.28;
        if (scannerGlowSprite) scannerGlowSprite.material.opacity = 0.68;
      } else {
        scanGridMat.color.setHex(0xef4444);
        scanGridMat.opacity = lightsBoost ? 0.48 : (uiState.cameraOn ? 0.36 : 0.24);
        scanBeamMesh.material.opacity = lightsBoost ? 0.16 : 0.0;
        if (scannerGlowSprite) scannerGlowSprite.material.opacity = lightsBoost ? 0.44 : (uiState.cameraOn ? 0.28 : 0.16);
      }
    }
    if (bayAccentLight) {
      const targetBayInt = lightsBoost ? 2.1 : (activeSubsystem === "servo" || activeSubsystem === "electronics" ? 1.35 : 0.65);
      bayAccentLight.intensity += (targetBayInt - bayAccentLight.intensity) * Math.min(1, dt * 6);
    }

    // Update 3 Laci Tarik Warna-Warni, Pulsa Sonar HC-SR04, & 3 Mini Status LED Fascia
    BIN_ORDER.forEach((k, idx) => {
      const c = compartments[k];
      c.currentFill += (c.targetFill - c.currentFill) * Math.min(1, dt * 6);
      const wave = REDUCED_MOTION ? 0 : Math.sin(elapsed * 2.4 + idx * 1.7) * 0.006;
      const h = Math.max(0.05, c.currentFill * COMP_MAX_H + wave);
      c.fillMesh.scale.y = h;
      c.fillCap.position.y = COMP_BASE_Y + h + 0.012;

      // Update visibilitas & elevasi tumpukan 3D variasi sampah di dalam laci sesuai kapasitas %!
      if (c.pileItems) {
        const pileTop = Math.max(0.07, h - 0.09);
        for (let pi = 0; pi < c.pileItems.length; pi++) {
          const item = c.pileItems[pi];
          const vis = c.currentFill >= item.thr;
          item.mesh.visible = vis;
          if (vis) {
            item.mesh.position.y = Math.min(pileTop, Math.max(0.07, item.yFrac * COMP_MAX_H));
          }
        }
      }

      // Animasi 2 cincin pulsa sonar ultrasonik HC-SR04 turun ke permukaan sampah (fillCap)
      if (c.sonarRings) {
        const srX = c.meta.x + c.sensorAssy.position.x;
        const srY = 1.60 + c.sensorAssy.position.y;
        const srZ = -0.32 + c.sensorAssy.position.z;
        const capX = c.meta.x + c.compAssy.position.x;
        const capY = (COMP_BASE_Y + h + 0.04) + c.compAssy.position.y;
        const capZ = 0.04 + c.compAssy.position.z;
        const canPulse = srY > capY + 0.08;

        for (let ri = 0; ri < c.sonarRings.length; ri++) {
          const sr = c.sonarRings[ri];
          sr.mesh.visible = canPulse;
          if (!canPulse) continue;
          const u = REDUCED_MOTION ? (0.32 + ri * 0.36) : ((elapsed * 0.68 + idx * 0.23 + sr.phaseOffset) % 1);
          sr.mesh.position.set(
            srX + (capX - srX) * u,
            srY + (capY - srY) * u,
            srZ + (capZ - srZ) * u
          );
          const sc = 0.60 + u * 2.05;
          sr.mesh.scale.set(sc, sc, 1);
          sr.mat.opacity = REDUCED_MOTION ? 0.2 : Math.sin(u * Math.PI) * (xrayMode ? 0.65 : 0.40);
        }
      }

      const fHex = c.urgensi === "Angkut" ? 0xef4444 : c.urgensi === "Waspada" ? 0xf59e0b : c.meta.fillHex;
      const capHex = c.urgensi === "Angkut" ? 0xfca5a5 : c.urgensi === "Waspada" ? 0xfde68a : c.meta.accentHex;
      _tmpColor.setHex(fHex);
      c.fillMat.color.lerp(_tmpColor, Math.min(1, dt * 5));
      c.fillMat.emissive.lerp(_tmpColor, Math.min(1, dt * 5));
      _tmpColor.setHex(capHex);
      c.fillCapMat.color.lerp(_tmpColor, Math.min(1, dt * 5));

      // Update 3 Mini Status LED pada Fascia Miring (Hijau Aman | Kuning Waspada | Merah Angkut)
      const ledMul = lightsBoost ? 1.45 : 1.0;
      if (c.fasciaLeds && c.fasciaLeds.length === 3) {
        const isWarn = c.urgensi === "Waspada" || c.urgensi === "Angkut" || c.currentFill >= 0.55;
        const isCrit = c.urgensi === "Angkut" || c.currentFill >= 0.80;
        const pulseCrit = !REDUCED_MOTION && c.urgensi === "Angkut" ? (0.7 + Math.abs(Math.sin(elapsed * 6.5)) * 1.5) : 1.7;
        c.fasciaLeds[0].emissiveIntensity = 1.45 * ledMul;
        c.fasciaLeds[1].emissiveIntensity = (isWarn ? 1.55 : 0.12) * ledMul;
        c.fasciaLeds[2].emissiveIntensity = (isCrit ? pulseCrit : 0.10) * ledMul;
      }
      if (c.ledHalo) {
        _tmpColor.setHex(URGENCY_LED[c.urgensi] || URGENCY_LED.Aman);
        c.ledHalo.material.color.lerp(_tmpColor, Math.min(1, dt * 6));
        c.ledHalo.material.opacity = (!REDUCED_MOTION && c.urgensi === "Angkut" ? 0.42 + Math.abs(Math.sin(elapsed * 6.5)) * 0.35 : 0.24) * ledMul;
      }
    });

    // Animasi Overlay X-Ray Blueprint (aliran mekanis spline + pulsa sinyal trace PCB 90°)
    if (xrayMode && xrayFlowGroup) {
      BIN_ORDER.forEach(k => {
        const fp = xrayFlowPaths[k];
        if (!fp) return;
        const isActive = diverterAnim.activeKey === k;
        fp.tubeMat.opacity = isActive ? 0.92 : 0.36;
        const spd = isActive ? 0.62 : 0.24;
        for (let b = 0; b < fp.beads.length; b++) {
          const bd = fp.beads[b];
          const u = (bd.offset + (REDUCED_MOTION ? 0 : elapsed * spd)) % 1;
          fp.curve.getPointAt(u, _tmpVecA);
          bd.mesh.position.copy(_tmpVecA);
          bd.mesh.scale.setScalar(isActive ? 1.38 : 0.92);
        }
      });

      for (let t = 0; t < xraySignalTraces.length; t++) {
        const tr = xraySignalTraces[t];
        let dist = ((tr.phase + (REDUCED_MOTION ? 0.25 : elapsed * tr.speed)) % 1) * tr.totalLen;
        for (let s = 0; s < tr.segLens.length; s++) {
          const sl = tr.segLens[s];
          if (dist <= sl || s === tr.segLens.length - 1) {
            const frac = sl > 0.0001 ? Math.min(1, Math.max(0, dist / sl)) : 0;
            tr.dotMesh.position.lerpVectors(tr.points[s], tr.points[s + 1], frac);
            break;
          }
          dist -= sl;
        }
      }
    }

    // Update Animasi Sampah 3 Tahap: 1 Lubang Atas Kiri -> Bilik Laser -> Corong Servo Tengah -> Laci Tarik Warna
    const scOffX = assyScannerRef ? assyScannerRef.position.x : 0;
    const scOffY = assyScannerRef ? assyScannerRef.position.y : 0;
    const scOffZ = assyScannerRef ? assyScannerRef.position.z : 0;
    for (let i = sortingItems.length - 1; i >= 0; i--) {
      const it = sortingItems[i];
      it.t += dt;
      it.mesh.rotation.y += dt * 3.2;
      it.mesh.rotation.x += dt * 2.1;

      const compObj = compartments[it.key];
      const cOffX = compObj.compAssy ? compObj.compAssy.position.x : 0;
      const cOffY = compObj.compAssy ? compObj.compAssy.position.y : 0;
      const cOffZ = compObj.compAssy ? compObj.compAssy.position.z : 0;
      const surfaceY = COMP_BASE_Y + compObj.currentFill * COMP_MAX_H + cOffY;
      const scanPosX = SCAN_X + scOffX;
      const scanPosY = SCAN_Y + scOffY;
      const scanPosZ = SCAN_Z + scOffZ;

      if (it.stage === "enter") {
        // Jatuh masuk dari atas lubang kiri ke Bilik Laser Segmentasi
        const p = Math.min(1, it.t / 0.42);
        const e = easeInOutCubic(p);
        it.mesh.position.set(
          (SCAN_X - 0.14 + scOffX) + 0.14 * e,
          (4.15 + scOffY) + (scanPosY - (4.15 + scOffY)) * e,
          (SCAN_Z - 0.06 + scOffZ) + 0.06 * e
        );
        if (p >= 1) { it.stage = "scan"; it.t = 0; }
      } else if (it.stage === "scan") {
        // Berhenti sejenak di bilik laser pemindai (0.45 detik) + percikan laser holografik
        if (!it.sparkled) {
          it.sparkled = true;
          spawnScanSparkles(BIN_META[it.key].accentHex, 8);
        }
        it.mesh.position.set(scanPosX, scanPosY + Math.sin(it.t * 14) * 0.03, scanPosZ);
        if (it.t >= 0.45) { it.stage = "route"; it.t = 0; }
      } else {
        // Meluncur ke poros servo tengah lalu diarahkan ke laci Hijau/Biru/Merah
        const p = Math.min(1, it.t / 0.62);
        const targetFinalX = it.targetX + cOffX;
        const targetFinalZ = 0.04 + cOffZ;
        if (p < 0.38) {
          const q = easeInOutCubic(p / 0.38);
          it.mesh.position.set(
            scanPosX + (0 - scanPosX) * q,
            scanPosY + (SERVO_Y - scanPosY) * q,
            scanPosZ + (-0.05 - scanPosZ) * q
          );
        } else {
          const q = easeInOutCubic((p - 0.38) / 0.62);
          it.mesh.position.set(
            targetFinalX * easeOutCubic(Math.min(1, q * 1.25)),
            SERVO_Y + (surfaceY - SERVO_Y) * (q * q),
            -0.05 + (targetFinalZ + 0.05) * q
          );
        }
        if (p >= 1) {
          spawnSplashEffect(compObj);
          stationGroup.remove(it.mesh);
          disposeObject(it.mesh);
          sortingItems.splice(i, 1);
        }
      }
    }

    // Update riak, partikel percikan, & partikel laser holografik scanner
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i]; r.age += dt;
      const p = r.age / r.maxAge;
      if (p >= 1) { stationGroup.remove(r.mesh); r.mesh.geometry.dispose(); r.mesh.material.dispose(); ripples.splice(i, 1); }
      else { const s = 1 + easeOutCubic(p) * 3.5; r.mesh.scale.set(s, s, 1); r.mesh.material.opacity = (1 - p) * 0.85; }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i]; pt.age += dt;
      const p = pt.age / pt.maxAge;
      if (p >= 1) { stationGroup.remove(pt.mesh); pt.mesh.geometry.dispose(); pt.mesh.material.dispose(); particles.splice(i, 1); }
      else {
        pt.vy -= 6.2 * dt;
        pt.mesh.position.x += pt.vx * dt; pt.mesh.position.y += pt.vy * dt; pt.mesh.position.z += pt.vz * dt;
        pt.mesh.scale.setScalar(Math.max(0.01, 1 - p)); pt.mesh.material.opacity = (1 - p) * 0.9;
      }
    }
    for (let i = scanSparkles.length - 1; i >= 0; i--) {
      const sp = scanSparkles[i]; sp.age += dt;
      const p = sp.age / sp.maxAge;
      if (p >= 1) { stationGroup.remove(sp.mesh); sp.mesh.geometry.dispose(); sp.mesh.material.dispose(); scanSparkles.splice(i, 1); }
      else {
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        sp.mesh.rotation.y += dt * 7.5;
        sp.mesh.rotation.x += dt * 5.0;
        const pulse = Math.sin(p * Math.PI);
        sp.mesh.scale.setScalar(Math.max(0.01, pulse * 1.15));
        sp.mesh.material.opacity = pulse * 0.92;
      }
    }

    // Raycaster Interaktif
    if (pointerLocal.inside) {
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      const nextHit = hits.length ? hits[0].object.userData.interact : null;
      const changed = (nextHit ? nextHit.action : null) !== (hoveredHit ? hoveredHit.action : null);

      if (changed) {
        hoveredHit = nextHit;
        containerEl.style.cursor = nextHit ? "pointer" : "grab";
        if (tooltipEl) {
          if (nextHit) {
            tooltipPos.init = false; updateTooltipContent(nextHit);
            tooltipEl.hidden = false; tooltipEl.classList.add("show");
          } else { tooltipEl.classList.remove("show"); tooltipEl.hidden = true; }
        }
      }
      if (hoveredHit && tooltipEl && !tooltipEl.hidden) {
        if (hoveredHit.kind === "bin") updateTooltipContent(hoveredHit);
        positionTooltip();
      }
    }

    renderer.render(scene, camera);

    // 3D-to-2D Projected Engineering Callout Pins (pushed live to HUD when enabled!)
    if (calloutsEnabled && window.SmartWasteHUD && typeof window.SmartWasteHUD.renderCallouts === "function") {
      window.SmartWasteHUD.renderCallouts(getCalloutScreenPositions());
    }
  }

  // ==========================================================================
  // API Publik & Init (Studio PBR / Wireframe / Kampus + Subsystem Isolation + Callouts)
  // ==========================================================================
  function tweenCameraTo(presetName, keepPresetLabel) {
    if (!ready) return;
    const { pos, target } = getResponsivePreset(presetName, camera.aspect);
    camAnim.startPos = camera.position.clone(); camAnim.endPos = pos;
    camAnim.startTarget = controls.target.clone(); camAnim.endTarget = target;
    camAnim.t = 0; camAnim.active = true;
    if (!keepPresetLabel && CAMERA_PRESETS[presetName]) {
      activePreset = presetName;
      ["front", "iso", "servo", "top"].forEach(k => updateButton3D(k, { active: k === activePreset }));
    }
  }

  function setCameraPreset(name) {
    if (!ready) return;
    const key = CAMERA_PRESETS[name] ? name : "hero";
    activePreset = key;
    if (key === "servo" && activeSubsystem === "exterior" && !explodeMode && !xrayMode) {
      servoAutoGhost = true;
      activeSubsystem = "servo";
      refreshStationVisualState();
    } else if (key !== "servo" && servoAutoGhost) {
      servoAutoGhost = false;
      if (activeSubsystem === "servo") {
        activeSubsystem = "exterior";
        refreshStationVisualState();
      }
    }
    tweenCameraTo(key, true);
    notifyHUD();
  }

  function focusPhysicalDevice() {
    if (renderMode === "wireframe") {
      renderMode = "showcase";
      if (ready) applyRenderModeEnv();
    }
    if (xrayMode) {
      xrayMode = false;
      if (ready) applyXRayMode(false);
    }
    servoAutoGhost = false;
    activeSubsystem = "exterior";
    explodeTarget = 0;
    explodeMode = false;
    drawersOpen = false;
    activePreset = "physical";
    if (ready) {
      refreshStationVisualState();
      tweenCameraTo("physical", true);
    }
    notifyHUD("WOKWI LIVE · FISIK PERANGKAT ECOSORT");
    return getInspectionState();
  }

  function applyRenderModeEnv() {
    if (!scene || !renderer) return;
    const isCampus = renderMode === "campus";
    if (studioWorldGroup) studioWorldGroup.visible = !isCampus;
    if (campusWorldGroup) campusWorldGroup.visible = isCampus;

    if (isCampus) {
      scene.background = null;
      scene.fog = new THREE.FogExp2(0xd0e6f4, 0.0052);
      if (outdoorEnvMap) scene.environment = outdoorEnvMap;
      renderer.toneMappingExposure = 0.98;
      if (hemiLightRef) { hemiLightRef.color.setHex(0xbbe4ff); hemiLightRef.groundColor.setHex(0x626b5c); hemiLightRef.intensity = 0.78; }
      if (sunLightRef) {
        sunLightRef.position.set(14.0, 20.0, 12.0);
        sunLightRef.intensity = 1.32;
        sunLightRef.shadow.camera.left = -22; sunLightRef.shadow.camera.right = 22;
        sunLightRef.shadow.camera.top = 18; sunLightRef.shadow.camera.bottom = -18;
        sunLightRef.shadow.camera.near = 2; sunLightRef.shadow.camera.far = 65;
        sunLightRef.shadow.camera.updateProjectionMatrix();
      }
      if (skyFillRef) { skyFillRef.color.setHex(0x9bd3f8); skyFillRef.intensity = 0.36; }
    } else {
      const studioHex = renderMode === "wireframe" ? 0xe7ebf0 : 0xe3e5e8;
      scene.background = new THREE.Color(studioHex);
      scene.fog = new THREE.FogExp2(studioHex, 0.0115);
      if (studioEnvMap) scene.environment = studioEnvMap;
      renderer.toneMappingExposure = 1.04;
      if (hemiLightRef) { hemiLightRef.color.setHex(0xffffff); hemiLightRef.groundColor.setHex(0xb8c0ca); hemiLightRef.intensity = 0.92; }
      if (sunLightRef) {
        sunLightRef.position.set(7.5, 12.5, 8.5);
        sunLightRef.intensity = 1.48;
        sunLightRef.shadow.camera.left = -5.5; sunLightRef.shadow.camera.right = 5.5;
        sunLightRef.shadow.camera.top = 5.5; sunLightRef.shadow.camera.bottom = -5.5;
        sunLightRef.shadow.camera.near = 1; sunLightRef.shadow.camera.far = 32;
        sunLightRef.shadow.camera.updateProjectionMatrix();
      }
      if (skyFillRef) { skyFillRef.color.setHex(0xcbe8ff); skyFillRef.intensity = 0.52; }
    }
    refreshStationVisualState();
  }

  function setRenderMode(mode) {
    const valid = mode === "wireframe" || mode === "campus" ? mode : "showcase";
    const prev = renderMode;
    renderMode = valid;
    if (ready) {
      applyRenderModeEnv();
      // Saat masuk Kampus Live dari Hero studio, arahkan kamera ke sudut depan penuh UNESA + Logo!
      if (valid === "campus" && prev !== "campus" && activePreset === "hero") {
        setCameraPreset("front");
      } else if (valid === "showcase" && prev === "campus" && activePreset === "front") {
        setCameraPreset("hero");
      }
    }
    if (window.SmartWasteAudio && typeof window.SmartWasteAudio.playToggleMode === "function" && prev !== valid) {
      window.SmartWasteAudio.playToggleMode(valid !== "showcase");
    }
    notifyHUD();
    return renderMode;
  }

  function setSubsystem(id) {
    const allowed = new Set(["exterior", "intake", "servo", "electronics", "bins", "sensors", "exploded"]);
    const next = allowed.has(id) ? id : "exterior";
    const prev = activeSubsystem;
    servoAutoGhost = false;
    activeSubsystem = next;

    if (next === "exploded") {
      explodeTarget = 1;
      explodeMode = true;
      if (ready) {
        updateButton3D("explode", { sub: "ON", active: true });
        refreshStationVisualState();
        tweenCameraTo("iso", false);
      }
    } else {
      if (prev === "exploded" && next === "exterior") {
        explodeTarget = 0;
        explodeMode = false;
        if (ready) updateButton3D("explode", { sub: "OFF", active: false });
      }
      if (ready) {
        refreshStationVisualState();
        if (next === "exterior") {
          setCameraPreset(renderMode === "campus" ? "front" : "hero");
        } else if (next === "servo") {
          setCameraPreset("servo");
        } else if (SUBSYSTEM_CAMERAS[next]) {
          tweenCameraTo(next, true);
        }
      }
    }

    if (window.SmartWasteAudio && typeof window.SmartWasteAudio.playToggleMode === "function" && prev !== next) {
      window.SmartWasteAudio.playToggleMode(next !== "exterior");
    }
    notifyHUD();
    return activeSubsystem;
  }

  function setExplodeFactor(t) {
    const clamped = Math.max(0, Math.min(1, Number(t) || 0));
    explodeTarget = clamped;
    explodeMode = clamped > 0.02;
    if (clamped >= 0.95 && activeSubsystem === "exterior") activeSubsystem = "exploded";
    else if (clamped < 0.04 && activeSubsystem === "exploded") activeSubsystem = "exterior";
    if (ready) {
      const pct = Math.round(clamped * 100);
      updateButton3D("explode", { sub: explodeMode ? (pct === 100 ? "ON" : `${pct}%`) : "OFF", active: explodeMode });
      refreshStationVisualState();
    }
    notifyHUD(explodeMode ? `EXPLODED ASSEMBLY · ${Math.round(clamped * 100)}%` : undefined);
    return clamped;
  }

  function toggleExplode(forceState) {
    const next = typeof forceState === "boolean" ? forceState : !explodeMode;
    explodeMode = next;
    explodeTarget = next ? 1 : 0;
    if (next && activeSubsystem === "exterior") activeSubsystem = "exploded";
    else if (!next && activeSubsystem === "exploded") activeSubsystem = "exterior";
    if (ready) {
      updateButton3D("explode", { sub: explodeMode ? "ON" : "OFF", active: explodeMode });
      refreshStationVisualState();
    }
    if (window.SmartWasteAudio && typeof window.SmartWasteAudio.playToggleMode === "function") {
      window.SmartWasteAudio.playToggleMode(explodeMode);
    }
    notifyHUD();
    return explodeMode;
  }

  function toggleXRay(forceState) {
    xrayMode = typeof forceState === "boolean" ? forceState : !xrayMode;
    if (ready) {
      applyXRayMode(xrayMode);
      updateButton3D("xray", { sub: xrayMode ? "BLUEPRINT" : "NORMAL", active: xrayMode });
    }
    if (window.SmartWasteAudio && typeof window.SmartWasteAudio.playToggleMode === "function") {
      window.SmartWasteAudio.playToggleMode(xrayMode);
    }
    notifyHUD();
    return xrayMode;
  }

  function setActuator(name, bool) {
    const on = Boolean(bool);
    if (name === "drawers") {
      drawersOpen = on;
      if (window.SmartWasteAudio && typeof window.SmartWasteAudio.playToggleMode === "function") {
        window.SmartWasteAudio.playToggleMode(on);
      }
      notifyHUD(on ? "PULL-OUT BINS · EXTENDED" : "PULL-OUT BINS · RETRACTED");
      return drawersOpen;
    }
    if (name === "hatch") {
      hatchHoldOpen = on;
      if (on) {
        openIntakeHatch();
      } else if (intakeAnim.phase === "hold" || intakeAnim.phase === "opening") {
        intakeAnim.phase = "closing";
        intakeAnim.startAngle = intakeAnim.angle;
        intakeAnim.t = 0;
      }
      if (window.SmartWasteAudio && typeof window.SmartWasteAudio.playToggleMode === "function") {
        window.SmartWasteAudio.playToggleMode(on);
      }
      notifyHUD(on ? "INTAKE HATCH · OPEN" : "INTAKE HATCH · SEALED");
      return hatchHoldOpen;
    }
    if (name === "lights") {
      lightsBoost = on;
      if (window.SmartWasteAudio && typeof window.SmartWasteAudio.playUiSwitch === "function") {
        window.SmartWasteAudio.playUiSwitch(on);
      }
      notifyHUD(on ? "SCANNER LIGHTS · HIGH" : "SCANNER LIGHTS · STD");
      return lightsBoost;
    }
    if (name === "xray") {
      return toggleXRay(on);
    }
    return false;
  }

  function getCalloutScreenPositions() {
    if (!ready || !camera || !containerEl) return [];
    const w = containerEl.clientWidth || 1;
    const h = containerEl.clientHeight || 1;
    const out = [];
    for (let i = 0; i < calloutAnchors.length; i++) {
      const a = calloutAnchors[i];
      a.anchorObj.getWorldPosition(_tmpVecA);
      _tmpVecA.project(camera);
      const sx = (_tmpVecA.x * 0.5 + 0.5) * w;
      const sy = (-_tmpVecA.y * 0.5 + 0.5) * h;
      const visible = _tmpVecA.z > -1 && _tmpVecA.z < 1 && sx >= 14 && sx <= w - 14 && sy >= 14 && sy <= h - 14;
      out.push({
        id: a.id,
        code: a.code,
        title: a.title,
        detail: a.detail,
        x: Math.round(sx),
        y: Math.round(sy),
        visible,
        color: a.color,
        subsystem: a.subsystem
      });
    }
    return out;
  }

  function setCalloutsEnabled(bool) {
    calloutsEnabled = Boolean(bool);
    if (window.SmartWasteHUD && typeof window.SmartWasteHUD.renderCallouts === "function") {
      window.SmartWasteHUD.renderCallouts(calloutsEnabled ? getCalloutScreenPositions() : []);
    }
    notifyHUD(calloutsEnabled ? "3D CALLOUTS · ACTIVE" : undefined);
    return calloutsEnabled;
  }

  function toggleAudio(forceState) {
    let on;
    if (window.SmartWasteAudio) {
      if (typeof forceState === "boolean" && typeof window.SmartWasteAudio.setEnabled === "function") {
        on = !!window.SmartWasteAudio.setEnabled(forceState);
      } else if (typeof window.SmartWasteAudio.toggle === "function") {
        on = !!window.SmartWasteAudio.toggle();
      } else {
        on = getAudioEnabled();
      }
    } else {
      audioFallbackOn = typeof forceState === "boolean" ? forceState : !audioFallbackOn;
      on = audioFallbackOn;
    }
    if (ready) {
      updateButton3D("audio", { sub: on ? "ON" : "OFF", active: on });
    }
    notifyHUD();
    return on;
  }

  function getInspectionState() {
    return {
      view: activePreset,
      renderMode,
      subsystem: activeSubsystem,
      explodeFactor: explodeTarget,
      exploded: explodeMode,
      xray: xrayMode,
      calloutsOn: calloutsEnabled,
      drawersOpen,
      hatchOpen: hatchHoldOpen,
      lightsOn: lightsBoost,
      servoDeg: currentServoDeg,
      audioOn: getAudioEnabled(),
      autoRotate
    };
  }

  function syncAll(stateObj) {
    if (!ready || !stateObj) return;
    BIN_ORDER.forEach(k => {
      const s = stateObj[k], c = compartments[k];
      if (!s || !c) return;
      const nextFill = Math.max(0.03, Math.min(1, s.fill / 100));
      if (c.prevTargetFill - nextFill > 0.25 && nextFill <= 0.06) {
        drawerPeekTimer = 1.35; // Laci sempat meluncur keluar singkat saat dikosongkan!
      }
      c.prevTargetFill = nextFill;
      c.targetFill = nextFill;
      c.urgensi = s.urgensi || "Aman";
    });
  }

  function syncUiState(partial) {
    Object.assign(uiState, partial || {});
    if (!ready) return;
    if (camMiniLcd) {
      drawMiniLcd(
        camMiniLcd,
        uiState.cameraOn ? "AI LIVE" : (uiState.mode === "mqtt" ? "MQTT SYNC" : "AI READY"),
        uiState.cameraOn ? "SCANNING…" : "KLIK KAMERA",
        uiState.cameraOn ? "#22c55e" : "#38bdf8"
      );
    }
  }

  function updateCameraFeed(videoCanvas, info) {
    if (!ready) return;
    if (camMiniLcd && info) {
      const active = !!info.active;
      const line1 = active ? "AI LIVE" : (info.demoKind ? BIN_META[info.demoKind].title : "STANDBY");
      const line2 = active ? (info.cooldown > 0 ? "COOLDOWN" : "DETECTING") : "ECOSORT AI";
      drawMiniLcd(camMiniLcd, line1, line2, active ? "#22c55e" : "#38bdf8");
    }
  }

  function toggleAutoRotate() {
    autoRotate = !autoRotate;
    updateButton3D("rotate", { sub: autoRotate ? "ON" : "OFF", active: autoRotate });
    notifyHUD();
    return autoRotate;
  }

  function init(container, tooltip, getState, onAction) {
    if (ready || !container || typeof THREE === "undefined") return false;
    containerEl = container; tooltipEl = tooltip; getStateFn = getState; onActionFn = onAction;

    _tmpColor = new THREE.Color();
    _tmpVecA = new THREE.Vector3();
    _tmpVecB = new THREE.Vector3();

    const w = container.clientWidth || 820, h = container.clientHeight || 720;
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xd0e6f4, 0.0052);
    clock = new THREE.Clock();
    raycaster = new THREE.Raycaster();

    camera = new THREE.PerspectiveCamera(39, w / h, 0.1, 160);
    const initCam = getResponsivePreset(activePreset, w / h);
    camera.position.copy(initCam.pos);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    studioEnvMap = buildStudioEnvMap(renderer);
    outdoorEnvMap = buildOutdoorEnvMap(renderer);
    scene.environment = studioEnvMap;

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.065;
    controls.target.copy(initCam.target);
    controls.minDistance = 1.0; controls.maxDistance = 30.0;
    controls.minPolarAngle = 0.16; controls.maxPolarAngle = Math.PI * 0.475;
    controls.autoRotateSpeed = 0.75;
    controls.update();

    hemiLightRef = new THREE.HemisphereLight(0xffffff, 0xb8c0ca, 0.92);
    scene.add(hemiLightRef);

    sunLightRef = new THREE.DirectionalLight(0xfffaf0, 1.48);
    sunLightRef.position.set(7.5, 12.5, 8.5);
    sunLightRef.castShadow = true;
    sunLightRef.shadow.mapSize.width = 2048; sunLightRef.shadow.mapSize.height = 2048;
    sunLightRef.shadow.camera.near = 1; sunLightRef.shadow.camera.far = 32;
    sunLightRef.shadow.camera.left = -5.5; sunLightRef.shadow.camera.right = 5.5;
    sunLightRef.shadow.camera.top = 5.5; sunLightRef.shadow.camera.bottom = -5.5;
    sunLightRef.shadow.bias = -0.0004;
    sunLightRef.shadow.normalBias = 0.02;
    scene.add(sunLightRef);

    skyFillRef = new THREE.DirectionalLight(0xcbe8ff, 0.52);
    skyFillRef.position.set(-10.0, 7.5, -8.0);
    scene.add(skyFillRef);

    // 1A. Studio PBR Cyclorama (default 'showcase' / 'wireframe')
    studioWorldGroup = createStudioCycloramaWorld();
    scene.add(studioWorldGroup);

    // 1B. Kampus UNESA Ketintang World (100% utuh, tampil penuh saat mode 'campus'!)
    campusWorldGroup = new THREE.Group();
    createUnesaCampusWorld(campusWorldGroup);
    campusWorldGroup.visible = false;
    scene.add(campusWorldGroup);

    // 2. Bangun Stasiun SmartWaste 1-Lubang 3-Kompartemen MENGHADAP +Z + Lampu Aksen Internal Bay
    stationGroup = new THREE.Group();
    stationGroup.scale.setScalar(STATION_SCALE);
    stationGroup.position.set(0, 0.12, -0.35);
    bayAccentLight = new THREE.PointLight(0xe0f2fe, 0.65, 4.2, 1.6);
    bayAccentLight.position.set(0.15, 2.25, 0.25);
    stationGroup.add(bayAccentLight);
    scene.add(stationGroup);
    createUnifiedSmartWasteMachine();

    // Terapkan environment awal sesuai renderMode ('showcase')
    applyRenderModeEnv();

    // Event Listener Pointer & Raycast
    let downPos = null;
    container.addEventListener("pointerdown", e => { downPos = { x: e.clientX, y: e.clientY }; });
    container.addEventListener("pointermove", e => {
      const rect = container.getBoundingClientRect();
      pointerLocal.x = e.clientX - rect.left; pointerLocal.y = e.clientY - rect.top;
      pointerLocal.inside = true;
      pointerNdc.x = (pointerLocal.x / rect.width) * 2 - 1;
      pointerNdc.y = -(pointerLocal.y / rect.height) * 2 + 1;
    });
    container.addEventListener("pointerleave", () => {
      pointerLocal.inside = false; hoveredHit = null; container.style.cursor = "grab";
      if (tooltipEl) { tooltipEl.classList.remove("show"); tooltipEl.hidden = true; }
    });
    container.addEventListener("click", e => {
      if (!downPos || Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 7) return;
      const rect = container.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (!hits.length) return;
      const target = hits[0].object.userData.interact;
      if (!target) return;
      if (target.kind === "button" && target.id) pressButtonVisual(target.id);
      if (target.action === "toggle-explode") { toggleExplode(); return; }
      if (target.action === "toggle-xray") { toggleXRay(); return; }
      if (target.action === "toggle-audio") {
        const enabled = toggleAudio();
        if (enabled && window.SmartWasteAudio && typeof window.SmartWasteAudio.playButtonClick === "function") {
          window.SmartWasteAudio.playButtonClick();
        }
        return;
      }
      if (target.kind === "button" && window.SmartWasteAudio && typeof window.SmartWasteAudio.playButtonClick === "function") {
        window.SmartWasteAudio.playButtonClick();
      }
      if (target.action && target.action.startsWith("cam:")) { setCameraPreset(target.action.slice(4)); return; }
      if (target.action === "toggle-rotate") { toggleAutoRotate(); return; }
      if (typeof onActionFn === "function") onActionFn(target.action, target);
    });

    let lastAspect = w / h;
    const onResize = () => {
      const nw = container.clientWidth, nh = container.clientHeight;
      if (!nw || !nh) return;
      const nextAspect = nw / nh;
      camera.aspect = nextAspect; camera.updateProjectionMatrix(); renderer.setSize(nw, nh);
      if (Math.abs(nextAspect - lastAspect) > 0.18) { lastAspect = nextAspect; setCameraPreset(activePreset); }
    };
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(onResize).observe(container);
    else window.addEventListener("resize", onResize);

    ready = true;
    const initAudio = getAudioEnabled();
    updateButton3D("audio", { sub: initAudio ? "ON" : "OFF", active: initAudio });
    notifyHUD();
    animate();
    return true;
  }

  window.SmartWaste3D = {
    init,
    syncAll,
    syncUiState,
    updateCameraFeed,
    triggerDrop,
    showDemoScan,
    setCameraPreset,
    focusPhysicalDevice,
    toggleAutoRotate,
    toggleExplode,
    toggleXRay,
    toggleAudio,
    setRenderMode,
    setSubsystem,
    setExplodeFactor,
    setActuator,
    setCalloutsEnabled,
    getCalloutScreenPositions,
    getInspectionState,
    getCatalog: () => BIN_META,
    pickVariant: (key, variantId) => resolveWasteVariant(key, variantId),
    isReady: () => ready
  };
})();

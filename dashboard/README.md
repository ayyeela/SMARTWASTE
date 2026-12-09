# EcoSort : Smart Waste Management System

Dashboard interaktif 3D **EcoSort : Smart Waste Management System** berbasis **Three.js Studio PBR & Kampus UNESA Ketintang**, **Computer Vision AI (Teachable Machine)**, **Decision Tree Urgency Prediction**, dan **IoT ESP32 (Wokwi + MQTT HiveMQ)**.

Menampilkan perangkat fisik 3D **EcoSort Smart Sorting Bin** (panel surya atas, 1 lubang masuk AI scanner, kamera AI terintegrasi, gerbang pemilah servo 3-sumbu `0°/90°/180°`, internal `ESP32-WROOM`, sensor ultrasonik `HC-SR04`, dan 3 laci *pull-out* berkode warna) lengkap dengan **UI Swiss-Industrial**, panel mengambang **AI Vision Camera** & **EcoSort Telemetry**, serta mode split-screen **Wokwi ESP32**.

---

## Fitur Utama

- **EcoSort 3D Studio PBR, Wireframe CAD, & Kampus Live UNESA**
  - **01 Showcase (Studio PBR):** Latar studio siklorama terang, bayangan lembut *contact-AO*, material PBR industri, isolasi subsistem selektif (`Exterior`, `AI Intake`, `Servo`, `ESP32`, `Bins`, `Sensors`, `Exploded`), `X-Ray Blueprint`, `Pull-Out Bins`, `Intake Hatch`, slider `Exploded Assembly 0%–100%`, dan `3D Engineering Callouts`.
  - **02 Wireframe:** Mode teknis garis CAD (`EdgesGeometry`) untuk inspeksi struktur mekanik.
  - **Kampus Live (UNESA Ketintang):** Memunculkan lingkungan kampus UNESA Ketintang lengkap dengan gedung utama berlogo resmi UNESA (`logo-unesa.jpg`), trotoar, lalu lintas motor, pejalan kaki, dan *Live Telemetry Dock*.
- **Mode Split-Screen Wokwi ESP32 (Fokus Fisik 3D)**
  - Klik tombol **Wokwi** di kanan atas untuk membuka simulator rangkaian ESP32 Wokwi berdampingan langsung dengan fokus kamera tengah pada perangkat fisik 3D EcoSort secara bersih tanpa gangguan overlay hero.
- **Arsitektur 1 Lubang Masuk → Pemilah Servo 3 Arah → 3 Pull-Out Bins**
  - Satu lubang masuk tunggal di bagian atas terhubung ke bilik laser segmentasi merah dan pemilah servo bermotor internal (`0°` Organik · `90°` Nonorganik · `180°` Residu) menuju 3 laci *pull-out* transparan berisi 18 variasi model 3D sampah nyata, sensor `HC-SR04`, dan animasi pulsa sonar.
- **Floating AI Vision Camera (`#camPopup`) & EcoSort Telemetry (`#telPopup`)**
  - **AI Vision Camera (pintasan `K`):** Webcam Teachable Machine live (`2zIpLkkjb`) dengan grid segmentasi merah `6×5`, ambang kepercayaan `≥ 85%`, stabilitas 5 frame, cooldown 3 detik, otomatis mengabaikan kelas `bukan sampah`, plus tombol **Scan Uji 18 Item**.
  - **EcoSort Telemetry (pintasan `T`):** Ringkasan 4-KPI live, pipeline 4 tahap, 3 kartu kompartemen dengan jarak `HC-SR04 (cm)`, laju pengisian (`%/j`), estimasi penuh, definisi, tombol `Kosongkan`, status koneksi MQTT, dan log aktivitas real-time.
- **Prediksi Urgensi Pengangkutan (Decision Tree)**
  - Menggunakan model Decision Tree lokal ([model.js](model.js)) dengan **akurasi uji 97,88%** untuk memprediksi status tiap kompartemen (`Aman`, `Waspada`, `Angkut`) dan memicu notifikasi audio Web Audio API saat memasuki `Angkut`.

---

## Klasifikasi Sampah & 18 Variasi Model 3D

| No | Kategori | Label Model / MQTT | Arah Servo | Definisi | 6 Variasi Model 3D |
|---:|---|---|---|---|---|
| 1 | **ORGANIK** | `organik` | **0° (Kiri)** | Sisa bahan dari makhluk hidup (manusia, hewan, dan tumbuhan) yang terurai alami. | 1. Kulit Pisang<br>2. Sisa Buah Apel<br>3. Daun Kering & Ranting<br>4. Tulang Ikan<br>5. Sisa Sayuran & Wortel<br>6. Cangkang Telur Pecah |
| 2 | **NONORGANIK** | `anorganik` | **90° (Tengah)** | Material nonorganik bersih bernilai daur ulang: botol plastik bersih, kertas, dan kaleng. | 1. Botol Plastik Bersih (PET)<br>2. Botol Plastik Hijau Bersih<br>3. Kertas Bekas & Catatan<br>4. Kertas Remas Bersih<br>5. Kaleng Minuman Aluminium<br>6. Kaleng Minuman Bersih |
| 3 | **RESIDU** | `residu` | **180° (Kanan)** | Sampah sisa yang sulit terurai & tidak bernilai jual. | 1. Puntung Rokok<br>2. Permen Karet Bekas<br>3. Debu Sapu<br>4. Lakban / Stiker Bekas<br>5. Pecahan Keramik<br>6. Perabotan Rusak Berat |

---

## Pintasan Keyboard

| Tombol | Fungsi |
|---|---|
| `Space` | Jalankan **Scan Uji 18 Item** |
| `K` | Buka / tutup popup **AI Vision Camera** |
| `T` | Buka / tutup popup **EcoSort Telemetry** |
| `D` | Buka / tutup laci **Pull-Out Bins** |
| `E` | Toggle **Exploded Assembly** |
| `X` | Toggle **Wireframe CAD** |
| `C` | Siklus preset sudut kamera (`Hero 3/4`, `Fisik 3D`, `Depan`, `Isometrik`, `Servo Macro`, `Top-Down`) |
| `R` | Reset ke tampilan **Hero Exterior** |
| `Esc` | Tutup semua popup & menu |

---

## Integrasi AI, Decision Tree, & MQTT Wokwi

| Parameter | Nilai Default |
|---|---|
| **URL Proyek Wokwi** | `https://wokwi.com/projects/482368336638451713` |
| **Broker MQTT (WSS)** | `wss://broker.hivemq.com:8884/mqtt` |
| **Topic MQTT (`BASE`)** | `smartwaste/kel-11-LiterasiDigital-123` |
| **Model Teachable Machine** | `https://teachablemachine.withgoogle.com/models/2zIpLkkjb/` |
| **Tinggi Tempat Sampah (`H`)** | `30 cm` |
| **Akurasi Decision Tree** | `97,88%` (`0.9788`) |

---

## Cara Menjalankan Secara Lokal

```bash
python -m http.server 8000
```

Buka di browser modern: `http://localhost:8000/index.html`

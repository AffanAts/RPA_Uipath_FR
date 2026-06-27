# 🛰️ NOC Monitoring Automation — Daily Report Bot

> **RPA bot (UiPath) yang mengumpulkan data monitoring jaringan dari 3 sumber (Grafana, ManageEngine OpManager, PRTG), mendeteksi anomali secara otomatis, mengambil screenshot dashboard, lalu menyusun & mengirim laporan harian ke grup WhatsApp.**

![Platform](https://img.shields.io/badge/Platform-UiPath_Studio_26.x-FA4616?logo=uipath&logoColor=white)
![Language](https://img.shields.io/badge/Expression-VB.NET-512BD4?logo=dotnet&logoColor=white)
![Type](https://img.shields.io/badge/Type-Attended_Process-blue)
![Status](https://img.shields.io/badge/Status-Portfolio_Demo-success)

> ⚠️ **Catatan portofolio:** Semua data sensitif (IP, URL, kredensial, nama klien) pada repo ini sudah **diganti dengan nilai dummy**. Workflow tetap utuh secara struktur, tetapi tidak akan terhubung ke server manapun tanpa konfigurasi ulang. Repo ini ditujukan untuk **mendemonstrasikan keterampilan otomasi**, bukan untuk dijalankan apa adanya.

---

## 📌 Daftar Isi
- [Masalah yang Diselesaikan](#-masalah-yang-diselesaikan)
- [Solusi](#-solusi)
- [Arsitektur](#-arsitektur)
- [Alur Kerja End-to-End](#-alur-kerja-end-to-end)
- [3 Modul Utama](#-3-modul-utama)
- [Teknik & Skill yang Ditunjukkan](#-teknik--skill-yang-ditunjukkan)
- [Struktur Folder](#-struktur-folder)
- [Cara Menjalankan](#-cara-menjalankan)
- [Tech Stack](#-tech-stack)

---

## 🎯 Masalah yang Diselesaikan

Tim **NOC (Network Operations Center)** harus membuat laporan kondisi infrastruktur setiap shift. Secara manual, prosesnya:

1. Buka Grafana → cek belasan panel (CPU, Memory, Availability, Packet Loss, Response Time) untuk ratusan VM/perangkat.
2. Buka OpManager → cek widget device availability, CPU, memory per-lokasi.
3. Buka PRTG → cek status link SDWAN (Internet & MPLS, Up/Down/Paused).
4. Screenshot satu per satu, ketik rangkuman, tempel ke grup WhatsApp.

➡️ **Memakan waktu 30–45 menit per laporan, berulang setiap shift, dan rawan human error.**

---

## ✅ Solusi

Sebuah bot RPA yang melakukan **semuanya secara otomatis** dalam hitungan menit:

| Langkah | Otomasi |
|---|---|
| 🔌 **Ambil data** | Query Grafana via HTTP API (Prometheus), OpManager via REST API, PRTG via map view |
| 🧠 **Deteksi anomali** | Parsing JSON, cek threshold (mis. Memory > 70%, Packet Loss > 10%, Response Time > 500ms, deteksi "no-data glitch") |
| 📸 **Screenshot** | Ambil gambar dashboard otomatis untuk lampiran visual |
| 📝 **Susun laporan** | Gabungkan teks + emoji status (✅ / ⚠️) + mapping caption per gambar dari Excel |
| 📲 **Kirim** | Tempel laporan & gambar ke grup WhatsApp secara berurutan |

---

## 🏗️ Arsitektur

```mermaid
flowchart TD
    START([▶️ Main.xaml]) --> MENU{Input Dialog<br/>Pilih mode}
    MENU -->|1 · Grafana + OpManager| CLR
    MENU -->|2 · Grafana saja 🧪| CLR
    MENU -->|3 · OpManager saja 🧪| CLR
    MENU -->|4 · WA saja ♻️ pakai data terakhir| WA

    CLR[🧹 Hapus & buat ulang folder Data/] --> ALL

    subgraph ALL [Ambil data berurutan — tiap modul: screenshot dulu → lalu API → tulis ke notepad]
      direction TB
      OPM[🖥️ OpManager] --> PRTG[🌐 PRTG] --> GRAF[📊 Grafana]
    end

    OPM  -.->|FetchOpman.txt| F[(Data/*.txt)]
    PRTG -.->|PRTG_Report.txt| F
    GRAF -.->|FetchData.txt| F
    GRAF --> WA

    F --> WA
    MAP[(🗂️ Mapping.xlsx)] -.->|atur urutan gambar/caption| WA
    WA[📲 WA.xaml<br/>Kirim teks + screenshot ke WhatsApp]
```

**Pola desain:** orchestrator (`Main.xaml`) — setelah mode dipilih — **menghapus & membuat ulang folder `Data/`** (mode 1/2/3), lalu memanggil modul secara **berurutan: OpManager → PRTG → Grafana**. Tiap modul **screenshot dashboard dulu, baru ambil data via API**, dan menulis hasilnya ke file teks di `Data/`. Terakhir `WA.xaml` membaca ketiga file + `Mapping.xlsx` (penentu **urutan gambar & caption** mana yang dikirim) lalu mengirim ke WhatsApp.

Mode lain dipakai praktis di lapangan: `2` (Grafana saja) & `3` (OpManager saja) untuk **testing per-modul**, sedangkan `4` langsung kirim WA memakai **data hasil run terakhir** — berguna kalau pengiriman sebelumnya keburu error. **Modular & loosely-coupled** — tiap modul bisa dijalankan & diuji sendiri.

---

## 🔄 Alur Kerja End-to-End

```mermaid
sequenceDiagram
    participant U as User
    participant M as Main.xaml
    participant O as Modul OpManager
    participant P as Modul PRTG
    participant G as Modul Grafana
    participant F as Data/*.txt
    participant W as WA.xaml
    participant WA as WhatsApp

    U->>M: Pilih mode (1–4)
    Note over M: Mode 1/2/3 → hapus & buat ulang folder Data/
    M->>O: Invoke (mode 1 & 3)
    O->>O: Screenshot dashboard → REST API widget → parsing
    O->>F: Tulis FetchOpman.txt + screenshot
    M->>P: Invoke (mode 1)
    P->>P: Screenshot → baca map SDWAN (Up/Down/Paused)
    P->>F: Tulis PRTG_Report.txt + screenshot
    M->>G: Invoke (mode 1 & 2)
    G->>G: Screenshot → HTTP API Prometheus → deteksi anomali
    G->>F: Tulis FetchData.txt + screenshot
    M->>W: Invoke (otomatis di akhir, atau mode 4 langsung)
    W->>F: Baca *.txt + Mapping.xlsx (urutan gambar & caption)
    W->>WA: Kirim teks + gambar berurutan
    WA-->>U: ✅ Laporan terkirim
```

---

## 🧩 3 Modul Utama

Klik untuk membuka detail tiap modul 👇

<details>
<summary><b>📊 01 — Modul Grafana</b> (paling kompleks, integrasi API + parsing)</summary>

> 📂 Lihat [`01_Grafana/README.md`](01_Grafana/README.md) untuk dokumentasi lengkap.

**Inti:** mengambil metrik dari **Grafana → datasource Prometheus** lewat HTTP API (`POST /api/ds/query`), lalu memproses JSON respons untuk mendeteksi anomali pada ratusan VM.

| Sub-proses | Yang dicek |
|---|---|
| `Process_Availability` | Ketersediaan VM |
| `Process_OverallCPU` / `Process_HistoricalCPU` | Utilisasi CPU (snapshot & historis) |
| `Process_OverallMemory` / `Process_HistoricalMemory` | Utilisasi Memory (threshold > 70%) |
| `Process_ResponseTime` | Latency > 500ms |
| `Process_PacketLoss` | Packet loss > 10% |
| `Process_AppLevel` | Status per kelompok aplikasi (per daftar IP) |

Teknik kunci: **HTTP Request + Basic Auth**, **DeserializeJSON**, **JToken.SelectToken**, LINQ untuk agregasi, deteksi *no-data glitch* (jumlah datapoint < ambang).
</details>

<details>
<summary><b>🖥️ 02 — Modul OpManager</b> (REST API dinamis + UI screenshot)</summary>

> 📂 Lihat [`02_OPManager/README.md`](02_OPManager/README.md) untuk dokumentasi lengkap.

**Inti:** mengambil data widget dari **ManageEngine OpManager** lewat REST API yang URL-nya digenerate dinamis (menangkap `wsId` & `timestamp` dari traffic browser via injeksi JavaScript), lalu screenshot dashboard.

Tiap widget punya workflow sendiri (`RA_1501`, `CPU_1508`, `MEM_1509`, `AHA_1502`, `PN_BSD_1503`, `DA_1505`, `PN_STL_1546`, `SW_2401`) yang memproses raw text → ringkasan.

Teknik kunci: **Inject JS** (`getNetworkUrl_*.js`) untuk menangkap URL API dinamis, **HTTP API**, parsing teks, **screenshot dashboard** via UI Automation.
</details>

<details>
<summary><b>🌐 03 — Modul PRTG</b> (UI Automation map SDWAN)</summary>

> 📂 Lihat [`03_PRTG/README.md`](03_PRTG/README.md) untuk dokumentasi lengkap.

**Inti:** membaca **PRTG map view** untuk status link SDWAN dan menghitung jumlah Internet/MPLS yang Up / Down / Paused, lalu memformatnya menjadi laporan.

Teknik kunci: **UI Automation** pada elemen SVG map, agregasi status, **String.Format** untuk template laporan.
</details>

---

## 🛠️ Teknik & Skill yang Ditunjukkan

- ✅ **REST / HTTP API Integration** — Grafana (Prometheus query), OpManager (REST), dengan Basic Auth & retry policy
- ✅ **JSON Parsing kompleks** — Newtonsoft `JObject` / `JToken.SelectToken`, navigasi struktur `results.A.frames`
- ✅ **LINQ di VB.NET** — agregasi, `Distinct`, `Where`, threshold filtering
- ✅ **UI Automation** — screenshot dashboard, interaksi WhatsApp Web, klik elemen via Computer Vision & selector
- ✅ **JavaScript Injection** — menangkap URL API dinamis dari Performance API browser
- ✅ **Data-driven design** — `Mapping.xlsx` mengatur urutan gambar & caption (ubah laporan tanpa ubah kode)
- ✅ **Arsitektur modular** — orchestrator + modul independen + komunikasi via file
- ✅ **Error handling** — `ContinueOnError`, retry, threshold guard
- ✅ **Regex** — ekstraksi bagian laporan berdasarkan header start/end

---

## 📁 Struktur Folder

```
.
├── Main.xaml                  # 🎬 Orchestrator — entry point, menu pilihan mode
├── WA.xaml                    # 📲 Pengirim laporan ke WhatsApp (shared)
│
├── 01_Grafana/                # 📊 Modul Grafana (HTTP API + parsing anomali)
│   ├── MainGrafana.xaml        #    orchestrator modul
│   ├── SS.xaml                 #    screenshot dashboard Grafana
│   ├── FD.xaml                 #    Fetch Data — memanggil semua Process_*
│   └── Process_*.xaml          #    8 proses deteksi (CPU/Mem/Avail/Packet/RT/App)
│
├── 02_OPManager/              # 🖥️ Modul OpManager (REST API dinamis + screenshot)
│   ├── MainOPManager.xaml      #    orchestrator modul
│   ├── Screenshot.xaml         #    screenshot widget
│   └── <WIDGET>.xaml           #    RA/CPU/MEM/AHA/PN/DA/SW per widget
│
├── 03_PRTG/                   # 🌐 Modul PRTG (UI Automation map SDWAN)
│   └── PRTG_SDWAN_Monitor.xaml
│
├── Data/                      # 📄 Output sementara (laporan .txt — contoh dummy)
├── RawData/                   # 📄 Raw text antar-langkah OpManager
├── Mapping.xlsx               # 🗂️ Mapping gambar ↔ caption ↔ header laporan
├── getNetworkUrl_*.js         # 🧩 Snippet JS untuk capture URL API OpManager
│
└── _unused/                  # 🗃️ Workflow lama / eksperimen (tidak dipanggil)
```

---

## ▶️ Cara Menjalankan

> Karena kredensial sudah di-dummy, untuk menjalankan secara nyata kamu perlu mengganti konfigurasi (lihat bagian dummy di bawah).

1. Buka project di **UiPath Studio** (`project.json`).
2. Jalankan `Main.xaml`.
3. Pilih mode pada Input Dialog:

   | Pilihan | Aksi | Catatan |
   |:--:|---|---|
   | `1` | OpManager → PRTG → Grafana → kirim WA | alur lengkap produksi |
   | `2` | Grafana saja | untuk testing per-modul |
   | `3` | OpManager saja | untuk testing per-modul |
   | `4` | Kirim WhatsApp saja (pakai data hasil run terakhir) | jaga-jaga kalau pengiriman sebelumnya error |

   > ℹ️ Mode `1`/`2`/`3` **menghapus & membuat ulang folder `Data/`** dulu sebelum mengambil data, sedangkan mode `4` memakai isi `Data/` yang sudah ada. Di dalam `Main.xaml` juga ada cabang `5` (PRTG saja) yang dipakai internal untuk testing dan **tidak ditampilkan** di menu.

### 🔧 Nilai dummy yang perlu diganti untuk produksi
| Variabel | Nilai dummy saat ini |
|---|---|
| URL Grafana | `https://10.0.0.1:3000` |
| URL OpManager | `https://10.0.0.2:8060` |
| URL PRTG | `https://10.0.0.3` |
| Username / Password | `dummy.user` / `DummyPass123!` |
| Datasource UID | `dummydatasource` |
| Dashboard slug | `demo-dash` |
| Nama grup WA | `NOC GROUP` |

---

## ⚙️ Tech Stack

| Kategori | Teknologi |
|---|---|
| RPA Platform | UiPath Studio 26.x (Windows target, .NET) |
| Bahasa ekspresi | VB.NET |
| Monitoring sources | Grafana (Prometheus), ManageEngine OpManager, PRTG |
| Libraries | UiPath.WebAPI, UiPath.UIAutomation, UiPath.Excel, Newtonsoft.Json |
| Output channel | WhatsApp (UI Automation) |
| Data store | Excel (`Mapping.xlsx`), file teks |

---

<p align="center">
  <i>Dibuat sebagai bagian dari otomasi operasional NOC. Data didummy untuk keperluan portofolio.</i>
</p>

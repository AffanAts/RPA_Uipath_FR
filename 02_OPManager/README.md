# 🖥️ Modul 02 — ManageEngine OpManager

> Mengambil data widget dari **ManageEngine OpManager** lewat REST API yang URL-nya digenerate **secara dinamis**, lalu screenshot dashboard dan menulis ringkasan ke `Data/FetchOpman.txt`.

[⬅️ Kembali ke README utama](../README.md)

---

## 🎯 Tujuan modul

OpManager menampilkan widget (device availability, CPU, memory, alert, per-lokasi). Tantangannya: **URL API tiap widget mengandung `wsId` dan `timestamp` yang berubah-ubah** dan tidak diketahui sebelum dashboard dibuka. Modul ini menyelesaikannya dengan **menangkap URL API langsung dari traffic browser** menggunakan injeksi JavaScript.

---

## 🗂️ Isi folder

| File | Peran |
|---|---|
| `MainOPManager.xaml` | Orchestrator modul — buka dashboard, loop tiap widget, panggil sub-workflow |
| `Screenshot.xaml` | Screenshot widget tertentu (parameter: browser, nama widget, timestamp) |
| `RA_1501.xaml` | Resource Availability |
| `CPU_1508.xaml` | CPU utilization |
| `MEM_1509.xaml` | Memory utilization |
| `AHA_1502.xaml` | Availability & Health |
| `PN_BSD_1503.xaml` | Perangkat Network — Site 1 |
| `PN_STL_1546.xaml` | Perangkat Network — Site 2 |
| `DA_1505.xaml` | Devices Availability |
| `SW_2401.xaml` | Server Windows |
| `FD_OPM.xaml` | Helper fetch-data (standalone) |

> Tiap workflow `<WIDGET>.xaml` memproses **raw text** (disimpan sementara di `RawData/str_Raw*.txt`) menjadi ringkasan yang rapi.

---

## 🔄 Cara kerja

```mermaid
flowchart TD
    A[MainOPManager] --> B[Buka dashboard OpManager di browser]
    B --> C[Inject JS: getNetworkUrl_*.js]
    C --> D{Tangkap wsId + timestamp<br/>dari Performance API}
    D --> E[Susun URL API dinamis]
    E --> F[HTTP GET getWidgetData?widgetID=...&wsId=...]
    F --> G[Parse raw text per widget]
    G --> H[Screenshot.xaml]
    G --> I[(Data/FetchOpman.txt)]
```

### Trik inti — capture URL API dinamis

File `getNetworkUrl_Dinamis.js` dijalankan di dalam browser untuk membaca request yang **sudah terjadi** lewat Performance API:

```js
function(element, input) {
    var resources = window.performance.getEntriesByType("resource");
    // 'input' = widgetID (mis. "1501", "1503", ...)
    var findURL = resources.filter(function(r) {
        return r.name.includes("getWidgetData") && r.name.includes("widgetID=" + input);
    });
    if (findURL.length > 0) {
        // ambil timestamp dari URL terakhir
        return findURL[findURL.length - 1].name.split("_=").pop();
    }
    return "NOT_FOUND";
}
```

Hasilnya dipakai untuk merakit URL seperti:
```
https://10.0.0.2:8060/client/api/json/v2/dashboard/getWidgetData?widgetID=<ID>&wsId=<wsId>&_=<timestamp>
```

---

## 🧠 Teknik kunci

| Teknik | Implementasi |
|---|---|
| Inject JavaScript ke browser | `Inject JS Script` + Performance Resource Timing API |
| URL API dinamis | rakit `widgetID` + `wsId` + `timestamp` saat runtime |
| REST API call | `HTTP GET getWidgetData` |
| Pemrosesan teks | parsing `str_Raw*.txt` per widget → ringkasan |
| Screenshot widget | UI Automation by selector (`id='widget_holder_<ID>'`) |

---

## 📤 Output

`Data/FetchOpman.txt` — ringkasan availability & health per lokasi (data didummy), mis. `DRC-SITE1`, `DC-SITE2`.

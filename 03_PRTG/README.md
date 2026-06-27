# 🌐 Modul 03 — PRTG (SDWAN Monitoring)

> Membaca **PRTG map view** untuk status link SDWAN, menghitung jumlah Internet & MPLS yang **Up / Down / Paused**, lalu memformatnya menjadi laporan `Data/PRTG_Report.txt`.

[⬅️ Kembali ke README utama](../README.md)

---

## 🎯 Tujuan modul

PRTG memonitor ratusan link SDWAN cabang. Modul ini merangkum **kesehatan jaringan SDWAN dalam satu pandangan**: berapa link Internet & MPLS yang aktif, mati, atau di-pause.

---

## 🗂️ Isi folder

| File | Peran |
|---|---|
| `PRTG_SDWAN_Monitor_fixed (2).xaml` | Workflow utama — baca map, hitung status, format laporan |
| `MainPRTG.xaml` | Varian/standalone runner (tidak dipanggil orchestrator utama) |

---

## 🔄 Cara kerja

```mermaid
flowchart LR
    A[Buka PRTG map view] --> B[Baca elemen SVG map<br/>status tiap sensor]
    B --> C{Klasifikasi}
    C -->|Up| U[hitung Up]
    C -->|Down| D[hitung Down]
    C -->|Paused| P[hitung Paused]
    U & D & P --> F[String.Format template]
    F --> G[(Data/PRTG_Report.txt)]
```

1. Buka **map view** PRTG (`/public/mapshow.htm?id=<mapId>`).
2. **UI Automation** membaca elemen map (`id='mapelement_*'`, `id='mapsvg'`) untuk menentukan status tiap link.
3. Hitung agregat per kategori (Internet vs MPLS) × status (Up/Down/Paused).
4. Format laporan dengan `String.Format`:
   ```vb
   String.Format(
     "*SDWAN Monitoring Demo Bank*{0}{0}INTERNET{0}Up: {1}{0}Down: {2}{0}Paused: {3}{0}{0}MPLS{0}Up: {4}{0}Down: {5}{0}Paused: {6}",
     Environment.NewLine,
     int_Internet_Up, int_Internet_Down, int_Internet_Paused,
     int_MPLS_Up, int_MPLS_Down, int_MPLS_Paused)
   ```

---

## 🧠 Teknik kunci

| Teknik | Implementasi |
|---|---|
| UI Automation pada SVG map | baca elemen `mapelement_*` via selector |
| Agregasi status | counter Up/Down/Paused per tipe link |
| Templating laporan | `String.Format` dengan placeholder `{0}` = newline |

---

## 📤 Output

`Data/PRTG_Report.txt` (data didummy):

```
*SDWAN Monitoring Demo Bank*

INTERNET
Up: 231
Down: 1
Paused: 5

MPLS
Up: 222
Down: 0
Paused: 6
```

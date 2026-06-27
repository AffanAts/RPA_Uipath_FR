# 📊 Modul 01 — Grafana

> Mengambil metrik infrastruktur dari **Grafana (datasource Prometheus)** lewat HTTP API, lalu mendeteksi anomali pada ratusan VM/perangkat dan menulis ringkasannya ke `Data/FetchData.txt`.

[⬅️ Kembali ke README utama](../README.md)

---

## 🎯 Tujuan modul

Modul ini adalah yang **paling kompleks** karena murni berbasis **API + data processing** (bukan sekadar UI automation). Ia menjawab pertanyaan: *"Dalam 4 jam terakhir, apakah ada VM yang CPU/Memory tinggi, response time lambat, packet loss besar, atau datanya hilang?"*

---

## 🗂️ Isi folder

| File | Peran |
|---|---|
| `MainGrafana.xaml` | Orchestrator modul → memanggil `SS.xaml` lalu `FD.xaml` |
| `SS.xaml` | **S**creen**S**hot — ambil gambar panel dashboard Grafana |
| `FD.xaml` | **F**etch **D**ata — memanggil semua `Process_*.xaml` secara berurutan |
| `Process_Availability.xaml` | Cek ketersediaan VM |
| `Process_OverallCPU.xaml` | CPU snapshot (kondisi terakhir) |
| `Process_HistoricalCPU.xaml` | CPU historis (4 jam) |
| `Process_OverallMemory.xaml` | Memory snapshot, threshold **> 70%** |
| `Process_HistoricalMemory.xaml` | Memory historis |
| `Process_ResponseTime.xaml` | Latency **> 500 ms** |
| `Process_PacketLoss.xaml` | Packet loss **> 10%** |
| `Process_AppLevel.xaml` | Status per kelompok aplikasi (per daftar IP) |

---

## 🔄 Cara kerja

```mermaid
flowchart LR
    A[MainGrafana] --> B[SS.xaml<br/>screenshot panel]
    A --> C[FD.xaml]
    C --> D1[Process_Availability]
    C --> D2[Process_OverallCPU]
    C --> D3[Process_OverallMemory]
    C --> D4[Process_PacketLoss]
    C --> D5[Process_ResponseTime]
    C --> D6[...]
    D1 & D2 & D3 & D4 & D5 & D6 --> E[(Data/FetchData.txt)]
```

### Langkah tiap `Process_*`

1. **Susun query Prometheus** sebagai JSON body. Contoh (Memory):
   ```jsonc
   {
     "queries": [{
       "refId": "A",
       "datasource": { "uid": "dummydatasource" },
       "expr": "100 * (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes))",
       "format": "table",
       "maxDataPoints": 1000
     }],
     "from": "now-4h", "to": "now", "step": "15s"
   }
   ```

2. **HTTP Request** `POST /api/ds/query?ds_type=prometheus`
   - Auth: **Basic** (`dummy.user` / `DummyPass123!`)
   - Header: `x-panel-id`, `x-dashboard-uid: demo-dash`
   - **Retry policy**: 3x untuk status 408/429/500/502/503/504
   - `DisableSslVerification` (server pakai self-signed cert)

3. **Deserialize JSON** → `JObject`, navigasi `results.A.frames`.

4. **Loop tiap frame (VM)** dan terapkan logika deteksi:
   ```vb
   ' Ambil IP dari label (buang :9100 exporter port)
   item.SelectToken("schema.fields[1].labels.instance").ToString.Replace(":9100","").Trim

   ' Hitung jumlah datapoint unik → deteksi "no-data glitch"
   item.SelectToken("data.values[0]").Select(Function(x) x.ToString).Distinct().Count

   ' Cek apakah ada nilai > threshold
   item.SelectToken("data.values[1]").Where(Function(v) v IsNot Nothing AndAlso IsNumeric(v.ToString)).Any(Function(v) CDbl(v.ToString) > 70)
   ```

5. **Bangun ringkasan** dengan emoji status (✅ jika aman) + daftar IP bermasalah, lalu tulis ke file.

---

## 🧠 Teknik kunci

| Teknik | Implementasi |
|---|---|
| HTTP API + Basic Auth | `NetHttpRequest` dengan `NetworkCredential(...).SecurePassword` |
| Parsing JSON bersarang | `JToken.SelectToken("results.A.frames")` |
| LINQ agregasi | `.Distinct().Count`, `.Where(...).Any(...)` |
| Deteksi *no-data glitch* | jumlah datapoint unik di bawah ambang → data dianggap hilang |
| Resiliensi | retry policy + `ContinueOnError` |

---

## 📤 Output

File `Data/FetchData.txt` (contoh — semua IP sudah didummy):

```
*VM Overall Availability (1) - Last 4 Hours* ✅
...
-----RESPONSE TIME------
*Response Time - Last 4 Hours*
There are several response time more than 500ms on IPs :
- 192.168.x.x
...
-----PACKET LOSS------
*Packet Loss - Last 4 Hours*
There are several packet loss more than 10% on IPs :
- 192.168.x.x
```

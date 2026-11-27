# VCPL — Phòng thí nghiệm ảo xây dựng
Phòng thí nghiệm ảo 3D/4D về cơ học kết cấu, địa kỹ thuật, vật liệu và hệ thống UAV/Robot/Điện tử — chạy hoàn toàn trên trình duyệt, không cần cài đặt máy chủ.

## Chạy ứng dụng ngay

- **Chạy trực tuyến (khuyên dùng):** [Mở VCPL Online](https://nguyennhan181226-art.github.io/construction-physics-lab/) *(bật GitHub Pages trỏ tới `dist/` hoặc file `index.html` ở thư mục gốc)*
- **Chạy offline trên máy:** Tải tệp `dist/index.html` (hoặc `index.html`) về máy rồi nháy đúp mở bằng Chrome / Edge / Firefox.

### Thao tác nhanh trong 30 giây
1. **Chọn bài thí nghiệm** ở thanh thả trên cùng bên trái (62 phòng thí nghiệm thuộc 12 nhóm).
2. **Chỉnh thông số** ở cột trái — với 8 bài hỗ trợ Phần tử hữu hạn (`EXP-02, 03, 07, 12, 15, 36, 40, 51`), kéo tham số **`Mức trung thực`** lên **`2`** để chuyển từ công thức gốc sang giải FE.
3. Bấm **`Chạy`** (hoặc phím **`Space`**) để mô phỏng; kéo chuột để xoay mô hình 3D; dùng **`←` / `→`** để tua từng bước và **`R`** để đặt lại góc nhìn.
4. Dùng các nút trên thanh công cụ để mở **Vật liệu**, **Nghiên cứu** (quét tham số, Monte Carlo, Sobol), **Sổ TN** (xuất PDF/LaTeX), **Tiêu chuẩn** (TCVN/EC2/ACI) và **Dữ liệu chuẩn**.

## Cấu trúc

```
core/        Lõi tính toán thuần (không phụ thuộc giao diện) — chạy được trong Node, Worker, trình duyệt
  num.js       PRNG có mầm, Φ / Φ⁻¹ (sai số tương đối < 1.2e-7), chia đôi, nội suy, phân vị
  concrete.js  Kent–Park, Mander (bê tông bó), crack band (Bažant–Oh), Gc/h, CDP một trục (Lee–Fenves rút gọn)
  fiber.js     Mặt cắt thớ RC, M–κ, dầm (tích phân độ cong + khớp dẻo), cột conson P-Δ có kiểm tra hội tụ
  soil.js      Cam-Clay cải tiến (Sloan: bước con thích ứng + sửa trôi mặt dẻo), CU/CD/oedometer; hóa lỏng CSR–N
  uq.js        Latin Hypercube, phân phối chuẩn/log-chuẩn, Sobol (S1, ST + KTC bootstrap), β & P_f + KTC bootstrap
  opt.js       Nelder–Mead có biên, đa điểm khởi tạo (LHS), MCMC Metropolis thích ứng, hiệu chỉnh Bayes (ask–tell)
  jobs.js      runJob(JSON) → JSON có provenance (mô hình, phiên bản, mầm, tham số, thời điểm)
  codes.js     Kiểm tra dầm uốn / cột nén đúng tâm theo TCVN 5574:2018, EN 1992-1-1, ACI 318-19 + tổ hợp tải, kèm điều khoản
  notebook.js  Bản ghi bất biến (SHA-256 của nội dung chuẩn hoá), phát hiện sửa đổi, so sánh, xuất LaTeX
  benchmarks.js Thư viện dữ liệu chuẩn: nghiệm giải tích kiểm chứng được + khung nhập dữ liệu công bố (DOI bắt buộc)
  *.test.js    25 test đối chiếu nghiệm giải tích / sách giáo khoa / tính tay theo tiêu chuẩn
src/         Giao diện (Vite): main.js, styles.css (Tailwind build), three-global.js, core-worker.js, app/legacy.js
cli/         vcpl.js (headless JSON in → JSON out), vcpl.py (gọi từ Python/Jupyter)
dist/        index.html — bản offline 1 file (~1.5 MB), mở trực tiếp bằng trình duyệt, không cần mạng
```

## Nền tảng v3: thí nghiệm khai báo, bộ giải tổng quát, xác minh, uy tín

| Bước | Có gì (đã chạy & có test) | Tệp |
|---|---|---|
| 1. Mô tả khai báo | Schema `vcpl.model/1`: tham số + biểu thức `=…`, vật liệu, tiết diện, lưới, phần tử, liên kết, tải không đổi/tham chiếu, phân tích, cảm biến, đầu ra. 56 manifest `vcpl.lab/1` (một tệp/phòng). EXP-01 dựng lại từ JSON trùng bản gốc (lệch ≤ 5·10⁻⁴ MPa, đúng sai số làm tròn); EXP-51 có thêm mức L2 từ JSON. Phòng thứ 55 **EXP-FE**: người dùng viết mô hình JSON. | `core/model.js`, `core/schema/`, `models/*.json`, `labs/*.json` |
| 2. Vật liệu plugin | Giao diện chung `response(ε, trạng thái) → {σ, E_t, trạng thái mới}`: đàn hồi, thép song tuyến tính động học, **Menegotto–Pinto**, bê tông **CDP** (Kent–Park/Mander + crack band), **dính bám–trượt fib MC2010**, công thức tự viết, mã JS tự viết, đàn hồi phẳng; `registerMaterial()` cho plugin; lab điểm vật liệu `materialPoint()` + giao thức tải | `core/materials.js` |
| 3. Bộ giải tổng quát | Thanh đồng xoay, dầm-cột thớ theo chuyển vị (tuyến tính / P-Δ), Q4; Newton–Raphson + tìm kiếm đường; điều khiển tải / chuyển vị (hệ mở rộng, qua được điểm đỉnh) / độ dài cung Crisfield (qua snap-back); bước thích ứng; Newmark / HHT-α; khuếch tán 1D (cố kết Terzaghi, nhiệt, clo) | `core/fe.js`, `core/diffusion.js` |
| 4. Hạ tầng | Bộ giải thưa PCG + LU; lõi và kịch bản chạy trong Web Worker | `core/fe.js`, `src/core-worker.js` |
| 5. Lưới | Lưới chữ nhật Q4 tham số, chia đoạn dầm, tiết diện thớ BTCT; crack band theo bề rộng vùng | `core/mesh.js` |
| 6. Xác minh tự động | 17 bài: tiếp tuyến vật liệu, patch test Q4, hội tụ O(h²), PL³/3EI, khuếch đại P-Δ, von Mises arc-length, điều khiển chuyển vị qua đỉnh, Newmark/HHT, cộng hưởng, erfc, Terzaghi, CN bậc 2. Tệp golden chặn mọi lệch > 10⁻⁶ | `core/verify.test.js`, `core/golden.test.js`, `tools/golden.mjs` |
| 7. Kiểm chứng | Tách tập hiệu chỉnh/kiểm tra, bias, CoV, xu hướng theo biến (r, p), sai số mô hình kiểu KOH rút gọn + độ phủ trên tập kiểm tra | `core/validation.js`, `tools/validation_report.mjs` |
| 8. Bất định nâng cao | FORM (HL-RF), subset simulation, GP có cận sai số, học chủ động | `core/reliability.js` |
| 9. Sáng tạo | Cửa sổ kịch bản JS (Worker), NSGA-II, EnKF, xuất OpenSees (Tcl) | `core/design.js`, 🔬 → ⌨ Kịch bản JS |
| 10. Uy tín | Hạng A/B/C, mức L0–L3, miền hiệu lực tự kiểm, cảnh báo; ghi vào Sổ TN và báo cáo | `core/credibility.js` |

**Kết quả kiểm chứng hiện tại** (`npm run report`): EXP-51 trên 95 cột PEER bias 0,873, CoV 10%, tập kiểm tra 0,873; dải sai số mô hình 95% phủ 94% tập kiểm tra; xu hướng theo n (r = −0,52) và ρl (r = −0,36).

**Sửa lệch cột lực dọc lớn (EXP-51)**
- Chẩn đoán ([`column_bias.mjs`](tools/datasets/column_bias.mjs), [`column_peak_origin.mjs`](tools/datasets/column_peak_origin.mjs)):
  - Ba thay đổi cơ học không đổi kết quả (bias vẫn 0,872–0,873, r(n) ≈ −0,52): lõi tính tới tim cốt đai, k_e Mander cho tiết diện chữ nhật (k_e thật trung bình 0,58 chứ không phải 0,75), và cả hai cùng lúc.
  - Thiếu hụt có ở cả pha trước và sau khi vỏ bong, và tăng theo n.
  - Dữ liệu không đủ để tách các cơ chế còn lại: bê tông bó thêm bởi móng hoặc khối giữa, cường độ bê tông cao hơn khi có gradient biến dạng, cách quy đổi P·Δ trong dữ liệu.
- Cách sửa: số hạng sai số mô hình theo n, ln(đo/mô hình) = 0,043 + 0,351·n + ε với σ = 0,086. Hệ số ước lượng trên tập chẵn, kiểm trên tập lẻ.
- Kết quả trên tập kiểm tra:

  | | Trước | Sau hiệu chỉnh |
  |---|---|---|
  | bias | 0,873 | **0,994** |
  | CoV | 10,2% | **8,6%** |
  | r(n) | −0,54 | **−0,04** |
  | độ phủ dải 95% | — | **96%** |

- Trong EXP-51: tham số `corr` (mặc định bật, chỉ áp cho mức L1). Đường xanh là bản đã hiệu chỉnh, đường cam là mô hình gốc. Ô KPI ghi H_max kèm dải 95%. Ô uy tín ghi rõ đây là hiệu chỉnh thống kê, không phải vật lý mới. EXP-47 bias 0,998, CoV 2,5% (4 điểm). EXP-01: R² hình dạng trung vị 0,975 (không phải dự báo độc lập).

**Đợt hoàn thiện L2: phần tử theo lực + khớp dẻo**
- `ForceBeam` (Spacone 1996) dùng tích phân Gauss–Lobatto 3–6 điểm hoặc khớp dẻo Gauss–Radau cải tiến (Scott & Fenves 2006). Phần tử có hai cơ chế dự phòng khi Newton tiếp tuyến không hội tụ: chuyển sang lặp bằng độ cứng ban đầu, và chia nhỏ gia số.
- Xuất OpenSees: `forceBeamColumn` với `beamIntegration HingeRadau` hoặc `Lobatto`.
- Vật liệu CDP có thêm chính quy hóa nén `Gc` / `hc`. Bộ giải tĩnh có tiêu chí dừng khi sụp đổ (`stopBelow`) và giới hạn số bước (`maxSteps`).
- Xác minh:
  - Một phần tử cho kết quả đàn hồi chính xác, với cả Lobatto lẫn khớp dẻo.
  - Mô men trong phần tử bằng đúng tĩnh học.
  - H_max của 1 phần tử theo lực lệch dưới 6% so với 10 phần tử theo chuyển vị, và đi được tới drift 6%.
- Với Lobatto, kết quả sau đỉnh phụ thuộc số điểm tích phân (H ở drift 4% từ 44 đến 131 kN). Với khớp dẻo l_p = 0,08L + 0,022·f_y·d_b thì kết quả khách quan theo l_p vật lý. EXP-51 mức L2 dùng 1 phần tử theo lực có khớp dẻo.
- Kiểm chứng trên 95 cột PEER:

  | | L1 | L2 |
  |---|---|---|
  | bias | 0,873 | 0,865 |
  | CoV | **10%** | 17% |
  | xu hướng theo n | r = −0,52 | r = −0,74 |

  L2 chạy hết 69/95 cột; số còn lại dừng sau đỉnh, trong vùng sụp đổ. **Để dự báo H_max vẫn nên dùng L1** (kèm hiệu chỉnh theo n). Mức L2 dùng để xem nội lực dọc cột và sụp đổ do P-Δ.

**Chuyển phòng cũ sang FE (L2).** 7 phòng có thêm mức L2 dựng từ JSON (`models/EXP-xx-L2.json`, ánh xạ trong `models/labs-l2.js`). Chọn bằng tham số «Mức trung thực» = 2 trong bảng tham số; mức 1 giữ công thức gốc (L0). Mỗi mô hình có test so nghiệm kín hoặc tiêu chuẩn, và có trong golden.

| Phòng | Mô hình L2 | Đối chứng (test tự động) | L0 | L2 |
|---|---|---|---|---|
| EXP-02 dầm BTCT 4 điểm | 12 phần tử thớ | ACI 6·M_n/L ±15% (FE +8%: tái bền, cốt nén, bó) | 219 | 229 kN |
| EXP-03 kéo thép | thanh, thép có thềm chảy | f_y, f_u đúng tham số | 575 | 575 MPa |
| EXP-07 SDOF động | Newmark, thép song tuyến | biên độ ổn định ±3% | 43,0 | 38,2 |
| EXP-12 cọc ngang | 40 phần tử + lò xo Winkler | Hetényi ±1% | 9,13 | 9,16 mm |
| EXP-15 dầm dán FRP | 12 phần tử thớ, FRP đứt ở ε_fd | ACI 440.2R tương thích biến dạng ±15% | 215 | 227 kN |
| EXP-36 khuếch tán clo | Fick 1D, D(t) | erfc ±1% (50, 100 năm), ±4% (10 năm) | 1,97 | 1,96 % |
| EXP-40 cột CFST | thớ + P-Δ, cong ban đầu L/300 | EN 1994 χ·N_pl ±5% (L = 6, 10 m) | 9753 | 10591 kN |

- Lỗi công thức L0 tìm ra khi đối chứng và đã sửa:
  - EXP-02: lực cốt nén cộng hai lần (+35%).
  - EXP-12: T sai thứ nguyên, nhân hệ số p hai lần, hệ số tùy ý (sai ~4 lần).
  - EXP-15: bỏ khối nén bê tông; giả định FRP đứt trong khi bê tông ép vỡ trước.
  - EXP-40: η_c áp cả khi λ̄ > 0,5.
- Lỗi vật liệu: CDP giữ 1% độ cứng kéo sau nứt (σ_t ≈ 2 MPa ở ε = 0,9%), làm dầm mạnh thêm ~15%. Thêm tham số `dtMax`; dầm dùng 0,99999. Mặc định vẫn 0,99, vì hạ xuống làm cột mảnh mất hội tụ ở đỉnh và để kết quả cột PEER đã kiểm định không đổi.
- Còn lệch: EXP-07 L0 cao hơn nghiệm giải tích ~12%, chưa sửa. EXP-40 L = 3 m: FE cao hơn EN 1994 9%.
- Các phòng còn lại chưa chuyển: phần lớn là hiện tượng không phải bài toán kết cấu thanh/khuếch tán 1D (âm, nhiệt, chất lưu, hóa…), hoặc cần phần tử chưa có (vỏ, 3D, tiếp xúc).

**Nhóm 11 — UAV, Điện tử – Viễn thông & Robot; Nhóm 12 — Công trình bảo vệ.** Lõi thuần nằm ở `core/electronics.js`, `core/mechatronics.js`, `core/px4-fc.js` và `core/blast.js`; mẫu lắp ráp ở `core/hw-templates.js`; kiểm thử ở `core/hw.test.js`.

| Phòng | Nội dung | Độ tin cậy |
|---|---|---|
| UAV | Lắp ráp bằng code (pin, PDB, ESC, BLDC, cánh, FC, GPS, thu phát). Tính điểm làm việc động cơ–cánh, T/W, ga treo, thời gian bay. Mô phỏng bay 6 bậc tự do với firmware sửa được: bản port JS bộ điều khiển đa cánh PX4. | C |
| ELEC | Mạch kiểu SPICE (MNA: R, C, L, nguồn DC/SIN/PULSE, diode/LED, op-amp; `.tran … uic`, `.probe`). Lắp board linh kiện thật kèm bộ kiểm tra điện. | B |
| COMM | Quỹ đường truyền với module thật (SX1276 LoRa, SiK, ELRS, nRF24, Wi-Fi ESP32): FSPL, log-distance, độ nhạy LoRa theo SF, BER, vùng Fresnel kèm độ cong Trái Đất. | B |
| RCAR | Xe dò line: ESP32 + L298N/TB6612 + động cơ TT + TCRT5000 + HC-SR04. Firmware API Arduino chạy trên đúng các chân đã nối dây. Board lỗi điện thì không chạy. | C |
| ODRI | Giàn thử 1 chân trên ray: khớp ODRI, giới hạn dòng và sức phản điện, động lực học Lagrange, firmware mô-men 1 kHz. | C |
| EXP-54 | Tường BTCT chịu nổ: áp lực Kinney–Graham, phản xạ, SDOF Biggs, góc xoay so với mức hư hại ASCE 59, khoảng lùi tối thiểu. Chỉ phục vụ thiết kế phòng vệ. | B |

- Bộ kiểm tra lắp ráp bắt các lỗi: quá áp (cháy), thiếu áp, chưa chung GND, chập nguồn, mức logic 5 V vào chân 3,3 V, trùng địa chỉ I²C, SDA↔SCL, TX↔TX, ESC–động cơ, quá dòng ổn áp hoặc pin (C-rating), ổn áp tuyến tính quá nóng.
- Mã nguồn mở được dùng (chỉ port thuật toán, không chép nguyên mã):
  - **PX4 Autopilot (BSD-3):** chuỗi PositionControl → AttitudeControl → RateControl, giữ tên và giá trị tham số mặc định; hệ trục ENU. Ghi nguồn ở `core/px4-fc.js`.
  - **ODRI (BSD-3):** thông số khối truyền động và chân Solo.
  - **LeRobot (Apache-2.0):** nút xuất dữ liệu theo bố cục LeRobotDataset v2 (meta + episode JSONL; đổi sang parquet bằng pandas).
  - **ArduPilot (GPLv3):** không chép mã, để app không bị buộc theo giấy phép GPL.
- Không làm phòng nghiên cứu, thiết kế vũ khí. Phòng EXP-54 chỉ tính khả năng chịu nổ của công trình.
- Bảng lắp ráp kéo-thả (`src/app/hw-board.js`, nút «🧩 Mở bảng lắp ráp» ở UAV, ELEC, RCAR): kéo linh kiện từ thư viện, bấm chân → chân để nối dây, bấm dây để xóa, đổi tên hoặc địa chỉ I²C; kiểm tra điện chạy trực tiếp, khối lỗi viền đỏ. «Áp dụng» sinh lại mã `b.add`/`b.wire` kèm dòng `// @layout` (vòng lặp và chú thích của mã viết tay không được giữ).
- Thiết kế từ đầu: nút «🆕 Thiết kế mới (trống)» trên bảng. Linh kiện tùy biến BLDC_CUSTOM, PROP_CUSTOM (C_T, C_P ước lượng từ P/D và số lá), FRAME_CUSTOM (3–8 tay, sải), LIPO_CUSTOM (S, mAh, C → điện áp, dòng xả, khối lượng), DCMOTOR_CUSTOM và CHASSIS_CUSTOM; bấm vào khối để sửa thông số. Khung «Để UAV bay / xe chạy được cần» liệt kê từng thứ còn thiếu, kèm bảng chân MCU. Nút «⏚ Nối GND chung» nối mass một lần.
- Mô phỏng theo dây thật: tay k của UAV chỉ có lực đẩy khi FC.Mk → ESC.SIG → 3 pha → động cơ đã nối và có nguồn (thiếu một dây thì lật). FC_F405 có M1…M8, nên lắp được hexa/octo. Xe nhận số động cơ bất kỳ: kênh A của driver là bánh trái, kênh B là bánh phải; driver cảnh báo khi các động cơ song song kéo quá dòng. Hình 3D vẽ theo thiết kế: số tay, cỡ cánh, pin; thân xe, số bánh, vị trí cảm biến.
- Giới hạn: hệ số cánh quạt C_T, C_P là giá trị điển hình; chưa so với log bay thật, dữ liệu đo ODRI hay thí nghiệm nổ.

**Chưa làm** (mỗi mục là dự án riêng): WebAssembly/WebGPU; liên tục 3D (Hex8), đối xứng trục; phần tử theo lực có trượt thép chân cột; sơ đồ hiện cho va chạm; Biot u–p 2D, nhiệt–cơ ghép, MPM/DEM/LBM/SPH; Hardening Soil, PM4Sand, từ biến, thủy hóa; nhập IFC/DXF, lưới thích ứng; NAFEMS; PCE, mạng nơ-ron, Bayes phân tầng, SORM; trình soạn thảo đồ thị nút, Pyodide; chuyển các phòng cũ còn lại sang FE (manifest của chúng vẫn trỏ về mã JS).

**Quy trình chặn lệch**: `npm run verify` (test + golden). Dự án chưa là kho git nên chưa gắn được hook trước commit; khi dùng git, đặt `npm run verify` vào `.git/hooks/pre-commit` hoặc CI.

## Lệnh

```
npm install
npm run dev        # phát triển: http://localhost:5173
npm run build      # → dist/index.html (offline, tự chứa three.js, font, CSS)
npm test           # kiểm chứng lõi tính toán
node cli/vcpl.js --models
node cli/vcpl.js job.json --out ketqua.json      # job.json: 1 job hoặc mảng job (chạy hàng loạt)
python cli/vcpl.py
```

Ví dụ job:

```json
{ "model": "fiber.beam", "analysis": "mc", "params": { "fc": 30 },
  "dists": { "fc": { "type": "lognormal", "cov": 0.15 } }, "n": 200, "output": "Pmax", "threshold": 250, "seed": 2024 }
```

`analysis`: `single` | `sweep {key, from, to, n}` | `mc {dists, n, method: lhs|mc, output, threshold}` | `sobol {dists, n, output}` | `calibrate {keys, lo, hi, data:[{x,y}]}`.

## Sổ TN • Tiêu chuẩn • Dữ liệu chuẩn (nút trên thanh đầu)

- **📓 Sổ TN**
  - Mỗi lần ghi tạo một bản ghi bất biến gồm tham số, mầm ngẫu nhiên, phiên bản, kết quả, đường cong và mã băm SHA-256.
  - Chú thích được lưu riêng và chỉ thêm, không sửa nội dung bản ghi.
  - Bản ghi bị sửa (trong bộ nhớ trình duyệt hoặc trong file nhập) bị đánh dấu "✖ bị sửa"; khi nhập, những bản ghi không khớp mã băm bị bỏ qua.
  - So sánh nhiều lần chạy: vẽ chồng đường cong, bảng tham số khác nhau và bảng kết quả.
  - Báo cáo PDF qua lệnh In của trình duyệt. LaTeX: file `.tex` biên dịch bằng pdflatex (gói vntex) hoặc Overleaf, đồ thị vẽ bằng pgfplots.
- **📐 Tiêu chuẩn**
  - Kiểm tra dầm uốn và cột nén đúng tâm theo ba tiêu chuẩn. Mỗi đại lượng có ghi điều khoản, kèm hệ số sử dụng η.
  - Với dầm EXP-50 có so sánh thêm với kết quả mô phỏng thớ.
  - f_ck của EC2/ACI lấy gần đúng bằng 0.8·B.
  - Tổ hợp tải dùng TCVN 2737:1995. Nếu áp dụng TCVN 2737:2023 thì cần kiểm tra lại hệ số.
- **📚 Dữ liệu chuẩn**
  - 5 nghiệm giải tích kèm dung sai, cùng 17 bộ dữ liệu thí nghiệm công bố (xem phần dưới).
  - Nút "Kiểm chứng tất cả" chạy lại toàn bộ.
  - Khi nạp một bộ dữ liệu: tham số của mẫu được đưa vào bài, các điểm đo hiện thành dấu × trên biểu đồ, và RMSE, NRMSE, R² hiện ngay.
  - Muốn nhập thêm thì dùng file JSON mẫu tải từ hộp này. DOI và mô tả nguồn là bắt buộc.

## Dữ liệu thí nghiệm kèm theo (`core/datasets.js`, CC BY 4.0, ghi nguồn khi dùng lại)

| Bộ | Dùng cho | Nội dung |
|---|---|---|
| Vu C.-C. (2020). *Dataset for size effects on the mechanical behavior and the compressive failure strength of concrete.* Mendeley Data V1. [doi:10.17632/vy8prn3dfg.1](https://doi.org/10.17632/vy8prn3dfg.1) | EXP-01 | 492 đường σ–ε chia thành 3 cấp phối (F, M, C) × 4 kích thước mẫu (40×80 đến 160×320 mm). Mỗi nhóm có thống kê f_c (n, TB, độ lệch chuẩn) và đường cong của mẫu có đỉnh gần trung vị. |
| Havlásek P., Nežerka V., Bittnar P., Padevět P. (2023). *Data To: Efficient Approach to Measuring Strength and Deformation of Passively Confined Concrete.* Mendeley Data V2. [doi:10.17632/pvtwhy3fz5.2](https://doi.org/10.17632/pvtwhy3fz5.2) | EXP-47 | Đường TB của trụ 100×200: không bó và 4 kiểu bó vòng nhôm. f_yh lấy từ thí nghiệm kéo nhôm trong cùng bộ dữ liệu. |

| PEER Structural Performance Database (Berry, Parrish & Eberhard 2004), [nisee.berkeley.edu/spd](https://nisee.berkeley.edu/spd/), cùng bài gốc của từng cột | EXP-51 | 95 cột chữ nhật chịu tải lặp, phá hoại do uốn, không nối chồng thép. Mỗi cột có đường bao H–Δ (lần vượt đầu tiên, quy về lực ngang thực F_H) và đủ thông số để nạp vào bài. |

**Kiểm chứng cột trên 95 thí nghiệm** (chạy lại bằng `npm test`):
- H_max mô hình/thí nghiệm có trung bình **0.877**, COV **9.8%**, nằm trong 0.66–1.05. Như vậy mô hình thiên về an toàn khoảng 12%.
- R² trung bình 0.63. 89% số điểm đo nằm trong miền mô phỏng.
- Có tính trượt thép ở chân cột L_sp = 0.022·f_y·d_b (Priestley 2007). Nếu bỏ phần này, R² chỉ còn 0.41 và 64% điểm nằm trong miền mô phỏng.
- Đã loại 14 cột vì bảng ghi Nperp/Npar mâu thuẫn với tổng số thanh, và 1 cột vì không có file dữ liệu.
- **Luật thép chảy dẻo phẳng + tái bền** (Mander 1984; tham số `esh`, `pHard`, đặt `esh = 0` thì dùng thép song tuyến tính):
  - Hiệu chỉnh trên 48 cột, kiểm chứng trên 47 cột còn lại ([`calibrate_steel.mjs`](tools/datasets/calibrate_steel.mjs)).
  - Trên nhóm kiểm chứng, tỉ số mô phỏng/đo chỉ tăng từ 0.876 lên 0.888.
  - Bộ tham số tốt nhất nằm sát biên lưới quét, nghĩa là thép đang bị dùng để bù cho phần thiếu khác. Vì vậy **mặc định vẫn là song tuyến tính**.
- **Độ lệch đến từ vùng bê tông chịu nén** ([`bias_diagnose.mjs`](tools/datasets/bias_diagnose.mjs)):
  - Tỉ số mô phỏng/đo tương quan với n = P/(f'c·A_g), r = −0.51.
  - Theo nhóm lực dọc: 0.93 khi n < 0.1; 0.89 khi n = 0.1–0.3; 0.86 khi n = 0.3–0.5; 0.76 khi n > 0.5.
- **Điều tra bê tông** ([`concrete_diagnose.mjs`](tools/datasets/concrete_diagnose.mjs), [`one_column.mjs`](tools/datasets/one_column.mjs)). So M_max của mặt cắt với M_đáy thí nghiệm = F_H·L + P·Δ, như vậy loại được ảnh hưởng của chuyển vị và P-Δ:
  - Sức kháng mặt cắt thấp hơn thí nghiệm, tỉ số 0.845 với r(n) = −0.50. Vậy lỗi nằm ở mặt cắt, không phải ở biến dạng.
  - Trong cùng khoảng lực dọc, cấu hình DE và C lệch như nhau. Giả thuyết móng bó thêm cho vỏ không được ủng hộ.
  - Bỏ giới hạn ε_cu chỉ đưa tỉ số lên 0.856. Đổi vỏ sang Mander với ε_sp = 0.005–0.015 không giúp gì. Chỉ có giả định phi thực tế "vỏ giữ f'c mãi" mới khớp.
  - Tách lực cho cột Gill 1979 số 1: thí nghiệm đạt M max ở chuyển vị lớn (Δ = 34 mm, vỏ đã bong). Ở vùng đó lõi bó và cốt thép trong mô hình thiếu khoảng 18%.
  - Nghi vấn còn lại: mức bó lõi đang quy đổi gần đúng (ρs·0.75/0.95) thay vì dùng công thức Mander đầy đủ cho tiết diện chữ nhật (k_e theo bố trí đai, f_l theo từng phương). Chưa làm.
- **Đã sửa:** tiêu chí nén vỡ trước đây so biến dạng **mép vỏ** với ε_cu **của lõi**, kèm hệ số 1.6 tùy ý. Nay dùng biến dạng tại mép lõi bó và bỏ hệ số đó (tham số `ecuFactor`, mặc định 1). R² đường cong trung bình tăng từ 0.54 lên 0.63.
- Cơ sở dữ liệu không ghi giấy phép và tự ghi là không bảo đảm độ chính xác. Khi dùng lại phải trích dẫn bài gốc và CSDL.

Cách lấy và kiểm tra số liệu:
- Mọi số liệu đọc tự động từ file gốc, cách làm nằm trong [`tools/datasets/`](tools/datasets/README.md).
- Đối chiếu với bảng của tác giả: F4-B1-1 = 55.66 MPa (Bảng 4 ghi 55.7), F4-B1-2 = 67.80 MPa (ghi 67.8).
- Kết quả kiểm chứng: Mander dự báo f'cc của 4 kiểu bó lệch −3,4% đến +2,1% so với đo.
- Giả thiết của tôi cho bộ Havlásek: vòng nhôm phân bố đều (s = H/n), k_e theo Mander cho đai tròn, ρs = 4·t·9·n/(D·H).

## Giới hạn đã biết

- Ngoài vùng khớp dẻo, dầm thớ cho các mặt cắt chất tải lại theo nhánh tăng, chưa xét độ cứng dỡ tải.
- Phòng hóa lỏng dùng phương pháp đơn giản hóa CSR–N kết hợp đường r_u của Seed–Booker. Đây không phải mô hình UBCSAND hay PM4Sand.
- Chưa có Hardening Soil.
- three.js vẫn giữ bản r128. Đổi sang r15x trở lên sẽ thay hệ đơn vị ánh sáng và cách quản lý màu, nên phải chỉnh lại toàn bộ ánh sáng của 54 phòng.
- Các phòng cũ (EXP-01…46, robot) vẫn nằm trong `src/app/legacy.js` và chạy trên luồng chính, chia thành từng đợt. Chỉ các mô hình trong `core/` chạy được trong Worker và CLI.

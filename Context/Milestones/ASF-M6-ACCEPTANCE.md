# ASF-M6 — Biên bản nghiệm thu kỹ thuật

**M6 đạt 8/8 phân hệ trong phạm vi tạo phiên bản CSV khác chức năng theo hợp đồng yêu cầu có cấu trúc.**

Theo [kế hoạch M6](ASF-M6-PLAN.md), người dùng cấu hình cột số CSV và số chữ số thập phân qua Desktop Studio. ReportSpec được xác thực, lưu cùng kế hoạch và kết quả, truyền cho bộ kiểm thử và manifest phiên bản. M6 kế thừa phát hành/quay lui M5 và bổ sung khác biệt chức năng thực tế giữa hai phiên bản.

## Kết quả theo tám phân hệ

| Phân hệ | Nghiệm thu |
|---|---|
| ASF-ARC | PASS. ReportSpec được lưu ở plan, evidence và manifest schema 2. Dữ liệu M4/M5 và các phiên bản schema 1 còn đọc và tái kiểm thử được. SQLite integrity và foreign key check đạt. |
| ASF-AI | PASS. Run 30 sinh analysis và presentation bằng mô hình Qwen2.5-Coder cục bộ, precision 3 đúng prompt và đạt lần 1. Bài học analysis đã kiểm chứng được truy xuất. |
| ASF-ENG | PASS. ReportSpec điều phối cột CSV trong wrapper tin cậy và độ chính xác trong module AI. Mã nguồn, gói và dữ liệu decoy kiểm chứng theo cấu hình. |
| ASF-SEC | PASS. Xác thực miền giá trị, AST theo precision, wrapper theo cột và tái kiểm chứng SHA-256 trong AppContainer. 12/12 trường hợp sai bị từ chối, gồm giả mạo hợp đồng trên archive cũ. |
| ASF-QA | PASS. 50/50 Rust mặc định, 5/5 AI thật, 31/31 kiểm thử build run 30, 34/34 kiểm thử phát hành/activate UI, 3/3 kiểm thử gói độc lập. Kiểm chứng cả precision 0 và 4. |
| ASF-KM | PASS. Bài học analysis dùng chung; presentation precision 3 được kiểm chứng lưu riêng khi sửa lỗi có chủ đích và precision 4 không lấy bài học đó. |
| ASF-UI | PASS. Nhập amount/3 qua Tauri, hiển thị contract trong plan và release, Publish run 30, Activate run 24, Activate lại run 30, restart đúng phiên bản và lịch sử. |
| ASF-REL | PASS. Build desktop offline, hai gói CSV cũ/mới cùng manifest, qualification evidence và kết quả chạy độc lập với cùng dữ liệu. |

## Kiểm chứng chức năng trên dữ liệu giống nhau

| Phiên bản | Cột số | Precision | Count | Total | Min | Max | Average |
|---|---|---:|---:|---:|---:|---:|---:|
| M4/M5 run 24 | value | 2 | 3 | 600.00 | 100.00 | 300.00 | 200.00 |
| M6 run 30 | amount | 3 | 3 | 3.457 | -0.123 | 2.346 | 1.152 |

Kết quả được tạo bằng hai gói phát hành trong thư mục bàn giao, chạy trực tiếp trong AppContainer với cùng `sample.csv` có cả hai cột `value` và `amount`. Run 30 từ chối `missing-amount.csv` với mã thoát 2. Các tiến trình đã xác minh token và dọn profile sau chạy. SHA-256 của presentation.py và report.py ở run 30 khác run 24; SHA-256 analysis.py giống nhau do cùng chức năng tổng hợp.

## Kiểm thử và phát hành

| Hạng mục | Kết quả |
|---|---:|
| Rust mặc định | 50/50 |
| Rust với AI cục bộ thật | 5/5 |
| TypeScript và JavaScript | PASS |
| Module analysis và presentation run 30 | 10/10 |
| Tích hợp CLI run 30 | 10/10 |
| Gói .pyz run 30 | 11/11 |
| Publish run 30, Activate 24, Activate 30 | 12/12 + 10/10 + 12/12 |
| Trường hợp hợp đồng sai | 12/12 được từ chối |
| Hai biên precision 0 và 4 | 62/62 kiểm thử build, 24/24 tái kiểm thử |
| Kiểm thử độc lập | 3/3 |

Ca `report_revisions_requalify_their_own_contract` cho ứng viên presentation precision 2 khi yêu cầu precision 3. AST từ chối ứng viên, module analysis đã đạt được giữ nguyên SHA-256 và lần sửa presentation chuyển sang precision 3. Phiên bản mới đạt 12/12 khi phát hành, phiên bản cũ tiếp tục đạt 10/10 khi quay lui. Ca kiểm thử hồi quy M4/M5 về thu hồi AppContainer khi worker bị cưỡng bức dừng đều đạt.

Run 30 được chấp nhận ở lần sinh mã đầu, thời gian Engine 46,193 giây. RAM cây tiến trình lấy mẫu đạt đỉnh khoảng 2,08 GiB qua 57 lần lấy mẫu. Ba thao tác Publish và Activate từ UI đã xác minh 37 tiến trình AppContainer. Sau restart, run 30 Active; run 24 và run 25 vẫn Published. Các kết quả M5 khác còn xác minh được trong DB fixture.

## Bàn giao

- Desktop `F:\AppDevelopment\Projects\Studio\src-tauri\target\debug\studio.exe`.
- SHA-256 desktop `ab1cf56531ccc1c5885ccf53899d3aaadde176d40c4f2714773459b4495eb45d`.
- Gói và bằng chứng `F:\AppDevelopment\Releases\ASF-M6\workspace-01d8ab4f-run-30`.
- Run 24 SHA-256 `770cbf87e1906c6d156b66b300cdc21c703776832df2aab8d319f3a12f567ed0`.
- Run 30 SHA-256 `ad7944ee47e5101222fe2a2688811e71735021c4123805080c5899ed67756a48`.
- `release-state.json`, `independent-proof.json`, `sample.csv`, báo cáo thử của từng phiên bản và `evidence` có sẵn trong thư mục bàn giao.

## Phạm vi

M6 chọn hợp đồng CSV cấu hình cột ASCII 1–32 ký tự và precision 0–4 phù hợp kiến trúc đã nghiệm thu. Các mục tiêu bộ cài desktop Windows, ngân sách cloud tính theo tiền và ứng dụng tùy ý thuộc phạm vi mốc sau. Sử dụng mô hình cục bộ có sẵn, môi trường nghiệm thu riêng trên ổ F. Chưa tạo Git commit.

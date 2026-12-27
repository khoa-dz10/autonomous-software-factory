# ASF-M5 — Biên bản nghiệm thu kỹ thuật

**M5 đạt 8/8 phân hệ trong phạm vi quản lý phiên bản, phát hành có kiểm thử và quay lui.**

M5 được triển khai theo [kế hoạch tám phân hệ](ASF-M5-PLAN.md) trên đường cơ sở M4. Mỗi phiên bản có định danh run, gói phát hành riêng, manifest SHA-256, kết quả tái kiểm thử và lịch sử thao tác. Phiên bản hiện hành được lưu theo project/profile trong SQLite và chỉ chuyển sau khi gói vượt qua cổng phát hành. Dữ liệu M3 và M4 được sử dụng từ workspace kiểm thử sao chép.

## Nghiệm thu theo phân hệ

| Phân hệ | Kết quả |
|---|---|
| ASF-ARC | PASS. Ba bảng phiên bản, thao tác và phiên bản hiện hành lưu bền. Giao dịch cập nhật đồng thời trạng thái thao tác và con trỏ phiên bản. SQLite integrity và foreign key check đều đạt. |
| ASF-AI | PASS. Qwen2.5-Coder cục bộ tự sinh cả hai module của run 25, dùng bài học analysis đã kiểm chứng. Năm kiểm thử AI thực tế, gồm sửa mã các profile, tiếp tục đạt. |
| ASF-ENG | PASS. Publish lượt accepted, Activate phiên bản đã công bố qua cùng quy trình tái kiểm chứng. Năm phiên bản phát hành thuộc bốn profile. |
| ASF-SEC | PASS. SHA-256, danh sách thành viên zip, kích thước, AST, wrapper tin cậy và token AppContainer được xác minh. Gói bị sửa và bốn archive sai cấu trúc bị từ chối. Thu hồi sandbox của thao tác phát hành bị gián đoạn thành công. |
| ASF-QA | PASS. 49 kiểm thử Rust mặc định, 5 kiểm thử AI thực tế, 54 kiểm thử tái nghiệm thu qua UI, 34 kiểm thử tái nghiệm thu trực tiếp và 4 kiểm thử độc lập trên gói bàn giao. |
| ASF-KM | PASS. Phiên bản liên kết với lượt sinh mã và bằng chứng gốc. Các bài học M4 run 19, 23 còn truy xuất được. Run 25 nhận bài học analysis đúng phạm vi. |
| ASF-UI | PASS. Publish bốn profile, Publish phiên bản CSV run 25, quay lui run 24, mở lại Studio và xác nhận đúng phiên bản Active cùng lịch sử. |
| ASF-REL | PASS. Build desktop offline, xuất năm phiên bản có manifest và qualification evidence, xác minh SHA-256, chạy độc lập bốn gói đang hoạt động. |

## Kết quả giao diện thực tế

| Thao tác | Profile | Kết quả | Kiểm thử gói | Phiên bản Active sau thao tác |
|---|---|---|---:|---:|
| Publish run 12 | calculator | accepted | 8/8 | 12 |
| Publish run 13 | temperature | accepted | 8/8 | 13 |
| Publish run 14 | text | accepted | 8/8 | 14 |
| Publish run 24 | csv-report | accepted | 10/10 | 24 |
| Publish run 25 | csv-report | accepted | 10/10 | 25 |
| Activate run 24 | csv-report | accepted | 10/10 | 24 |

Có 60 tiến trình đã xác minh token AppContainer trong sáu thao tác. Lượt sinh CSV run 25 mất 42,801 giây, accepted ở lần 1. RAM cây tiến trình lấy mẫu đạt đỉnh 2,08 GiB qua 56 lần lấy mẫu. Sau restart, giao diện hiển thị run 24 là Active, run 25 là Published, cả hai SHA-256 verified. Dấu thời gian đóng gói khác nhau khiến SHA-256 archive khác nhau, còn mã hai module của run 24 và run 25 giống nhau. Ca Rust `versioned_release_activation_and_tamper_gate` kiểm chứng riêng hai bản mã ứng dụng thực sự khác nhau, việc quay lui và việc từ chối gói bị sửa.

## Kiểm thử hồi quy và bảo mật

| Hạng mục | Kết quả |
|---|---:|
| Rust mặc định | 49/49 |
| Rust với mô hình cục bộ | 5/5 |
| TypeScript/JavaScript | PASS |
| Tái nghiệm thu trực tiếp bốn profile | 34/34 |
| Tái nghiệm thu sáu thao tác từ Tauri | 54/54 |
| Từ chối archive chứa tệp ngoài danh sách | PASS |
| Từ chối archive thay CLI, thay module hoặc thành viên vượt giới hạn | 3/3 |
| Kiểm thử độc lập bốn gói Active | 4/4 |

Kiểm thử cưỡng bức dừng worker phát hành khi sandbox có tiến trình hoạt động đã thu hồi PID 9252. Các trường `process_ended_before_cleanup`, `profile_cleanup` và `staging_cleanup` đều true. Thao tác chuyển sang interrupted, phiên bản đang hoạt động vẫn được xác định chính xác sau khôi phục. Kiểm thử sửa archive của phiên bản thứ hai làm thao tác Activate bị từ chối với `Archive SHA-256 mismatch`, phiên bản đầu còn active và gói sinh mã gốc của phiên bản thứ hai có thể đọc được.

## Gói bàn giao và kiểm thử độc lập

Thư mục `F:\AppDevelopment\Releases\ASF-M5\workspace-f6da6903-run-25` chứa năm phiên bản thực tế, manifest, qualification evidence, snapshot `release-state.json`, bằng chứng kiểm thử và hướng dẫn sử dụng.

| Phiên bản hoạt động | Dữ liệu thử độc lập | Kết quả |
|---|---|---|
| Calculator run 12 | 11,5 + 3,5 | 15,0 |
| Temperature run 13 | 14°F sang °C | -10,0°C |
| Text run 14 | Đà Nẵng, chuyển chữ thường | đà nẵng |
| CSV run 24 | 5,5; -3,5; 12; 6 | Count 4, Total 20.00, Min -3.50, Max 12.00, Average 5.00 |

Bốn phép thử thực thi trên các gói sao chép vào thư mục bàn giao, trong AppContainer, kết quả và hash được lưu ở `independent-proof.json`. Profile sandbox đã được dọn sau kiểm thử. Tệp mẫu `sample.csv` và `sample-report.txt` có sẵn.

- Desktop executable `F:\AppDevelopment\Projects\Studio\src-tauri\target\debug\studio.exe`.
- SHA-256 desktop `88aa15f04e10769742fe745874e4b42f0e9d38222fefe4b7c0208eb6245e8673`.
- CSV run 24 `770cbf87e1906c6d156b66b300cdc21c703776832df2aab8d319f3a12f567ed0`.
- CSV run 25 `19e611f9612af95b25c0a668cf3658df8c932d303fa378bdd83b27373bb05584`.

## Phạm vi

M5 xác lập phạm vi theo các trách nhiệm phát hành, kiểm thử hồi quy và quản lý dự án trong tám phiên chuyên trách. Đối tượng phát hành là các ứng dụng Python CLI đã được ASF sinh và nghiệm thu. Bộ cài Windows của Studio, cloud theo ngân sách tiền và phát triển ứng dụng tùy ý vẫn thuộc phạm vi mốc sau. Không dùng API trả phí. Tất cả thao tác tạo và phát hành dự án trong nghiệm thu thực hiện ở workspace riêng trên ổ F. Chưa tạo Git commit.

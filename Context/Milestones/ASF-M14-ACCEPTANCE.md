# ASF-M14 — Nghiệm thu xác minh gói bàn giao

**M14 hoàn thành, đạt 8/8 tiêu chí theo vai trò.**

Studio 0.10.0 cho phép người nhận đối chiếu gói bàn giao với mã SHA-256 do người gửi cung cấp. Phạm vi M14 được chọn từ tám vai trò của M13. Bộ xác minh đọc bốn tệp, kiểm tra nội dung khớp mã, đối chiếu manifest và trả thông tin phiên bản. Tính năng chạy độc lập với cơ sở dữ liệu và model nguồn.

| Vai trò | Bằng chứng |
|---|---|
| ASF-ARC | Dùng định dạng mã V1 chung giữa Export run và Verify handoff. Bản sao thư mục ngoài workspace xác minh được mà không cần chọn dự án. |
| ASF-AI | Sáu gói ứng dụng do AI sinh từ các mốc trước được xác minh lại bằng chức năng mới. Export và Verify dùng kiểm tra cục bộ. |
| ASF-ENG | Kiểm tra cả bốn tệp, đối chiếu SHA-256 archive, profile, project, run và bản tóm tắt nghiệm thu. Tương thích gói M13 thuộc bốn CLI. |
| ASF-SEC | Mã SHA-256 phải có 64 ký tự hex. Chỉ đọc thư mục trên ổ cục bộ cố định hoặc tháo rời. Bộ xác minh kiểm tra giới hạn kích thước, tên tệp và reparse point, không chạy chương trình. |
| ASF-QA | Kiểm thử chuyên biệt đạt với mã đúng, mã sai, tệp thiếu, tệp thừa và README bị sửa. QA trên Windows xác minh sáu gói và chặn bản đã sửa. |
| ASF-KM | Hiển thị project, run, profile và mã gói. Bằng chứng giữ mã riêng cho từng run. Các snapshot SQLite trùng dữ liệu M13. |
| ASF-UI | Handoff SHA-256 hiển thị sau Export run. Verify handoff hoạt động ngay khi mở Studio, trước khi chọn project. |
| ASF-REL | NSIS chuẩn và QA đóng từ cùng executable. QA cài/gỡ đạt, snapshot của bản Studio 0.6.0 trên máy khớp trước và sau nghiệm thu. |

## Bản cài và gói kiểm chứng

Bản cài QA xác minh CSV run 1 và 2, calculator run 3 và 6, temperature run 4 và text run 5. Python tính mã tham chiếu từ các bản sao M13 ngoài workspace. Mã run 6 tính độc lập trùng dữ liệu trên giao diện Export run. Bản sao có README thêm dòng bị báo sai SHA-256.

Mã mẫu của calculator run 6 là 5b38d2908a435efec1ef06de4703ed64915c320805f6b8c72dc3d0b231a0fc1c. Mã chỉ đáng tin khi được đối chiếu với giá trị đến từ nguồn tin cậy. Xác minh áp dụng cho bốn tệp nguyên vẹn, gồm cả ký tự xuống dòng.

Bộ cài phát hành là Windows alpha debug chưa ký số. Nghiệm thu cài và gỡ thực hiện trên bộ QA riêng với cùng executable để bảo toàn bản 0.6.0 hiện có. Bộ cài phát hành đã build và kiểm SHA-256.

| Tệp | SHA-256 |
|---|---|
| ASF-0.10.0-M14-setup.exe | 3001ffacf0d4d8f577a773f4577cc4edefdc3804321e8f07938907d2ec9c0f99 |
| studio.exe | f607e06f142501b8d5b4306c7dfac0b0cef65151acc318aab80a564b2b1f2775 |
| ASF-0.10.0-M14-QA-setup.exe | e04d16bd10f3cc11a9a244712e1e4f14f893de3904ccb7f871f1df77d63e43a6 |

Frontend PASS. Rust 62/62 mặc định và 7/7 fixture đạt, tổng 69/69. Vòng mặc định đầu tiên dừng ở ca phục hồi phát hành M5 vì worker sandbox thoát sớm. Lần chạy riêng và lần chạy lại toàn bộ đều đạt trên cùng mã nguồn. Nguyên nhân của lần thoát sớm chưa xác định. Log lần đầu và lần chạy lại được giữ trong evidence.

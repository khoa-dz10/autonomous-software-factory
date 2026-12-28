# M38 — Nghiệm thu Studio 0.33.0-alpha

Studio 0.33.0-alpha Windows x64. [GitHub Release asf-m38-v0.33.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m38-v0.33.0). Commit nguồn và tag b5b3cb1d30b56ccd233d8dd7fafc68e01afa5381. [CI 52155396104](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52155396104) đạt 2/2 job. NSIS chưa ký số, SHA-256 e2d127e8e1934d087c3b315a2351b82ede9d59729673771f2b624a3955824127. Đã tải lại hai tệp công khai và xác minh SHA-256.

Thông báo AI, ngân sách, xác nhận, quy trình, nghiệm thu, bàn giao và báo cáo hỗ trợ tiếng Việt và tiếng Anh. Đổi ngôn ngữ sau kết quả thô cập nhật được thông báo tiếp theo. Danh sách phiên bản cập nhật tiêu đề và nút tại chỗ, giữ mã băm và đường dẫn.

## Kết quả

- npm test, Edge M38 với IPC giả lập, hồi quy M32–M37, kiểm thử lease Windows, npm audit, cargo audit và cargo deny đạt. Rust cục bộ và CI đều 72 đạt, 0 lỗi, 7 bỏ qua vì cần môi trường riêng.
- CI xây dựng Windows, kiểm tra bảo mật phụ thuộc. Hai artifact 17995140782, 17994387640 được kiểm tra digest và nội dung. Xem ci-summary.json và ci-evidence-ok.json. Định dạng, lint và chẩn đoán tĩnh theo cấu hình CI hiện có.
- Đã kiểm tra CRC bộ cài chuẩn và QA, payload trùng byte. 12 lượt mở trên sáu workspace, hai lượt đổi tại chỗ cho thông tin phiên bản. Lịch sử, chi tiết kết quả và bộ lọc khớp truy vấn SQLite. Bản cài hiện hữu và SQLite được bảo toàn. Đã gỡ QA.
- Kiểm thử đám mây dùng giả lập. Ca cần mô hình riêng và nâng cấp trực tiếp nằm ngoài đợt nghiệm thu.

Xem ASF-M38-LOCAL-QA.md, Testing/ASF-M38/release-qa và Releases/ASF-M38/ASF-0.33.0-alpha.

Bản CI đầu gặp lỗi xuất báo cáo Bandit khi gặp tiếng Việt. Đã chuyển kiểm thử mới sang unittest và chạy Bandit với Python ở chế độ UTF-8. CI cuối có đủ báo cáo. Phần chẩn đoán so với M37 có cùng 13 vị trí Ruff, 9 mục Bandit mức thấp (0 vừa, 0 cao), 6 cảnh báo Clippy ứng dụng và 7 khi kiểm thử, cùng 329 vị trí Rustfmt. Tệp kiểm thử mới đạt Ruff, Bandit và chạy thành công khi bật tối ưu hóa Python.

# M39 — Nghiệm thu Studio 0.34.0-alpha

Studio 0.34.0-alpha Windows x64. [GitHub Release asf-m39-v0.34.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m39-v0.34.0). Commit nguồn và tag `01bde39de8c6a56bb151ccf6c356662be241f38c`. [CI 52204762342](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52204762342) đạt 2/2 job. NSIS chưa ký số, SHA-256 `7b2b445232a99fa3f886fa34a8cc11e0ae51d9ad349f4d96dc92947263871dc8`. Đã tải lại hai tệp công khai và xác minh SHA-256.

Bộ cài Tiếng Việt/English, tài liệu song ngữ, trợ giúp và tên bước AI được bản địa hóa. Gợi ý chưa sửa tự cập nhật theo giao diện. Tùy chọn ngôn ngữ trả lời thêm yêu cầu vào lời nhắc; nội dung lượt chạy được cố định khi bắt đầu. Hai câu trả lời từ mô hình cục bộ đã được xác minh ngôn ngữ.

## Kết quả kiểm thử

- npm test, Edge M32–M39, test-dynamic-locale.py, npm audit, Cargo Audit và Cargo Deny đạt. Tám mã băm nguồn QA và hai tệp JavaScript build lại khớp. Rust cục bộ và CI đều 72 đạt, 0 lỗi, 7 bỏ qua do cần môi trường riêng.
- Hai artifact CI 18012769889 và 18013727783 qua xác minh digest và nội dung. CI Windows build thành công. Ruff 13 chẩn đoán và Bandit 9 mục thấp, 0 vừa/cao; Clippy 6 cảnh báo ứng dụng, 7 khi kiểm thử. Cargo cảnh báo field-offset 0.3.7 đã bị rút; không có advisory bị chặn. Các chẩn đoán theo cấu hình CI hiện hữu.
- Kiểm thử bộ chọn NSIS và màn chào tiếng Việt/English đạt. Hai bộ cài QA và chuẩn có CRC hợp lệ, payload trùng byte. QA tách định danh sản phẩm và gỡ thành công. 12 lượt mở trên sáu workspace, các lựa chọn và kết quả đối chiếu khớp SQLite; SHA-256 trước/sau, integrity và khóa ngoại đều đạt. Bản cài hiện hữu được bảo toàn.
- Hai phản hồi AI cục bộ tiếng Việt/English đối chiếu theo model-replies.json. Đám mây được kiểm tra bằng IPC giả lập, bao gồm nội dung prompt và byte UTF-8 trước xác nhận. Live cloud và nâng cấp trực tiếp chưa được nghiệm thu.

Xem ASF-M39-LOCAL-QA.md, Testing/ASF-M39/release-qa và Releases/ASF-M39/ASF-0.34.0-alpha.

# M40 — Nghiệm thu Studio 0.35.0-alpha

Studio 0.35.0-alpha Windows x64. [GitHub Release asf-m40-v0.35.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m40-v0.35.0). Commit nguồn và tag `851ebe99e108cae920dffe161f491052a7bafe41`. [CI 52207206848](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52207206848) đạt 2/2 job. NSIS chưa ký số, SHA-256 `14fd10884c812c883f0015f78a56789d6de501c24dd7bc3db5ae9ec1df3bc7c4`. Đã tải lại hai tệp công khai và xác minh SHA-256.

Xem trước tác vụ AI bằng tiếng Việt hoặc tiếng Anh, hiển thị prompt nguyên văn, số byte UTF-8, tuyến đề xuất và lý do. Xem trước chỉ đọc định tuyến. Khi sửa đầu vào, bản xem trước cũ bị loại. Run task dùng chung cách tổng hợp prompt, chốt độ phức tạp, nhà cung cấp, model và quyền ban đầu trước khi chờ IPC; xác nhận cloud hiển thị đầy đủ prompt thực tế.

## Kết quả kiểm thử

- npm test, bảy kịch bản Edge M32–M40, layout rộng/hẹp, Unicode, context, workflow, preview stale khi chờ IPC và sau thay đổi, lỗi/retry và snapshot local/cloud đạt. Preview không gọi cloud_preview, cloud_send hoặc local_infer. Quyền mới được chọn sau khi bắt đầu lượt chạy không tạo báo giá; xác nhận dùng đúng prompt, provider và model đã chốt. Không đổi IPC/schema.
- Rust local và CI đều 72 đạt, 0 lỗi, 7 bỏ qua do cần môi trường riêng. NPM audit 0 lỗ hổng, Cargo Audit và Cargo Deny đạt với cảnh báo field-offset 0.3.7 bị rút; lease retry Windows đạt.
- CI artifact 18014473635 và 18013793868 qua xác minh digest và nội dung. Windows build đạt; chẩn đoán Ruff 13, Bandit 9 mức thấp, 0 vừa/cao; Clippy 6 cảnh báo ứng dụng, 7 kiểm thử. Theo cấu hình CI hiện hữu các chẩn đoán này không chặn phát hành.
- NSIS chuẩn và QA có CRC hợp lệ, payload trùng byte. Hai ngôn ngữ của bộ cài đạt. Native QA 12 lượt mở trên sáu fixture, kiểm tra hai lần preview M40, trạng thái stale, lịch sử kết quả, bộ lọc và chi tiết. Tất cả SHA-256 SQLite, integrity và foreign keys đạt. Bản cài hiện hữu được bảo toàn, bản QA đã gỡ.
- Mô hình cục bộ trả lời câu hỏi CSV đúng English và Tiếng Việt. Prompt xem trước, snapshot đã định tuyến và payload 77/90 byte tương ứng khớp. Đường dẫn cloud kiểm thử bằng IPC giả lập. Live cloud và nâng cấp trực tiếp chưa nghiệm thu.

Xem ASF-M40-LOCAL-QA.md, Testing/ASF-M40/release-qa và Releases/ASF-M40/ASF-0.35.0-alpha.

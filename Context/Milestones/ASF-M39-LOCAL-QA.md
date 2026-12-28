# M39 — Kiểm thử cục bộ Studio 0.34.0-alpha

Commit nguồn `01bde39de8c6a56bb151ccf6c356662be241f38c`. Hồ sơ Testing/ASF-M39/frontend-qa và Testing/ASF-M39/release-qa. Bản thử Windows x64 ở Releases/ASF-M39/ASF-0.34.0-alpha-local.

- npm test đạt khi tiếp quản. Đối chiếu SHA-256 tám tệp nguồn trong source-manifest.json và hai JavaScript được build lại đều khớp với QA.
- Rust cục bộ 72 đạt, 0 lỗi, 7 bỏ qua theo rust.log. Edge M32–M39 và scripts/test-dynamic-locale.py đạt. Kiểm tra đổi ngôn ngữ trong khi chờ IPC, gợi ý chưa sửa và lời nhắc đã nhập, nội dung gửi, số byte UTF-8 và hủy xác nhận đám mây.
- NSIS Tiếng Việt và English: hai lựa chọn và màn chào theo ngôn ngữ đã kiểm tra. CRC hợp lệ và payload QA/chuẩn trùng SHA-256. Bộ cài chuẩn 4.471.053 byte, chưa ký số; SHA-256 `7b2b445232a99fa3f886fa34a8cc11e0ae51d9ad349f4d96dc92947263871dc8`.
- Native QA sáu workspace cách ly, khởi động lại, lọc, đối chiếu, lịch sử, SQLite integrity/foreign keys và SHA-256 đều đạt theo verification.log. Bản cài hiện hữu được bảo toàn, đã gỡ bản QA theo qa-bundle-proof.json.
- Hai câu trả lời AI cục bộ cho câu hỏi CSV bằng English và Tiếng Việt đạt yêu cầu ngôn ngữ; route local (model-replies.json). Kiểm tra đám mây dùng IPC giả lập.
- CI nguồn đã đạt tại https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52204762342. M39 đã công bố sau CI và xác minh hai tải xuống công khai. Live cloud và nâng cấp tại chỗ chưa được nghiệm thu.

Kiểm tra lại trên commit nguồn: npm test và Edge M39 đạt; npm audit 0 lỗ hổng; Cargo Audit đạt với cảnh báo field-offset 0.3.7 đã bị rút. Đối chiếu sáu trạng thái restart/locale, SHA-256 SQLite trước/sau và hồ sơ bản cài hiện hữu đều khớp.

Cargo Deny đạt, xác minh bằng chứng CI và công bố thành công. Xem ASF-M39-ACCEPTANCE.md.

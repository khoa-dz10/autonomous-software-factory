# M40 — Kiểm thử cục bộ Studio 0.35.0-alpha

Mã nguồn `851ebe99e108cae920dffe161f491052a7bafe41`. Bản Windows x64 cục bộ Releases/ASF-M40/ASF-0.35.0-alpha-local. CI https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52207206848.

- npm test và bảy kịch bản Edge M32–M40 đạt. Preview General/workflow, context, Unicode, ngôn ngữ, byte và route; preview không quote, infer hoặc send; khi thay đổi dữ liệu, kết quả cũ bị loại. Lỗi/retry, payload local và snapshot cloud khi chờ IPC, kiểm tra quyền ban đầu và từ chối gửi đều đạt. Layout rộng/hẹp kiểm tra bằng ảnh.
- Rust cục bộ 72 đạt, 0 lỗi, 7 bỏ qua theo điều kiện môi trường; thời gian chạy 353,92 giây. NPM audit 0 lỗ hổng. Cargo Audit và Cargo Deny đạt với cảnh báo field-offset 0.3.7 bị rút. Kiểm tra lease retry Windows đạt.
- Bộ cài chuẩn 4.474.131 byte, chưa ký số; SHA-256 `14fd10884c812c883f0015f78a56789d6de501c24dd7bc3db5ae9ec1df3bc7c4`. Bộ cài QA và chuẩn CRC hợp lệ, cùng payload `cd1e33848e77d88c56892494771874bae49635ff4bf5b0fc7e734e4a21a596e9`. Hai hộp chọn ngôn ngữ NSIS và màn chào đạt.
- Native QA trên 12 lượt khởi động của sáu fixture, kiểm tra quyền chọn ngôn ngữ, hai lượt preview M40, raw prompt và UTF-8, stale sau đổi reply/interface, lịch sử, chi tiết, lọc và đối chiếu SQLite đạt. SHA-256 SQLite trước/sau, integrity và khóa ngoại đều đạt; bản cài người dùng được bảo toàn, QA đã gỡ.
- Mô hình cục bộ trả lời câu hỏi CSV bằng English và Tiếng Việt; các prompt xem trước/định tuyến khớp 77 và 90 byte tương ứng và cùng route local. Cloud kiểm thử bằng IPC giả lập. Live cloud và nâng cấp trực tiếp chưa nghiệm thu.
- Đối chiếu 8 SHA-256 nguồn và 2 JS biên dịch khớp QA. CI cả hai job và hai artifact đạt; phát hành công khai đã xác minh. Xem ASF-M40-ACCEPTANCE.md.

Hồ sơ Testing/ASF-M40/frontend-qa và Testing/ASF-M40/release-qa.

# M29 — Biên bản nghiệm thu 0.24.0-alpha
Mã nguồn: cf7e1c104584e4af45e1d3ba5ad8e04b796f78e7. Nhánh asf-m29. Nghiệm thu cục bộ đã đạt; CI GitHub đang chờ chạy.

## Chức năng
- Mốc After giữ nguyên case đang xem; Earlier/Later điều hướng qua các tổ tiên được ghi nhận, so sánh trực tiếp từng đầu ra và mã thoát. Engine dùng truy vấn chỉ đọc, giới hạn project và chỉ chấp nhận liên kết tổ tiên thực.
- History: case 12 → 15, đối chiếu dòng 2 cột 16, mở lại nguồn release operation 19, chuyển sang dự án khác và kiểm tra ca cũ thiếu liên kết.
- Manual: case 15 → 16, ca gốc lưu trữ và so sánh trực tiếp.
- Chain: case 19 với 18, 17, 16, 15; trước/sau cố định, điều hướng hai chiều, giới hạn đầu/cuối, thu gọn mở lại, Unicode tại dòng 2 cột 2, đầu ra rỗng, mã thoát 0 → 2 và khác biệt stdout. Chuyển dự án xác nhận cô lập.
- Equal: workspace QA riêng được sao chép từ chain, seed case 20 có kỳ vọng giống case 15 và liên kết 20 → 19. Điều hướng tới ca 15 hiển thị hai kỳ vọng giống nhau, đi tới 16 hiện khác biệt và quay lại 15 đúng.
- Cả bốn workspace mở hai lần từ bộ cài QA 0.24.0, xác nhận restart, toàn bộ SHA-256 tệp SQLite giữ nguyên; integrity_check và foreign_key_check đạt. Kiểm chứng độc lập bằng SQLite đối chiếu dữ liệu thật với kết quả giao diện.

## Bảo mật và hồi quy
- Audit trước nâng: RUSTSEC-2026-0459 ở libsqlite3-sys 0.35.0. Sau nâng rusqlite 0.41.1 và libsqlite3-sys 0.39.1 (bundled SQLite 3.54.1) và bật fallible_uint để bảo toàn ledger, Cargo Audit và Cargo Deny advisories đạt; NPM audit 0 vulnerability. Test runtime kiểm tra SQLite >= 3.54.0.
- npm test đạt. Rust mặc định 72 đạt, 0 lỗi, 7 ignored (model/fixture đặc thù không chạy trong phạm vi này). Thời gian test 310.59 giây; test revision và SQLite runtime đạt.
- Build Windows debug và NSIS 0.24.0 thành công. Bộ cài QA định danh riêng có executable SHA-256 khớp bộ chuẩn, cài/gỡ thành công; trạng thái bản đang cài được bảo toàn. Bộ cài alpha chưa ký số.
- Bằng chứng: F:/AppDevelopment/Testing/ASF-M29, gồm frontend-final.log, rust-compatibility.log, installer-build-final.log, qa-installer-build.log, pilot-result.json, verification.log, qa-bundle-proof.json, m29-fixtures-before.json và log audit trước/sau.

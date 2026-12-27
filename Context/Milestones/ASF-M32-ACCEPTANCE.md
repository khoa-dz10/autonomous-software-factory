# M32 — Nghiệm thu cục bộ Studio 0.27.0

Đạt tiêu chí phát triển/kiểm thử cục bộ trên nhánh asf-m32 từ tag asf-m31-v0.26.0. Trạng thái công bố vẫn là M31. Bộ NSIS và CI từ xa của M32 chưa chạy.

| Hạng mục | Kết quả |
|---|---|
| npm test | TypeScript build và Node syntax check đạt. |
| Edge (IPC mô phỏng) | 17 cặp, Unicode, HTML, khoảng trắng, vùng rỗng, 16 KiB; tọa độ, dấu lược bỏ, 3 chế độ, 2 luồng, lỗi và đổi cặp đạt. |
| Rust ban đầu | 71 đạt, 1 lỗi WinError 5 khi atomic replace lease, 7 bỏ qua, 324.77 s. Chạy riêng ca lỗi trước sửa đạt. |
| Windows lease | Reader giữ file thật; retry thành công khi nhả khóa, giữ nguyên lease cũ khi hết retry, tệp tạm được dọn. |
| Rust sau sửa | 72 đạt, 0 lỗi, 7 bỏ qua, 325.00 s. Ca interrupted_active_sandbox_is_recovered đạt. |
| Build native | cargo build --locked --manifest-path src-tauri/Cargo.toml -j 1 đạt. SHA-256 2dd26591bc723653bdd9e33dc6b6a3e0af3c9619c896e42f7f93ef0a5411614e. |
| UI Automation Windows | Hai lượt mở mỗi workspace history/manual/chain/equal, chạy lại trên binary cuối. 8 cặp luồng khớp SQLite trong các chế độ, tọa độ khớp, đổi dự án, ca gốc/manual/archived/equal và điều hướng đạt. |
| SQLite | 4 bản sao fixture M31 có SHA-256 trước/sau trùng baseline, integrity_check OK, foreign_key_check 0 hàng, chuỗi revision giữ nguyên. |
| Dependency | Cargo Audit, Cargo Deny advisories và npm audit đạt. Bandit 9 mức thấp, 0 mức trung bình/cao. |

## Hồ sơ
Bằng chứng cục bộ Testing/ASF-M32 gồm range-browser.py, edge.log, ảnh amount-context.png và whitespace-context.png, lease-retry.py/log, rust-before-lease-fix.log, rust-retry.log, rust-after-lease-fix.log, desktop-build-final.log, desktop-final-sha256.json, pilot.ps1, pilot-final.log, pilot-result.json, verify-pilot.py, verification-final.log, baseline.json và các log audit. Native QA ban đầu không truy được ID của paragraph qua UIA; cây accessibility có tọa độ dưới dạng text. Đã dùng ControlViewWalker đọc sibling trước mỗi pre, chạy lại toàn bộ và xác minh.

7 ca mặc định bỏ qua cần môi trường model/workspace riêng. Live cloud, bộ cài, CI từ xa và thử upgrade bản đang dùng chưa được kiểm định ở M32.

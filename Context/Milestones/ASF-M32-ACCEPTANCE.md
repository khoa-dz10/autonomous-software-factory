# M32 — Nghiệm thu cục bộ Studio 0.27.0

Đạt tiêu chí phát triển, kiểm thử cục bộ, CI và nghiệm thu bộ cài Windows x64. M32 đã công bố qua [GitHub Release asf-m32-v0.27.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m32-v0.27.0). Mã nguồn 53cc4a8e31452e60cf32d3f0b2739c25105bfa09 đã được CI kiểm tra; tag trực tiếp vào commit nguồn.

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

7 ca mặc định bỏ qua cần môi trường model/workspace riêng. Live cloud và thử upgrade trực tiếp bản đang dùng chưa được kiểm định ở M32.

## Nghiệm thu phát hành Studio 0.27.0-alpha, Windows x64

- Mã nguồn 53cc4a8e31452e60cf32d3f0b2739c25105bfa09 được đẩy lên asf-m32 và main. [CI 52103345963](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52103345963) đạt cả hai job trên đúng commit. Tag asf-m32-v0.27.0 tham chiếu trực tiếp mã nguồn đã kiểm định. Phát hành dưới kênh prerelease alpha.
- npm test, Edge 17 cặp và kiểm thử thật Windows đọc lease cùng đạt trên commit nguồn. Rust mặc định cục bộ 72 đạt, 0 lỗi, 7 bỏ qua trong 307.29 s; CI 72 đạt, 0 lỗi, 7 bỏ qua trong 264.59 s. CI build desktop thành công.
- Cargo Audit, Cargo Deny advisories và npm audit đạt; Ruff còn 13 chẩn đoán, Bandit 9 mức thấp và 0 mức vừa/cao; Clippy 6 cảnh báo bản ứng dụng, 7 bản test. Rustfmt là chẩn đoán. Artifact 17974820549 và 17973616957 đã tải về và xác minh SHA-256 cùng nội dung log.
- npx.cmd tauri build --bundles nsis tạo ASF-0.27.0-M32-setup.exe (4,436,957 byte), Authenticode NotSigned, SHA-256 cc20f914813b1d000c5de1ffc08abff818834656b279c8bd72c713ac0f073851. Hai kịch bản NSIS đều 665 dòng, hai define khác nhau là PRODUCTNAME và BUNDLEID. CRC32 hợp lệ cả hai gói.
- SHA-256 gói QA 246787cfcdbeac0a6bbea2de1113c72e9a4a6f801dfda8beaff83766100b5eb9. Payload studio.exe từ cả hai gói, dài 16,640,000 byte, khớp tệp đã cài. SHA-256 b243f209c063ae845808b778206de381652b88503868d5f4b163236e4f6a70ce. Đã xác minh version 0.27.0 qua registry và metadata chương trình.
- Cài gói QA với định danh và thư mục độc lập, mở hai lượt từng workspace history/manual/chain/equal, kiểm tra vị trí Unicode, vùng, ngữ cảnh, điều hướng, ca nguồn/manual/equal và chuyển dự án. Đối chiếu 8 cặp luồng với SQLite chỉ đọc; 4 SQLite SHA-256 trùng baseline trước và sau, integrity_check OK, foreign_key_check 0 hàng.
- Gỡ QA thành công. Bản cài hiện hữu 0.13.0, đăng ký, registry ghi nhớ, tệp thực thi và uninstaller, cùng SHA-256 SQLite gốc đều trùng trước/sau.
- [GitHub Release asf-m32-v0.27.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m32-v0.27.0), release ID 499503630, thời điểm 2026-12-27T12:00:55Z. Tài sản công khai gồm bộ cài chuẩn và SHA256SUMS.txt. Đã tải cả hai không dùng thông tin đăng nhập và đối chiếu SHA-256 với tệp cục bộ. Không kiểm định live cloud, upgrade trực tiếp hay model-specific tests.

Bằng chứng phát hành nằm ở Testing/ASF-M32/release-qa, gồm ci-summary.json, ci-evidence-ok.json, các artifact CI, rust.log, installer-build.log, nsis-script-proof.json, nsis-payload.json, qa-bundle-proof.json, pilot-result.json, verification.log và publication.json. Bản lưu nằm ở Releases/ASF-M32/ASF-0.27.0-alpha cùng manifest.

# M33 — Nghiệm thu Studio 0.28.0-alpha

Đã nghiệm thu phát triển, CI và bộ cài Windows x64, công bố qua [GitHub Release asf-m33-v0.28.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m33-v0.28.0). Mã nguồn và tag 8e744cc9006b82b2f4361d68f73ec87db295410d.

| Hạng mục | Kết quả |
|---|---|
| Frontend | npm test đạt trên commit nguồn. |
| Edge bộ lọc | Tên Unicode NFC/case, ID, literal, status/profile, 0 kết quả, count, clear, không IPC, suite giữ đầy đủ; context/draft, ẩn tổ tiên và IPC đang chờ, archive/restore mô phỏng, refresh, đổi dự án, responsive đạt. |
| Edge hồi quy | 17 cặp expectation M32, full/range/context, tọa độ và chuyển cặp đạt. |
| Lease | Kiểm thử thật Windows đọc/khóa file đạt. |
| Rust | Cục bộ 72/0/7, 309.24 s; CI 72/0/7, 256.96 s. |
| GitHub CI | [CI 52106734354](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52106734354), cả 2 job đạt, Windows build và 3 dependency audit đạt. Artifacts 17975867619, 17974957043 tải về, digest và nội dung kiểm chứng. |
| Chẩn đoán | Ruff 13 lỗi; Bandit 9 thấp, 0 vừa/cao; Clippy 6 cảnh báo bản ứng dụng, 7 bản test. Rustfmt chẩn đoán. |
| Bộ cài | NSIS Windows x64 4,441,134 byte, Authenticode NotSigned, SHA-256 c1644ad19ce27adc51bd7ad48d2cae08858fe3a5861d98d4a31b540f44a2914c. |
| Payload | Hai NSIS 665 dòng, chỉ PRODUCTNAME và BUNDLEID khác nhau, CRC hợp lệ. Payload 16,640,000 byte trùng nhau và bản đã cài, SHA-256 161da0df6367a473c6ecd6ecbe0b7c67a1f6b56726bcf701bf8ce347a059cfeb. |
| Native QA | Gói QA định danh riêng, 10 lượt mở trên 5 workspace, kiểm tra 11 quan sát lọc và 8 cặp luồng M32. Version 0.28.0 theo registry và metadata. |
| SQLite | 5 tệp fixture SHA-256 trùng baseline trước/sau; integrity_check OK, foreign_key_check 0 hàng, chuỗi revision giữ nguyên. |
| Cài/gỡ | Gỡ QA thành công. Bản hiện hữu 0.13.0 gồm tệp thực thi, uninstaller, đăng ký và SQLite gốc trùng SHA-256 trước/sau. |
| Công bố | Release ID 499529130, prerelease alpha, thời điểm 2026-12-27T12:29:43Z. Hai tài sản bộ cài chuẩn và SHA256SUMS.txt tải công khai khớp hash. |

## Chi tiết bộ lọc
- Các workspace history/manual/chain/equal là bản sao M32. Workspace filters là bản sao chain có ba ca bổ sung fixture, dữ liệu input/expected từ calculator/text/temperature hiện có và origin run cùng dự án. File seed-filters.py tạo dữ liệu fixture; baseline riêng được ghi trước khi chạy ứng dụng.
- Native: 11 quan sát độc lập được so lại với truy vấn SQLite (tên Việt, các trạng thái, ID #19, bốn profile, 0 kết quả và đổi dự án). Chọn ancestor 15 đối chiếu với 19 khi ancestor bị lọc ẩn; giữ chế độ context khi ca bị ẩn/hiện. Filter giữ khi refresh và reset khi đổi dự án. Cả hai lượt chạy kết quả giống nhau.
- Lượt đầu UIA mở dropdown một lần rồi tìm option nhưng option chưa xuất hiện; sửa harness mở lại và đợi theo cùng mẫu Jump M32. Lượt chạy lại cần tái bundle chuẩn vì script NSIS trong thư mục build đã bị QA ghi đè. Đã tái bundle, so script/payload lại và chạy đủ mười lượt. Gói QA cuối SHA-256 2672517e8d73fd40578a6f6e3267cb07518a6799feba260e07294a53f8f34087. Không thay mã nguồn sau CI.

## Bằng chứng
Testing/ASF-M33/release-qa chứa filter-browser.py/log, ảnh filters-desktop.png và filters-compact.png, range-browser.py, seed-filters.py, baseline.json, rust.log, installer-build.log, standard-rebundle.log, nsis-script-proof.json, nsis-payload.json, qa-bundle-proof.json, pilot-result.json, verification.log, các artifact CI và publication.json. Bản lưu Releases/ASF-M33/ASF-0.28.0-alpha.

7 ca Rust bỏ qua cần môi trường riêng. Live cloud, model-specific tests, upgrade trực tiếp và ký số chưa được kiểm định trong đợt này.

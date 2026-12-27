# M36 — Nghiệm thu Studio 0.31.0-alpha

Đã nghiệm thu phát triển, CI và bộ cài Windows x64, công bố qua [GitHub Release asf-m36-v0.31.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m36-v0.31.0). Mã nguồn và tag 8b1a84c0e93ed32410440f4e44cd1c1312613000.

| Hạng mục | Kết quả |
|---|---|
| Frontend | npm test đạt trên commit nguồn. |
| Edge M36 | Lazy history 12–13 metadata, direct/Earlier/Later, exact source, lỗi rollback/retry, metadata invalid/trùng, refresh/current status thay đổi, hide/show, close mặc định latest, stale IPC và khôi phục bằng suite cũ hợp lệ đạt. |
| Hồi quy Edge | M35 kết quả suite, bộ lọc M34/M33 và 17 cặp expectation M32 đạt. |
| Rust | Ca reusable_acceptance_suites_compare_and_preserve_versions mở rộng đạt. Mặc định cục bộ 72/0/7, 310.78 s; CI 72/0/7, 247.84 s. |
| Lease | Kiểm tra thật khóa tệp Windows đạt. |
| GitHub CI | [CI 52142904587](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52142904587) đạt 2/2 job. Artifact 17989418111 và 17989735723 tải và kiểm chứng digest/nội dung. |
| Chẩn đoán | Cargo Audit, Cargo Deny, npm audit đạt. Ruff 13 chẩn đoán, Bandit 9 thấp/0 vừa/0 cao, Clippy 6 cảnh báo ứng dụng/7 test; Rustfmt chẩn đoán. |
| Bộ cài | NSIS Windows x64 4,454,679 byte, Authenticode NotSigned, SHA-256 54178a45ff0ff5f84668b32b6bda635462a9f95be09b4c16b784a97994615627. |
| Payload | Hai NSIS 665 dòng, chỉ PRODUCTNAME và BUNDLEID khác nhau; CRC hợp lệ. Payload 16,722,944 byte trùng hai gói và bản đã cài, SHA-256 2af03ad15b6d4ba43ffd6f196be187c553108940c39040e6e6b691e0599f6f42. |
| Native QA | Gói QA định danh riêng, 12 lượt mở trên 6 workspace, 9 lần chọn lịch sử và 3 count M36, 5 chi tiết M35, 17 quan sát M34, 11 M33, 8 cặp luồng M32 đạt. Version 0.31.0 theo registry/metadata. |
| SQLite | Sáu fixture SHA-256 trùng baseline trước/sau, integrity_check OK, foreign_key_check 0 hàng, revision giữ nguyên. |
| Cài/gỡ | Gỡ QA thành công. Đăng ký, tệp thực thi và uninstaller bản hiện hữu 0.13.0, SQLite gốc trùng trước/sau. |
| Công bố | Release ID 499813030, prerelease alpha, thời điểm 2026-12-27T17:26:26Z. Hai tài sản tải công khai khớp hash. |

## Hợp đồng và kiểm chứng
- engine_suite_case_history(name,caseId) SQLite chỉ đọc, lấy mọi summary hợp lệ của một case, thứ tự suite ID giảm dần, scope project/profile/release run/hash và preview. Trả rỗng với case đã lưu chưa có result; sai project hoặc case ID không tồn tại trả lỗi. Chỉ trả metadata, truy vấn output dùng IPC M35.
- Browse suite history trong panel M35; chọn exact suite, Earlier/Later, refresh. Giữ output hiện tại khi truy vấn thất bại; với status/preview của current thay đổi khi refresh, đọc lại exact case/suite. Lựa chọn trở về latest card khi đóng/mở, giữ khi chỉ thay filter.
- Rust gồm 16 bản ghi trên case success, newest/oldest, pending/interrupted, archived old result, case mới rỗng, dự án khác, suite/hash sai và preview sai identity, metadata không chứa actual; byte SQLite trước/sau đọc giữ nguyên. Ca gốc M35 vẫn đạt.
- Sáu workspace từ M35. Workspace results có 11 suite cho case 19, hai suite cho case 15 và một cho case 12. Native chọn trực tiếp suite 9 ngoài 10 suite gần nhất, Later 10, Earlier 9, về 19; kiểm tra refresh, filter/reopen, boundary. Với case 15 chuyển Error suite 7 sang Passed suite 6 rồi quay lại; case 12 một lựa chọn. Chín quan sát source/status/expected/actual cùng ba count đối chiếu SQLite độc lập, hai lượt giống nhau.
- QA cuối đạt trên bộ cài có định danh riêng và payload trùng chuẩn. SHA-256 gói QA 2d8bbb245ea6aad32e5e93929b8b0e7ec9c1a75a93f8894a9981828a5a516c2d.

## Bằng chứng
Testing/ASF-M36/release-qa có history-browser.py/log, suite-history-details.png (ảnh mock IPC), history-fixture.json, hồi quy Edge, rust-targeted.log, rust.log, installer-build.log, nsis-script-proof.json, nsis-payload.json, qa-bundle-proof.json, pilot-result.json, verification.log, baseline.json, artifact CI và publication.json. Bản lưu Releases/ASF-M36/ASF-0.31.0-alpha.

7 ca Rust bỏ qua cần môi trường model/workspace riêng. Live cloud, upgrade trực tiếp và ký số chưa kiểm định trong đợt này.

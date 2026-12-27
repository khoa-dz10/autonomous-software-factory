# M34 — Nghiệm thu Studio 0.29.0-alpha

Đã nghiệm thu phát triển, CI và bộ cài Windows x64, công bố qua [GitHub Release asf-m34-v0.29.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m34-v0.29.0). Mã nguồn và tag d3e98f4ac948e52483946abda0b4626a51f5385b.

| Hạng mục | Kết quả |
|---|---|
| Frontend | npm test đạt trên commit nguồn. |
| Edge M34 | Bảy trạng thái, thông tin suite/run/preview/reason, literal HTML, kết quả cũ, lọc kết hợp 4 trường, count/clear, refresh, đổi dự án và responsive đạt. |
| Hồi quy Edge | M33 bộ lọc và 17 cặp expectation M32, compare/context/draft và project reset đạt. |
| Rust | Ca reusable_acceptance_suites_compare_and_preserve_versions mở rộng đã đạt. Mặc định cục bộ 72/0/7, 313.73 s; CI 72/0/7, 261.00 s. |
| Lease | Kiểm tra thật khóa file Windows đạt. |
| GitHub CI | [CI 52136107699](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52136107699) đạt cả hai job. Artifacts 17987352414, 17986661776 tải về và đối chiếu digest/nội dung. |
| Chẩn đoán | Cargo Audit, Cargo Deny và npm audit đạt. Ruff 13 chẩn đoán, Bandit 9 thấp/0 vừa/0 cao, Clippy 6 cảnh báo ứng dụng/7 test. Rustfmt chẩn đoán. |
| Bộ cài | NSIS Windows x64 4,438,729 byte, Authenticode NotSigned, SHA-256 0ec024ecb3e32e4bbfa4024a80420fa31917f4a7cf9f1cab564b3b99536e4fe7. |
| Payload | NSIS 665 dòng, chỉ PRODUCTNAME và BUNDLEID khác nhau, CRC hợp lệ. Payload 16,621,568 byte trùng giữa hai gói và bản đã cài, SHA-256 c4fb73b6be62b52d3c0c3e51c3122e37312ac5bc9433d41a2d3fcf12c8c990dd. |
| Native QA | Gói QA định danh riêng, 12 lượt mở trên 6 workspace, 17 quan sát M34 và caption, 11 quan sát M33, 8 cặp luồng M32 đạt. Version 0.29.0 qua registry và metadata. |
| SQLite | Sáu fixture SHA-256 trùng baseline trước/sau, integrity_check OK, foreign_key_check 0 hàng và revision giữ nguyên. |
| Cài/gỡ | QA đã gỡ thành công. Đăng ký, tệp thực thi và uninstaller bản hiện hữu 0.13.0 cùng SQLite gốc trùng trước/sau. |
| Công bố | Release ID 499762148, prerelease alpha, thời điểm 2026-12-27T16:33:49Z. Tải công khai bộ cài và SHA256SUMS.txt, hash trùng bản lưu. |

## Hợp đồng và phạm vi
- engine_acceptance_history thêm latest_suite_results cho case ID cùng dự án/profile, chọn suite ID lớn nhất toàn bộ lịch sử. Read transaction chung với case/revision/suite, giữ 10 suite hiển thị. Kiểm tra project/profile ở suite details; schema và release gate giữ hợp đồng cũ.
- Kiểm thử Rust gồm pending trước recovery, interrupted sau recovery, archived failed/skipped ngoài vùng 10 suite, ca chưa chạy, loại hàng sai project/profile. Test cũ chạy toàn bộ suite trên sandbox. Fixture lịch sử tổng hợp tạo riêng.
- Năm workspace history/manual/chain/equal/filters từ M33. Workspace results là bản sao filters có các suite lưu tổng hợp trên release run 9. seed-results.py ghi fixture riêng và baseline. Suite 6 chứa failed cũ, suite 7 error/skipped, suite 8 interrupted và 11 suite mới cho case 19; case 18 và ba profile khác chưa có kết quả.
- Native đối chiếu 17 quan sát và từng caption với truy vấn SQLite độc lập, gồm failed cũ hơn 10 suite, status/profile/ID kết hợp, pending không có kết quả phù hợp (browser và Rust kiểm tra Pending thực), compare ancestor bị ẩn, refresh và reset dự án. Hai lần chạy mỗi fixture cho kết quả giống nhau.
- QA cuối đạt trên gói chuẩn và gói QA trong lượt cài/gỡ. SHA-256 gói QA 6d3ff391d6cc29db3a7d43dadfa093b268b270b3fa2358c828dd028315dfbf8c.

## Bằng chứng
Testing/ASF-M34/release-qa có result-browser.py/log, ảnh result-filter-desktop.png và result-filter-compact.png, hồi quy M33/M32, seed-results.py, result-fixture.json, baseline.json, rust.log, installer-build.log, nsis-script-proof.json, nsis-payload.json, qa-bundle-proof.json, pilot-result.json, verification.log, artifact CI và publication.json. Bản lưu Releases/ASF-M34/ASF-0.29.0-alpha.

7 ca Rust bỏ qua cần môi trường model/workspace riêng. Live cloud, upgrade trực tiếp và ký số chưa kiểm định trong đợt này.

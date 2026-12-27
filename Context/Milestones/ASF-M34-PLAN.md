# M34 — Kết quả suite gần nhất của từng Acceptance case

## Phạm vi
Studio 0.29.0, nhánh asf-m34 từ M33 đã công bố. Thêm bằng chứng kết quả suite và lọc kết hợp khi duyệt Acceptance cases.

## Tiêu chí
- IPC engine_acceptance_history bổ sung latest_suite_results cho từng case ID có kết quả gần nhất theo suite ID lớn nhất, cùng dự án và profile. Truy vấn toàn bộ lịch sử; suite panel vẫn 10 mục. Chụp một SQLite read snapshot cho case, revision, suite và latest result; không đổi schema. Loại kết quả có quan hệ dự án/profile sai khỏi cả summary và suite details.
- Hiển thị status, suite ID, run ID, preview ID nếu có và reason. Phân biệt Passed, Failed, Error, Interrupted, Skipped, Pending và No recorded result. Ca revision mới chỉ dùng kết quả của ID chính nó. Bằng chứng suite độc lập release gate.
- Bộ lọc kết quả kết hợp tên/ID, profile và Enabled/Archived; clear và đổi dự án reset; refresh cùng dự án giữ bộ lọc. Giữ trạng thái compare/draft khi lọc. Text literal không thực thi HTML.
- Mở rộng Rust regression reusable_acceptance_suites_compare_and_preserve_versions với pending/interrupted, archived result ngoài 10 suite, skip/error, ca chưa có kết quả và quan hệ dự án/profile không hợp lệ. Edge mock IPC kiểm tra 7 trạng thái, refresh, giao diện hẹp, hồi quy M33 filter và 17 cặp M32.
- QA native hai lượt từng workspace M33 history/manual/chain/equal/filters và workspace results độc lập từ filters có dữ liệu lịch sử suite tổng hợp. Đối chiếu 17 quan sát bộ lọc mới, caption và source ID với SQLite dùng truy vấn đối chứng riêng; 11 quan sát lọc M33, 8 cặp luồng M32. Kiểm tra integrity/foreign keys/SHA-256.
- CI 2 job, Rust mặc định, NSIS x64, QA định danh tách biệt, CRC/payload, cài/gỡ và bản hiện hữu; public downloads SHA-256. Hoàn tất hồ sơ và handoff.

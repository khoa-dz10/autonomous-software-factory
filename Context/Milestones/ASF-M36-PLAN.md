# M36 — Lịch sử suite của từng Acceptance case

## Phạm vi
Studio 0.31.0, asf-m36 từ M35 đã công bố. Thêm lịch sử và điều hướng giữa các kết quả suite cùng một ca.

## Tiêu chí
- IPC engine_suite_case_history(name,caseId) SQLite chỉ đọc, trả metadata case/suite/run/status/reason/preview cho toàn bộ kết quả hợp lệ, suite ID mới nhất trước. Scope cùng project/profile/release run/hash và preview tương ứng; ca không tồn tại trả lỗi, ca chưa có result trả danh sách rỗng. Không tải payload trong history.
- Mở direct result M35 giữ hành vi. Browse suite history truy vấn theo yêu cầu, hiện count, picker và Earlier/Later. Chọn suite qua engine_suite_case_details đúng ID, chỉ commit selection khi output hợp lệ; lỗi giữ output và lựa chọn. Refresh history giữ pair, nếu metadata của selected thay đổi thì tải lại exact result. Loại identity sai/trùng; chỉ giữ summary trong memory.
- Ẩn/hiện do filter giữ pair, đóng/mở lại về latest tại card, refresh dự án tạo row mới; response cũ bỏ khi row tách hoặc đổi dự án. Nếu latest detail không đọc được, vẫn browse các kết quả hợp lệ khác. Schema, release gate và M35 read-only giữ hợp đồng.
- Rust mở rộng regression suite với 16 result, >10 suite, pending/interrupted, archived, ca mới rỗng, invalid project/profile/run/hash/preview, read-only bytes. Edge mock 12–13 results, direct/earlier/later, refresh/current metadata update, retry/rollback/identity mismatch, hide/show, close/reset, stale IPC và M35/M34/M33/M32.
- Native QA 12 lượt trên 6 workspace M35. Trong results: 3 lịch sử case 19/15/12, 9 lần chọn kết quả, cũ ngoài 10 suite, later/earlier/direct, status và exact output đối chiếu SQLite. Hồi quy 5 M35, 17 M34, 11 M33, 8 cặp luồng M32, integrity/foreign keys/SHA-256.
- CI 2 job, npm/Rust mặc định, NSIS x64 chuẩn/QA riêng, CRC/payload, cài/gỡ bảo toàn bản hiện hữu, tải public assets SHA-256 và hoàn tất hồ sơ.

# M35 — Mở chi tiết kết quả suite tại Acceptance case

## Phạm vi
Studio 0.30.0, asf-m35 từ M34 đã công bố. Thêm truy cập bằng chứng kiểm thử từ dòng Latest suite result kể cả suite cũ ngoài 10 mục.

## Tiêu chí
- IPC engine_suite_case_details(name,suiteId,caseId) dùng kết nối SQLite chỉ đọc, truy vấn đúng case ID và suite ID cùng project/profile. Kiểm tra run và SHA-256 release, preview chỉ được đọc nếu project/profile/run/hash khớp. Lỗi quan hệ hoặc preview không khớp được trả về; panel lịch sử suite cũng không đọc payload preview sai phạm vi.
- Kết quả gồm định danh suite/case/run, status, reason, preview ID nếu có, expected exit/stdout/stderr đã lưu, actual raw và first difference dùng normalization như acceptance gate. Phân biệt rỗng và không ghi nhận; pending/error/skipped/interrupted có thể thiếu actual. Không điền dữ liệu thiếu hoặc kế thừa kỳ vọng từ ancestor.
- Nút View suite result ở ca có bản ghi; mỗi lần mở lại truy vấn cặp cố định, kiểm tra identity response, lỗi có thể thử lại. Ẩn/hiện do lọc giữ nội dung đang mở; refresh/chuyển dự án bỏ response cũ. Giữ hành vi renderer của release case details, không tạo revision mới từ kết quả suite.
- Rust mở rộng test reusable_acceptance_suites_compare_and_preserve_versions cho passed/failed/error/skip/pending/interrupted, exact archived/old suite, read-only SHA, thiếu quan hệ, sai project/profile/run/hash. Edge mock kiểm tra 4 trường actual/expected, mismatch exit/Unicode, CRLF/raw, trạng thái thiếu, retry, stale response và hồi quy M34/M33/M32.
- Native QA 12 lượt trên 6 workspace M34, thêm đối chiếu 5 chi tiết suite (case 12/19/15/16/17), nguồn và các trường với SQLite chỉ đọc. 17 quan sát M34, 11 M33, 8 cặp luồng M32, verify integrity/foreign keys/SHA-256.
- CI 2 job, npm/Rust mặc định, NSIS chuẩn/QA tách định danh, CRC/payload, cài/gỡ và bảo toàn bản hiện hữu, tải tài sản công khai và kiểm chứng SHA-256, hoàn tất hồ sơ.

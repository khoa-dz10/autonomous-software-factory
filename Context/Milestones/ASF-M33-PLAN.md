# M33 — Tìm và lọc Acceptance cases

## Phạm vi
Studio 0.28.0, asf-m33 từ M32 đã công bố. Với lịch sử revision ngày càng dài, bổ sung tìm kiếm và lọc ca đang xem trong Studio.

## Tiêu chí
- Tìm tên chứa truy vấn sau trim, NFC và so sánh không phân biệt hoa/thường; số hoặc #số khớp ID chính xác. Tìm literal, không nội suy HTML.
- Lọc kết hợp trạng thái All/Enabled/Archived và profile từ dữ liệu dự án hiện tại. Đếm số hiển thị/tổng; phân biệt dự án chưa có ca và không có ca khớp; Clear filters đặt lại toàn bộ và focus vào search.
- Bộ lọc dùng dữ liệu đã tải, không tạo IPC mới hoặc đổi trạng thái ca, suite, release gate. Giữ nguyên thứ tự, truy cập tổ tiên kể cả ca bị ẩn, giữ vùng so sánh mở khi ẩn rồi hiện, draft còn nguyên. Refresh cùng dự án giữ bộ lọc hợp lệ; đổi dự án xóa truy vấn/trạng thái/profile và dữ liệu cũ.
- Edge mock IPC kiểm tra các tổ hợp, Unicode, profile, ID, literal, không kết quả, toggle/archive/restore, lỗi và ancestor pending; hồi quy 17 cặp expectation M32. Chạy npm test, Rust mặc định, build NSIS.
- Native QA hai lượt từng workspace M32 history/manual/chain/equal và workspace filters độc lập dựa trên chain với ba ca bổ sung hợp lệ theo profile calculator/text/temperature. Đối chiếu visible IDs và count với SQLite chỉ đọc, integrity_check, foreign_key_check và SHA-256. Gói NSIS QA định danh riêng, CRC, payload, cài/gỡ và kiểm tra bản hiện hữu. CI hai job, artifact log và tải lại tài sản công khai.
- Tài liệu, release manifest và session handoff sau kiểm chứng. Bộ cài Windows x64 giữ kênh alpha.

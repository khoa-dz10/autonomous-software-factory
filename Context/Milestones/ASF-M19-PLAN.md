# M19 — Xuất báo cáo so sánh hai gói bàn giao

> Trạng thái: **HOÀN THÀNH** (Studio `0.15.0-alpha`, xem `ASF-M19-ACCEPTANCE.md` và `ASF-M19-CHECKPOINT.md`).

## Mục tiêu

Studio 0.15.0 bổ sung nút **Export comparison report** ngay sau khi so sánh hai gói bàn giao (tính năng M18). Báo cáo được xác minh lại SHA-256 của cả hai gói rồi lưu bền vững vào `Releases/asf-comparisons` dưới dạng tệp JSON có cấu trúc và bản tóm tắt dễ đọc (TXT/Markdown), để người dùng lưu hồ sơ kiểm toán hoặc gửi lại cho bên phát hành mà không bị mất khi đóng ứng dụng.

## Vì sao chọn phạm vi này cho M19

1. **Nhỏ, an toàn, không rủi ro mất dữ liệu:** Chỉ đọc hai gói đã lưu qua bộ xác minh hiện có và ghi thêm tệp báo cáo mới; không xóa gói, không thực thi mã lạ, không gọi API cloud (`$0`).
2. **Hoàn thiện mạch M13 → M18:** Xuất (M13) → Xác minh (M14) → Lưu (M15) → Danh mục (M16) → Lưu trữ/Khôi phục (M17) → So sánh (M18) → **Lưu báo cáo so sánh (M19)**.
3. **Tái sử dụng tối đa mã hiện có:** Gọi lại trực tiếp `compare_stored_handoffs` trong [handoff.rs](file:///f:/AppDevelopment/Projects/Studio/src-tauri/src/engine/releases/handoff.rs) dưới khóa workspace.

## Tiêu chí theo 8 vai trò

| Vai trò | Tiêu chí |
|---|---|
| ASF-ARC | Tái sử dụng `compare_stored_handoffs` dưới khóa workspace; lưu báo cáo vào `Releases/asf-comparisons/<id>` theo tên xác định/không ghi đè ngầm. |
| ASF-AI | Chỉ ghi nhận bằng chứng các gói do AI cục bộ tạo trước đó; không gọi mô hình hay API trả phí. |
| ASF-ENG | Xuất `comparison.json` (dữ liệu máy đọc, gồm cả SHA-256 hai gói, project/run/profile, trạng thái từng tệp) và `report.txt` (bản tiếng Anh dễ đọc khớp văn bản trên giao diện). |
| ASF-SEC | Chỉ nhận SHA-256 hợp lệ và khu vực danh mục (`received`/`archived`); xác minh lại cả hai gói ngay lúc xuất; từ chối ghi nếu có gói bị sửa đổi; đặt tên thư mục an toàn tránh path traversal và trùng lặp. |
| ASF-QA | Kiểm thử xuất báo cáo cho 2 gói giống nhau, khác nhau, chéo danh mục (`received` vs `archived`), chặn xuất khi 1 gói bị sửa sau khi so sánh, kiểm thử hồi quy `63+7` và QA bản cài riêng `0.15.0`. |
| ASF-KM | Báo cáo lưu kèm thông tin nghiệm thu từ manifest đã xác minh, thời điểm xuất và hướng dẫn kiểm chứng nguồn gốc với bên gửi; không thay đổi SQLite hay gói bàn giao gốc. |
| ASF-UI | Nút **Export comparison report** chỉ bật khi đang có kết quả so sánh hợp lệ; hiển thị đường dẫn và SHA-256 của báo cáo sau khi xuất xong. |
| ASF-REL | NSIS `0.15.0`, QA định danh riêng, `verify-release.py` kiểm tra báo cáo và bảo toàn bản người dùng hiện tại, cập nhật acceptance/checkpoint. |

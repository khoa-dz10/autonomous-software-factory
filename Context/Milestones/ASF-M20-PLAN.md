# M20 — Danh mục và xem lại báo cáo so sánh đã xuất

> Trạng thái: **ĐÃ NGHIỆM THU** (Studio `0.16.0-alpha`, baseline M19 `0eb56f9`, tag `asf-m19-v0.15.0`).

## Mục tiêu

Studio 0.16.0 bổ sung khu vực **Saved comparison reports** ngay trong bảng đối chiếu gói bàn giao. Người dùng có thể nhấn **Refresh comparison reports** để quét `Releases/asf-comparisons`, xem trạng thái toàn vẹn (`Intact` / `Invalid`) của từng báo cáo theo chuẩn `ASF-COMPARISON-V1`, và nhấn **View report** để xác minh lại SHA-256 rồi đọc nguyên văn `report.txt` ngay trong ứng dụng kể cả sau khi khởi động lại.

## Vì sao chọn phạm vi này cho M20

1. **Khép kín vòng đời M18 → M19 → M20:** So sánh (M18) → Xuất báo cáo (M19) → **Quét danh mục & xem lại báo cáo bền vững (M20)**.
2. **An toàn tối đa, chi phí `0`:** Hoàn toàn chỉ đọc (không xóa báo cáo, không sửa gói bàn giao, không chạm SQLite, không thực thi mã lạ, không gọi cloud).
3. **Tái sử dụng chuẩn kiểm tra M16/M19:** Từng mục được kiểm tra độc lập; báo cáo hỏng không ảnh hưởng mục khác; thư mục tạm/tên lạ bị bỏ qua.

## Tiêu chí theo 8 vai trò

| Vai trò | Tiêu chí |
|---|---|
| ASF-ARC | Tái sử dụng `existing_child`, `local_directory`, `bounded_archive`, `handoff_fingerprint`, `prefixed_digest` trong `handoff.rs`. |
| ASF-AI | Hiển thị lại bằng chứng các gói do AI cục bộ tạo trước đó; không gọi API trả phí. |
| ASF-ENG | `list_comparison_reports` quét `Releases/asf-comparisons`; `read_comparison_report` xác minh lại SHA-256 và trả nội dung `report.txt` + `comparison.json`. |
| ASF-SEC | Chỉ nhận SHA-256 64 ký tự hex thường; bỏ qua tên lạ/tạm; báo cáo thiếu/sai định dạng/bị sửa trả lỗi riêng và bị chặn khi mở xem. |
| ASF-QA | Kiểm thử báo cáo nguyên vẹn, báo cáo bị sửa, thư mục rác/tạm bị bỏ qua, chặn path traversal, xem lại báo cáo sau restart, hồi quy `65+7=72`, QA bản cài riêng `0.16.0`. |
| ASF-KM | Giữ nguyên thông tin nghiệm thu và hướng dẫn xác nhận với bên gửi từ `report.txt`; SQLite snapshot khớp baseline M17. |
| ASF-UI | Nút `Refresh comparison reports`, danh sách báo cáo kèm trạng thái/cặp run/SHA-256, nút `View report` và khung xem `report.txt` chỉ đọc. |
| ASF-REL | NSIS `0.16.0`, QA định danh riêng, `verify-release.py`, gói `Releases\ASF-M20\ASF-0.16.0-alpha`, acceptance/checkpoint và tag Git `asf-m20-v0.16.0`. |

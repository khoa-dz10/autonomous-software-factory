# M16 — Danh mục gói đã nhận

Studio 0.12.0 thêm danh mục gói nhận đã lưu từ M15. Đọc thư mục Releases/asf-received, kiểm tra từng thư mục SHA-256 bằng bộ xác minh M14. Hiển thị thông tin đã xác minh hoặc lỗi riêng của từng gói. Danh mục có thể refresh và nạp thông tin gói vào form xác minh. Mã thư mục là mã đối chiếu cục bộ. Người dùng vẫn cần mã từ người gửi để xác nhận nguồn gốc.

| Vai trò | Tiêu chí |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Danh mục lấy trạng thái thực tế từ filesystem, không cần migration SQLite. Đọc được dữ liệu M15. |
| [ASF-AI](#private-session-reference-omitted) | Liệt kê gói của các ứng dụng AI trước đó, kiểm tra cục bộ. |
| [ASF-ENG](#private-session-reference-omitted) | Sắp xếp theo mã gói, hiển thị project/run/profile cho gói hợp lệ, trạng thái lỗi cho gói sai. Bỏ qua thư mục tạm và tên không đúng định dạng. |
| [ASF-SEC](#private-session-reference-omitted) | Chỉ đọc dữ liệu dưới thư mục nhận đã kiểm tra. Không thực thi archive. Kiểm tra cùng mã SHA-256 bốn tệp. |
| [ASF-QA](#private-session-reference-omitted) | Empty vault, gói hợp lệ, gói sửa, staging, refresh và nạp form. Hồi quy và QA trên bộ cài. |
| [ASF-KM](#private-session-reference-omitted) | Kế thừa manifest, SHA và trạng thái thực tế của bản lưu. |
| [ASF-UI](#private-session-reference-omitted) | Received handoffs, Refresh, Use stored details. Hiển thị lỗi riêng, không dùng thông tin manifest lỗi. |
| [ASF-REL](#private-session-reference-omitted) | NSIS 0.12.0 và QA định danh riêng, bảo toàn dữ liệu M15 và bản Studio hiện có. |

# M15 — Lưu gói bàn giao đã nhận

M15 chọn bước lưu gói sau xác minh M14. Studio 0.11.0 thêm Verify and save handoff. Bộ nhận kiểm tra lại bốn tệp và mã tham chiếu do người gửi cung cấp. Sau đó lưu đúng byte đã kiểm tra trong workspace, dưới Releases/asf-received/<SHA-256>. Gói vẫn là bản bàn giao độc lập, bên ngoài danh sách phiên bản đang hoạt động.

| Vai trò | Tiêu chí |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Dùng chung hàm xuất bản thư mục nguyên tử, khóa workspace và cấu trúc thư mục theo mã gói. |
| [ASF-AI](#private-session-reference-omitted) | Lưu gói ứng dụng do AI tạo ở các mốc trước, không gọi model. |
| [ASF-ENG](#private-session-reference-omitted) | Lưu đúng bốn tệp đã xác minh, hỗ trợ bốn CLI. Hai run có cùng project hoặc profile vẫn độc lập theo mã gói. |
| [ASF-SEC](#private-session-reference-omitted) | Lưu từ snapshot byte đã xác minh. Từ chối mã sai và bản lưu bị sửa, giữ bản cũ, không chạy chương trình. |
| [ASF-QA](#private-session-reference-omitted) | Kiểm thử mới, hồi quy và QA trên bản cài cho lưu, nhận trùng, mã sai, nguồn hoặc đích đã sửa, khởi động lại. |
| [ASF-KM](#private-session-reference-omitted) | Giữ manifest gốc, README và tóm tắt kiểm thử. Thư mục có thể xác minh lại bằng M14. |
| [ASF-UI](#private-session-reference-omitted) | Hai thao tác Verify handoff và Verify and save handoff. Phản hồi hiển thị thư mục lưu. |
| [ASF-REL](#private-session-reference-omitted) | NSIS 0.11.0, QA định danh riêng, giữ bản user và lịch sử workspace. |

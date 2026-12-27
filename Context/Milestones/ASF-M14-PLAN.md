# M14 — Xác minh gói bàn giao ở phía nhận

M14 tiếp nối tám vai trò của M13. Studio 0.10.0 tính SHA-256 trên tên, độ dài và nội dung của bốn tệp bàn giao. Người gửi chuyển mã đó qua kênh tin cậy. Người nhận nhập thư mục và mã để xác minh byte chính xác, độc lập với SQLite và model. Mã SHA-256 chỉ có giá trị đối chiếu với nguồn tin cậy.

| Vai trò | Tiêu chí |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Cùng cách tính SHA-256 ở đầu xuất và đầu nhận. Không cần cơ sở dữ liệu của dự án nguồn. |
| [ASF-AI](#private-session-reference-omitted) | Xác minh gói do AI tạo ở các mốc trước mà không gọi mô hình. |
| [ASF-ENG](#private-session-reference-omitted) | Hỗ trợ bốn CLI, kiểm tra đủ bốn tệp và archive digest, tương thích thư mục M13. |
| [ASF-SEC](#private-session-reference-omitted) | Bắt buộc mã nhận từ nguồn tin cậy. Đường dẫn trên ổ local, chỉ đọc tệp có tên cố định, giới hạn kích thước, từ chối reparse point, không thực thi archive. |
| [ASF-QA](#private-session-reference-omitted) | Hồi quy, gói nguyên vẹn, mã không khớp, tệp bị sửa, tệp thiếu/thừa, bản cài thật. |
| [ASF-KM](#private-session-reference-omitted) | Trả project, run, profile, mã archive và mã cả gói để đối chiếu bàn giao. |
| [ASF-UI](#private-session-reference-omitted) | Hiển thị mã gói sau Export run. Màn xác minh độc lập với lựa chọn dự án. |
| [ASF-REL](#private-session-reference-omitted) | NSIS 0.10.0, cài chạy QA trên bản sao M13, bảo toàn cài đặt người dùng. |

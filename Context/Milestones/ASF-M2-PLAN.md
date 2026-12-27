# ASF-M2 — Mục tiêu tích hợp Engine chính thức

M2 tiếp nối đề xuất ENG-M2 trong phiên chuyên trách Engine. Mục tiêu là chạy trọn chu trình phát triển calculator CLI từ dự án trên giao diện Tauri, sử dụng mô hình AI cục bộ, bằng chứng kiểm thử, sửa lỗi có giới hạn và gói sản phẩm được nghiệm thu.

| Phân hệ | Điều kiện nghiệm thu M2 |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Giao tiếp IPC thống nhất, lưu trạng thái theo dự án, phát hiện lượt chạy bị gián đoạn và ngăn xung đột giữa các phiên. |
| [ASF-AI](#private-session-reference-omitted) | Gọi Core chính thức để sinh mã và sửa lỗi, nhận cả Python thuần và code fence hợp lệ, giới hạn prompt và giữ chế độ offline. |
| [ASF-SEC](#private-session-reference-omitted) | Chỉ thực thi chương trình calculator qua kiểm tra AST đã giới hạn. Tiến trình kiểm thử không kế thừa khóa API, có timeout, Job Object và kiểm tra đường dẫn. |
| [ASF-ENG](#private-session-reference-omitted) | Một lệnh từ Engine chính thức sinh mã, kiểm thử và đóng gói vào thư mục riêng của dự án. |
| [ASF-QA](#private-session-reference-omitted) | Tự phát hiện lỗi chức năng, thử một bản sửa qua AI, kiểm thử lại và giữ bằng chứng mỗi lần. Bản thất bại không được công nhận phát hành. |
| [ASF-KM](#private-session-reference-omitted) | Đọc bài học đã được kiểm chứng ở M1, lưu bài học từ bản sửa đã qua kiểm thử M2 và có thể truy xuất lại. |
| [ASF-UI](#private-session-reference-omitted) | Chọn dự án, khởi chạy Engine, xem trạng thái và lịch sử lưu bền qua restart. |
| [ASF-REL](#private-session-reference-omitted) | Nghiệm thu gói .pyz bằng kiểm thử độc lập, ghi hash và bằng chứng phát hành. Build Tauri ngoại tuyến thành công. |

Giới hạn M2 là một profile calculator đã có khả năng xác thực an toàn. Phát triển ứng dụng tùy ý và sandbox tổng quát cấp hệ điều hành là các mục tiêu mở rộng tiếp theo. Không sử dụng API trả phí hay tải thêm mô hình. Nghiệm thu dựa trên kết quả thực thi thực tế.

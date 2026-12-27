# ASF-M7 — Windows installer và workspace vận hành độc lập

M7 tiếp nối M6 và chọn nhiệm vụ ASF-REL về triển khai ứng dụng Windows. Các phiên chuyên trách chưa ấn định tiêu chí M7 riêng. Mốc này đưa Studio lên bản alpha cục bộ 0.3.0, phát hành bộ cài NSIS theo người dùng, nhúng worker tin cậy và tách workspace dữ liệu khỏi thư mục cài đặt. Nghiệm thu cài đặt, nâng cấp từ bản M6 0.2.0, quay lui, cài lại và gỡ cài đặt với workspace và phiên bản ứng dụng đã phát hành được bảo toàn.

| Phân hệ | Điều kiện nghiệm thu M7 |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Chọn workspace qua tham số `--workspace`, biến môi trường, workspace hiện có và fallback nội bộ. Khởi tạo thư mục rỗng, mở lại DB cũ, tiếp tục khởi tạo gián đoạn, không yêu cầu mã nguồn. |
| [ASF-AI](#private-session-reference-omitted) | Studio đã cài nhận model và llama runtime có sẵn từ workspace đã cấu hình. Sinh mã thực tế bằng AI cục bộ trong workspace không chứa repo. |
| [ASF-ENG](#private-session-reference-omitted) | Worker Python được nhúng vào executable, stage mới theo lượt chạy, hoạt động khi workspace thiếu source, giữ hợp đồng M6 và lịch sử M5. |
| [ASF-SEC](#private-session-reference-omitted) | Từ chối khởi tạo thư mục dữ liệu ngoài phạm vi, kiểm tra containment, không cho script workspace thay thế worker nhúng, giữ AppContainer. SHA-256 bộ cài và executable. |
| [ASF-QA](#private-session-reference-omitted) | Hồi quy Rust/AI, chạy giao diện bản cài, thử workspace rỗng và phát hành ứng dụng, nâng cấp/quay lui/cài lại/gỡ cài. |
| [ASF-KM](#private-session-reference-omitted) | Bảo toàn SQLite, lesson, run và release head trên workspace sao chép qua các thao tác cài đặt; phát hành mới trên workspace riêng. |
| [ASF-UI](#private-session-reference-omitted) | Hiển thị version, workspace, trạng thái Python, source self-test theo khả năng; tạo dự án và sinh/phát hành từ giao diện Studio đã cài. |
| [ASF-REL](#private-session-reference-omitted) | Hai installer Windows thực tế (M6 0.2.0, M7 0.3.0), cài theo người dùng vào F, nâng cấp/quay lui local và gỡ cài. Manifest SHA-256, hướng dẫn vận hành. |

M7 nghiệm thu bản cài alpha sử dụng binary debug đã kiểm thử, không ký số do chưa có chứng thư. WebView2 và Python 3.12+ là phụ thuộc có sẵn, model Qwen và llama runtime dùng dữ liệu được cấu hình tại workspace. Tự động cập nhật qua mạng và bản release ký số là mục tiêu sau. Bộ cài không gói model 1,1 GB, hạn chế dung lượng ổ C; nghiệm thu trên thư mục test riêng trên F.

Nguồn cấu hình NSIS: [Tauri Windows Installer](https://v2.tauri.app/distribute/windows-installer/) và [Tauri Configuration](https://v2.tauri.app/reference/config/).

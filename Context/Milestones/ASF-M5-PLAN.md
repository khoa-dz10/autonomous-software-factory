# ASF-M5 — Quản lý phiên bản, phát hành có kiểm thử và quay lui

Sau M4, ASF có bốn profile CLI đã nghiệm thu nhưng chưa có phiên bản phát hành hiện hành, quy trình tái kiểm chứng trước phát hành và cơ chế quay lui. Các phiên chuyên trách chưa đặt tiêu chí M5 riêng. Phạm vi mốc này được xác lập từ nhiệm vụ phát hành, kiểm thử, quản lý dự án và bảo mật của tám phân hệ.

| Phân hệ | Điều kiện nghiệm thu M5 |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Lưu phiên bản, nhật ký thao tác và phiên bản đang hoạt động theo project/profile; chuyển trạng thái trong transaction SQLite, phục hồi gián đoạn và tương thích dữ liệu M4. |
| [ASF-AI](#private-session-reference-omitted) | Sinh phiên bản mới của ứng dụng nhiều module bằng Core cục bộ. Các phiên bản đã phát hành giữ nguyên mã AI và nguồn gốc lượt sinh. |
| [ASF-ENG](#private-session-reference-omitted) | Publish từ lượt được chấp nhận, Activate phiên bản đã phát hành sau tái kiểm chứng; lưu gói độc lập với thư mục sinh mã. Cùng một quy trình cho bốn profile. |
| [ASF-SEC](#private-session-reference-omitted) | SHA-256 đúng với bằng chứng gốc, giới hạn kích thước zip và kiểm tra danh sách thành viên/AST/wrapper tin cậy trước chạy; kiểm thử lại AppContainer. Gói bị sửa, vị trí dữ liệu sai và lượt chưa đạt bị từ chối. Thu hồi sandbox của thao tác phát hành gián đoạn. |
| [ASF-QA](#private-session-reference-omitted) | Tái chạy bộ hồi quy của bốn profile cùng dữ liệu mới; kiểm thử thay thế, quay lui, thay đổi gói và gián đoạn. Phiên bản đang hoạt động chỉ thay đổi khi nghiệm thu thành công. |
| [ASF-KM](#private-session-reference-omitted) | Liên kết phiên bản với lượt sinh, manifest và bằng chứng; lịch sử thao tác, bài học đã kiểm chứng M3/M4 còn nguyên và có thể truy xuất. |
| [ASF-UI](#private-session-reference-omitted) | Publish, Activate, trạng thái Active, hash và nhật ký phát hành từ Tauri. Nghiệm thu hai phiên bản CSV, quay lui và mở lại ứng dụng. |
| [ASF-REL](#private-session-reference-omitted) | Bản phát hành ứng dụng gồm .pyz, manifest, qualification evidence; kiểm tra độc lập gói của phiên bản đang hoạt động, build desktop offline. |

M5 tiếp tục dùng Python CLI trên Windows và mô hình đã có. Bộ cài Windows hoàn chỉnh của Studio, phát triển ứng dụng tùy ý và chi phí cloud vẫn chưa nằm trong phạm vi nghiệm thu. Dữ liệu kiểm thử thực hiện trong workspace sao chép riêng trên ổ F.

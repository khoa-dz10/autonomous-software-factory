# M18 — So sánh hai gói bàn giao

Studio 0.14.0 bổ sung lựa chọn gói gốc và so sánh với một gói khác từ danh mục nhận hoặc lưu trữ. Studio xác minh lại SHA-256 của cả hai gói trước khi đối chiếu chương trình, manifest, tóm tắt nghiệm thu và README. Kết quả thể hiện project, run, profile, số kiểm thử và trạng thái acceptance gate đã ghi trong gói.

| Vai trò | Tiêu chí |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Đọc hai snapshot qua bộ xác minh hiện có, dưới khóa workspace. |
| [ASF-AI](#private-session-reference-omitted) | Đối chiếu các gói ứng dụng do AI tạo trước đây. |
| [ASF-ENG](#private-session-reference-omitted) | Báo giống hoặc khác cho từng tệp, kể cả khi hai profile có tên archive khác nhau. |
| [ASF-SEC](#private-session-reference-omitted) | Chỉ nhận SHA-256 và khu vực danh mục. Xác minh lại tại thao tác. |
| [ASF-QA](#private-session-reference-omitted) | Hai bản cùng profile, khác profile, khác kho, bị sửa sau khi chọn, kiểm thử hồi quy và bản cài. |
| [ASF-KM](#private-session-reference-omitted) | Hiển thị thông tin nghiệm thu của bên phát hành từ các manifest đã kiểm tra. |
| [ASF-UI](#private-session-reference-omitted) | Chọn gốc, đối chiếu từ danh mục và xóa lựa chọn. |
| [ASF-REL](#private-session-reference-omitted) | NSIS 0.14.0, QA riêng và checkpoint. |

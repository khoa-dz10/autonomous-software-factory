# M17 — Lưu trữ và khôi phục gói đã nhận

M17 chọn bổ sung vòng đời lưu trữ cho danh mục M16. Studio 0.13.0 chuyển thư mục trọn gói theo SHA-256 giữa Releases/asf-received và Releases/asf-archived dưới khóa workspace. Gói lưu trữ có danh mục riêng. Khôi phục đưa gói trở lại danh mục nhận. Chuyển thư mục giữ nguyên byte và gói lỗi vẫn được đánh dấu lỗi.

| Vai trò | Tiêu chí |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Trạng thái theo filesystem, chuyển thư mục một lần dưới khóa workspace, giữ tương thích M16. |
| [ASF-AI](#private-session-reference-omitted) | Quản lý các gói do AI tạo ở mốc trước bằng thao tác cục bộ. |
| [ASF-ENG](#private-session-reference-omitted) | Archive, Restore, refresh và restart. Gói nhận lại khi đang archived yêu cầu Restore. |
| [ASF-SEC](#private-session-reference-omitted) | Backend chỉ nhận SHA-256, từ chối đường dẫn ngoài kho và đích đã tồn tại. |
| [ASF-QA](#private-session-reference-omitted) | Ca archive, restore, xung đột, nhận lại, byte-exact trên bản cài và bộ hồi quy. |
| [ASF-KM](#private-session-reference-omitted) | Lưu giữ toàn bộ gói và trạng thái toàn vẹn. |
| [ASF-UI](#private-session-reference-omitted) | Danh mục nhận và lưu trữ, thao tác Archive hoặc Restore theo trạng thái. |
| [ASF-REL](#private-session-reference-omitted) | NSIS 0.13.0. QA định danh riêng và xác minh bản user trước/sau. |

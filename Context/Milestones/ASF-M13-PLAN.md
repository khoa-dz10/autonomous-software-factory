# M13 — Gói bàn giao phiên bản đã phát hành

Chọn mục tiêu từ tám vai trò của M12. Studio 0.9.0 xuất thư mục bàn giao cho một run đã publish, gồm zipapp, manifest gốc, bản tóm tắt kiểm thử và README. Thư mục tự đặt tên trong release/asf-exports. Mỗi lượt xuất đọc đúng operation publish và xác minh toàn vẹn. Gói có thể chạy bằng Python 3.12+ ngoài Studio.

| Vai trò | Tiêu chí |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Xuất thư mục hoàn chỉnh bằng rename cùng volume. Khóa chung Engine. Xuất lại cùng phiên bản tái sử dụng thư mục nếu còn nguyên vẹn. |
| [ASF-AI](#private-session-reference-omitted) | Dùng gói do AI sinh đã publish. Chạy sample offline ngoài Studio. |
| [ASF-ENG](#private-session-reference-omitted) | Tích hợp đúng project/run/profile, hỗ trợ bốn CLI và cả phiên bản inactive. |
| [ASF-SEC](#private-session-reference-omitted) | Chỉ dùng ID đã publish, đường dẫn cố định. Chặn archive hoặc manifest sai, thư mục xuất đã bị sửa. Tóm tắt dùng số liệu và ID thay vì dữ liệu case. |
| [ASF-QA](#private-session-reference-omitted) | Kiểm thử tự động, hồi quy, xuất trên bản cài thật và chạy độc lập. |
| [ASF-KM](#private-session-reference-omitted) | Manifest gốc giữ provenance. Tóm tắt ghi publish operation, qualification và acceptance gate nếu có. |
| [ASF-UI](#private-session-reference-omitted) | Nút Export run và đường dẫn kết quả. |
| [ASF-REL](#private-session-reference-omitted) | NSIS 0.9.0, bản QA định danh riêng, hash và bằng chứng. |

Bản cài alpha debug chưa ký số. Phạm vi bốn CLI hiện có. Bằng chứng chỉ mô tả lần publish gốc.

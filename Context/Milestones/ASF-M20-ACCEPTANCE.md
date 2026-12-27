# M20 — Nghiệm thu Studio 0.16.0-alpha

Đạt. Studio hiển thị danh mục ba báo cáo so sánh đã lưu từ M19 và mở được báo cáo run 3 so với run 6. Khi sửa report.txt của một bản sao trong workspace thử, ứng dụng từ chối mở báo cáo đó và danh mục báo hai mục nguyên vẹn, một mục sai SHA-256. Sau khi khôi phục và khởi động lại, cả ba mục hợp lệ. Thư mục tạm và thư mục lạ được bỏ qua.

Bộ cài Windows QA được cài và gỡ trong thư mục riêng. Hai bộ cài dùng cùng tệp thực thi. Snapshot workspace trước và sau khi gỡ trùng nhau và khớp baseline M17. Bản 0.13.0 trên máy giữ nguyên theo snapshot. Bộ cài chuẩn là bản alpha từ build debug, chưa ký số.

Hồi quy đạt 72 ca gồm 65 ca mặc định, sáu ca chạy mô hình cục bộ và một ca mô phỏng. Lượt chạy nhóm bổ sung thiếu cấu hình đường dẫn prompt cho một ca. Lượt chạy riêng trên cùng binary với cấu hình đầy đủ xác nhận ca đó đạt. Nhật ký của cả hai lượt chạy được lưu trong evidence. Kiểm tra build frontend đạt.

Commit 85be6bdc10f8d0d438d7ecbc92d9c702cef5ce65. Tag local asf-m20-v0.16.0. SHA-256 của bộ cài chuẩn là d48185fff932aa8698d9eaa78a2d6811f5e96612013caf2159091ee031d3f9b7.

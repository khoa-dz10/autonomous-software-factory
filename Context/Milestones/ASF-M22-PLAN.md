# M22 — Kiểm thử chấp nhận ngay lần phát hành đầu

Pilot M21 trên Studio 0.16.0 buộc phải phát hành trước khi nút Preview cho phép lưu ca CSV. Người thao tác phải kích hoạt lại để chạy ca đó. Gói bàn giao vẫn mang bằng chứng của lần publish đầu chưa có ca chấp nhận. M22 ưu tiên cho phép gắn ca vào run đã build đạt trước khi publish, rồi lưu kết quả vào đúng bản phát hành.

1. Cho phép mở biểu mẫu ca chấp nhận từ một run đã build đạt. Tiếp tục kiểm tra dự án, profile, cấu trúc đầu vào và giới hạn dữ liệu phía Engine. Dùng lại bảng ca hiện hành nếu phù hợp với dữ liệu đã lưu.
2. Trong lần publish đầu, kiểm tra ca đã bật trên đúng archive của run, trước khi ghi bản phát hành và đổi phiên bản active. Ca thất bại phải để lại kết quả kiểm thử và giữ active hiện có, kể cả khi trang bị đóng giữa chừng.
3. Trong gói bàn giao của lần publish đạt, verification.json cần ghi đúng số ca đạt và mã SHA-256 của archive được kiểm thử. Tái kiểm tra hành vi Preview đối với bản đã phát hành và khả năng xem gói từ các phiên bản cũ.

Nghiệm thu bằng một dự án mới với input.csv của M21. Lưu ca trước publish, dùng đáp án sai để xác nhận publish bị chặn và active được giữ, rồi sửa ca và xác nhận chỉ một lần publish thành công. Xuất gói, xác minh SHA-256 và đọc gate 1/1 ngay trong verification.json. Chạy hồi quy chính trong workspace tách biệt. Sau đó đo lại quy trình và đối chiếu với M21.

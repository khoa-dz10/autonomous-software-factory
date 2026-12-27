# M27 — Nguồn gốc của ca kiểm thử đã sửa

Sau M26, người xem ca thay thế cần biết ca nào đã được sửa, mở lại được dữ liệu của lần phát hành liên quan và biết kỳ vọng mới có khớp thực tế đã ghi hay không. M27 thêm thông tin này khi lưu, kiểm tra mối liên hệ trong Engine và ghi cùng giao dịch thay ca. Với ca sửa thủ công chỉ ghi ca gốc. Không suy đoán liên hệ cho dữ liệu cũ.

Nghiệm thu trên workspace thử sao chép. Kiểm tra hủy không tạo liên kết, lưu có chủ đích, tra cứu sau khởi động lại, lưu trữ ca cũ, phát hành và mở lại bằng chứng gốc. Xác minh không gán nhầm lần phát hành, dữ liệu trước M27 và các chỉ tiêu CSV. Chạy hồi quy mặc định và đóng gói Studio 0.22.0-alpha.

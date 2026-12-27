# M23 — Sửa kỳ vọng của ca chấp nhận

M22 yêu cầu lưu trữ ca có đáp án sai rồi nhập lại cả dữ liệu CSV. M23 thêm thao tác sửa kỳ vọng của ca đang bật. Studio nạp sẵn kỳ vọng, giữ dữ liệu đầu vào và tên ca. Khi lưu, Studio tạo ca mới và lưu trữ bản cũ trong cùng giao dịch. Lịch sử vẫn chỉ đến ID và kỳ vọng đã dùng. Dùng giao dịch và khóa Engine hiện có để loại trừ thay đổi giữa một lần phát hành.

Nghiệm thu bằng ca CSV M22 đã lưu. Kiểm tra ca sai chặn phát hành, sửa đầu ra kỳ vọng ngay trên ca đó rồi xác minh lần phát hành thành công dùng đúng ID mới và gói bàn giao ghi 1/1. Đối chiếu ID, dữ liệu đầu vào, ca cũ và lịch sử trong cơ sở dữ liệu. Chạy hồi quy mặc định và đóng gói Studio 0.18.0-alpha nếu đạt.

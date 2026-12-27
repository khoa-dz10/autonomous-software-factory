# M23 — Nghiệm thu Studio 0.18.0-alpha

Studio cho sửa mã thoát và đầu ra mong đợi của một ca đang bật. Nút **Revise expectations for case** nạp sẵn kỳ vọng. Lưu tạo ca mới với cùng tên, đầu vào, profile và run gốc, đồng thời lưu trữ ca cũ. Hai thay đổi cùng một giao dịch. Các ca cũ vẫn được tính vào giới hạn 50 ca của dự án.

Pilot bản Windows QA dùng bộ CSV tổng hợp của M22. Ca 13 mong đợi sai tổng nên lần publish bị chặn. Sau khi mở lại ứng dụng, người thao tác sửa kỳ vọng ngay từ ca cũ. Lần publish của run 10 dùng ca 14 và đạt 1/1. Đối chiếu SQLite xác nhận kỳ vọng sai và ID cũ vẫn được giữ trong lịch sử. Gói bàn giao ghi 1/1 và đầu ra chạy độc lập khớp tổng 666490.00 trên tám dòng. Sửa ca sai chỉ cần ba thao tác trong pilot, từ mở biểu mẫu đến lưu, so với bảy thao tác lưu trữ và nhập lại ở M22.

Bộ hồi quy Rust mặc định đạt 66/66. Ca mới kiểm tra lỗi ghi khi tạo bản sửa và xác nhận ca cũ vẫn được bật sau khi giao dịch bị hủy. Build frontend đạt. Bảy ca bổ sung đánh dấu ignored nằm ngoài lượt hồi quy. Pilot có sử dụng mô hình cục bộ. Dữ liệu câu trả lời, ca và lịch sử M22 được đối chiếu sau nghiệm thu, cùng Preview và gói bàn giao run 3 cũ.

Lượt kiểm tra tự động đầu tiên dừng ở cách đọc nhãn biểu mẫu trong Windows. Lượt chạy lại đầy đủ trên một dự án thử mới đạt sau khi cập nhật cách đọc nhãn. Bản QA được gỡ và bản 0.13.0 đang cài khớp ảnh chụp trạng thái trước thử nghiệm. Bộ cài alpha là build debug chưa ký số.

Nhánh asf-m23, commit f72e9f3c8ec29cc7bff3ffaecc65d83f4db284d9 và tag cục bộ asf-m23-v0.18.0.

# M24 — Nghiệm thu Studio 0.19.0-alpha

Trong **Release history**, nút **View results for case** hiển thị mã thoát, đầu ra chuẩn và đầu ra lỗi kỳ vọng và thực tế của ca thất bại. Studio tải chi tiết khi mở. Chi tiết lấy từ lần phát hành đã ghi, theo đúng dự án, mã lần phát hành và mã ca.

Pilot Windows QA đọc lại ca 13 của run 10, ở lần publish bị chặn số 20. Ca này đã lưu trữ và được thay bằng ca 14 trong M23. Giao diện hiện tổng kỳ vọng 666490.01, tổng thực tế 666490.00, hai mã thoát bằng 0 và hai đầu ra lỗi rỗng. Kết quả khớp sau khi thu gọn, mở lại và khởi động lại Studio. SHA-256 của tệp SQLite trước và sau trùng nhau.

Frontend đạt. Hồi quy Rust mặc định đạt 66/66. Ca hồi quy xác nhận lấy đúng kết quả theo lần phát hành và từ chối mã ca hoặc dự án không khớp. Bảy ca bổ sung được đánh dấu ignored nằm ngoài lượt này. Pilot dùng kết quả lưu từ M23.

Các lượt kiểm tra giao diện đầu tiên cần điều chỉnh cách nhận nút mở rộng và nhãn mã thoát trong Windows UI Automation. Lượt cuối đã chạy đủ và đạt. Bản QA đã được gỡ. Bản 0.13.0 hiện có khớp trạng thái trước nghiệm thu. Bộ cài alpha dùng build debug và chưa ký số.

Nhánh asf-m24, commit 1018f8ee0a6103fbed9d65cd7e75c2d3cc612fbe, tag cục bộ asf-m24-v0.19.0.

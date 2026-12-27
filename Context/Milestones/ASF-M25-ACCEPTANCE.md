# M25 — Nghiệm thu Studio 0.20.0-alpha

Trong **Release history**, chọn **View results for case** trên ca thất bại. Studio hiển thị vị trí đầu tiên bị lệch cho từng luồng đầu ra chuẩn và đầu ra lỗi. Dòng và cột bắt đầu từ 1. Cột đếm theo ký tự Unicode, mỗi tab được tính một vị trí. Mã thoát khác nhau được báo riêng. Toàn bộ kết quả thô của M24 nằm bên dưới.

## Trên bản cài QA

Ca 13 từng chặn lần phát hành 20 của run 10. Sau khi ca 14 thay thế ca cũ, ứng dụng vẫn đọc đúng dòng 2 cột 16. Tổng kỳ vọng là 666490.01 và tổng thực tế là 666490.00. Khi thu gọn rồi mở lại và khi khởi động lại ứng dụng, Studio vẫn chỉ ra ký tự 1 so với 0. Hai mã thoát bằng 0 và hai luồng lỗi rỗng. Mã SHA-256 của tệp SQLite trước và sau thao tác giống nhau.

## Kiểm tra bổ sung

Trên một bản sao khác với đầu ra giả lập, giao diện nhận diện đúng mã thoát 0 so với 2, một ký tự B thừa sau ký tự Unicode và dấu cách so với tab. Trình kiểm tra tự động nhận nhãn mã thoát theo nội dung hiển thị vì Windows đưa nhãn này ra dưới dạng văn bản tĩnh.

Build frontend đạt. Bộ Rust mặc định đạt 68/68, gồm hai ca mới về Unicode, CRLF, ký tự ẩn, dữ liệu thiếu và kết thúc chuỗi. Bảy ca bổ sung đánh dấu ignored nằm ngoài lượt này. Giao diện đã được kiểm tra trên bộ cài QA riêng, có cùng tệp thực thi với bộ cài chuẩn. Bản QA đã gỡ và bản cài hiện có giữ nguyên theo ảnh chụp trước, sau. Bộ cài alpha là build debug chưa ký số.

Nhánh asf-m25, commit 8275f5d7bf7d3cb6f919b92df90c7c3094c5441c và tag cục bộ asf-m25-v0.20.0.

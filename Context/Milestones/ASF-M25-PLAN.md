# M25 — Tìm vị trí sai trong kết quả phát hành

Chỉ ra dòng, cột và ký tự đầu tiên không khớp riêng cho đầu ra chuẩn và đầu ra lỗi. Đánh số từ 1 theo ký tự Unicode, tuân theo phép so sánh của Studio khi xử lý CRLF và một ký tự xuống dòng cuối. Chỉ rõ khi một bên đã hết dữ liệu. Hiện riêng trường hợp mã thoát lệch. Giữ kết quả thô M24, đọc từ bản ghi lịch sử và không thay đổi quyết định phát hành.

Nghiệm thu trên bản cài riêng và bản sao dữ liệu M24. Ca 13 của run 10, lần phát hành số 20 phải chỉ đúng dòng 2 cột 16 với kỳ vọng 1 và thực tế 0. Kiểm tra khi mở lại, khởi động lại, dữ liệu SQLite, ca đã được thay thế và bộ hồi quy mặc định.

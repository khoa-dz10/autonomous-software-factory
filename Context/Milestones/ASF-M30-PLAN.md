# M30 — Chọn trực tiếp ca đối chiếu

M29 cần nhiều lần bấm Earlier để tìm ca cũ. Với Studio 0.25.0-alpha, người kiểm tra chọn một ca tiền nhiệm từ danh sách để so sánh với ca đang xem. Giữ IPC đọc của M29, chỉ đi theo liên kết đã ghi nhận trong dự án. Phạm vi là bản phát triển Windows cục bộ.

## Tiêu chí nghiệm thu
- Chuỗi 19 mở ở 18. Danh sách 18, 17, 16, 15 cho chọn thẳng 15 rồi chọn giữa chuỗi. Earlier và Later cập nhật hai chiều, giữ mốc 19 và lựa chọn khi đóng mở.
- Kết quả đúng cho Unicode, đầu ra rỗng, mã thoát và cặp trùng kỳ vọng 15/20. Ca chỉ có một tiền nhiệm dùng giao diện gọn M29. Cô lập khi đổi dự án.
- Khi truy vấn lỗi, trả lựa chọn về cặp hiển thị và cho thử lại. Chặn thao tác chồng nhau khi đang tải.
- npm test, Rust mặc định và desktop Windows trên bản sao history/manual/chain/equal qua hai lượt khởi động. Kiểm tra SHA-256 SQLite, integrity_check và foreign_key_check. Ghi nhận riêng thử nghiệm mô phỏng lỗi.

## Điều kiện phát hành Windows
Tiếp tục theo yêu cầu phát hành M30. Chạy lại frontend và Rust trên commit đã push, xác nhận hai job CI đạt. Build NSIS release x64, đối chiếu version, chữ ký và SHA-256. Cài với định danh QA riêng, so khớp chương trình thực tế trong gói chuẩn, kiểm tra bốn workspace qua hai lần mở, gỡ QA và đối chiếu bản cài hiện có. Chỉ công bố bản alpha sau khi đạt các bước trên. Ghi lại commit, tag, manifest và kết quả trong bàn giao.

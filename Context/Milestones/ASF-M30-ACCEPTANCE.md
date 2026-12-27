# M30 — Nghiệm thu chọn ca đối chiếu

Studio 0.25.0, bản phát triển Windows trên nhánh asf-m30, xuất phát từ 27a2e21. Dữ liệu kiểm tra ở Testing/ASF-M30. Bản desktop được biên dịch bằng cargo build --locked --manifest-path src-tauri/Cargo.toml -j 1. SHA-256 của studio.exe là bca0fc3493dd46d109bb8d92c244478a46ba000a39f517b7b5d9fd6aac6db8fa.

## Kiểm tra trên ứng dụng Windows
Dùng pilot.ps1 với UI Automation, hai lần mở độc lập cho mỗi bản sao M29. Đối chiếu pilot-result.json với SQLite bằng verify-pilot.py.

| Dữ liệu | Thao tác và kết quả |
|---|---|
| chain | Mở ca 19 tại 18. Chọn trực tiếp 15, rồi 17. Đi lùi tới 16, 15, thu gọn và mở lại ở 15. Đi tới 16, 17, 18. Kết quả khớp stdout, stderr, mã thoát 0/2, ký tự đ và cuối chuỗi. Đổi dự án xóa bảng so sánh cũ. |
| equal | Từ 20 chọn thẳng 15. Hai ca trùng kỳ vọng. Later tới 16 hiện chênh lệch, Earlier về 15 hiện lại kết quả trùng. |
| history | Đối chiếu 12 với 15 và xem nguồn operation 19. Ca cũ thiếu liên kết và dự án khác không có nút so sánh sai. |
| manual | Đối chiếu 15 với 16. Ca sửa tay có một tiền nhiệm nên giao diện chỉ hiển thị kết quả. |

Cả bốn tệp SQLite khớp SHA-256 trước và sau với bộ dữ liệu gốc, integrity_check trả ok và foreign_key_check trả 0 hàng. Đã đối chiếu liên kết revision và đầu ra với SQLite chỉ đọc.

## Kiểm tra lỗi và hồi quy
- Edge với IPC mô phỏng trong browser.py. Mở 19, kiểm tra thứ tự 18/17/16/15 và loại ca 14 ngoài chuỗi. Mô phỏng lỗi khi chọn 15, xác nhận khóa thao tác trong lúc tải rồi trả về 18. Thử lại thành công, Later đồng bộ về 16. Đổi dự án khi đang chờ 17 và xác nhận kết quả cũ không xuất hiện.
- npm.cmd test đạt (TypeScript và kiểm tra cú pháp JavaScript). git diff --check đạt.
- cargo test --locked --manifest-path src-tauri/Cargo.toml -j 1 -- --test-threads=1 đạt 72 ca, 0 lỗi, 7 ca bỏ qua (329.97 giây). Ca Rust kiểm tra tiền nhiệm đã ghi nhận, ca ngoài chuỗi, chiều ngược và dự án khác đạt. Các ca bỏ qua cần workspace hoặc mô hình riêng.

Phạm vi nghiệm thu là bản phát triển Windows cục bộ. Bản công bố gần nhất là M29. CI từ xa, bộ cài M30, suy luận bằng model thật và cloud trực tiếp nằm ngoài đợt kiểm tra này.

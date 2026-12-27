# M28 — Nghiệm thu Studio 0.23.0-alpha

## So sánh kỳ vọng đã lưu

Trong **Acceptance cases**, chọn **Compare expectations for case** ở ca đã sửa. Studio hiển thị số ca cũ, số ca mới và các trường đã thay đổi. Với mỗi đầu ra đã sửa, dòng tóm tắt cho biết dòng, cột và ký tự đầu tiên bị lệch. Hai khối **Before** và **After** chứa toàn bộ nội dung cũ và mới của trường đó. Dòng và cột được đánh số từ 1, cột đếm ký tự Unicode. Nút **Hide expectations for case** thu gọn phần so sánh.

## Kết quả trên bản cài QA

| Workspace M27 | Ca gốc → ca sửa | Tổng trước → sau | Vị trí đầu tiên lệch |
| --- | --- | --- | --- |
| Tham chiếu lần phát hành 19 | 12 → 15 | 666490.01 → 666490.00 | Dòng 2, cột 16 |
| Sửa thủ công | 15 → 16 | 666490.00 → 666490.02 | Dòng 2, cột 16 |

Cả hai lần kiểm tra đều hiển thị đúng giá trị trong SQLite. Thu gọn rồi mở lại và khởi động lại Studio cho kết quả giống nhau. SHA-256 của từng tệp SQLite trước và sau trùng khớp. Ca đã lưu trữ vẫn tra cứu được. Trong bản ghi của ca 15, người kiểm tra có thể mở đồng thời kết quả gốc của lần phát hành 19. Khi chuyển dự án, giao diện chỉ hiển thị liên kết thuộc dự án được chọn.

## Kiểm tra bổ sung và đóng gói

Trên bản sao thứ ba, bộ thử tạo ba phiên bản thủ công nối tiếp nhau từ ca 16. Phiên bản 17 đổi mã thoát từ 0 sang 2. Phiên bản 18 thêm nội dung vào đầu ra lỗi rỗng. Phiên bản 19 đổi ký tự sau biểu tượng 🧾 từ ! thành ? ở dòng 2, cột 2. Đã đối chiếu lịch sử và khóa ngoại SQLite, mở lại ca lưu trữ và kiểm tra sau khi khởi động lại.

Build giao diện đạt. Bộ Rust mặc định đạt 70/70. Bảy ca đánh dấu ignored nằm ngoài lượt này. Ca hồi quy mới kiểm tra ký tự Unicode và dòng trống cuối có chủ đích khi so sánh hai kỳ vọng đã được chuẩn hóa lúc lưu.

Bản cài QA riêng dùng cùng tệp thực thi với bản đóng gói tiêu chuẩn. Sau khi gỡ QA, ảnh chụp trạng thái bản đang cài 0.13.0 khớp với trước nghiệm thu. Bộ cài Windows x64 alpha dùng build debug, chưa ký số.

Nhánh asf-m28, commit 533c685c24e81f2eaecb0baf23c52285f7778e00 và tag cục bộ asf-m28-v0.23.0.

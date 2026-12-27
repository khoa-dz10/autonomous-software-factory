# M27 — Nghiệm thu Studio 0.22.0-alpha

## Tra lại nguồn gốc ca kiểm thử

Vào **Acceptance cases** để xem ca gốc và lần phát hành dùng làm căn cứ. Chọn **View source results for case** để mở bản ghi gốc ở chế độ chỉ đọc. Studio so sánh kỳ vọng đã lưu với mã thoát, đầu ra chuẩn và đầu ra lỗi sau khi chuẩn hóa xuống dòng như lúc kiểm thử.

**Matches recorded results** chỉ có nghĩa là ba giá trị được đối chiếu đều khớp dữ liệu của lần chạy đó. **Differs from recorded results** xuất hiện khi có chênh lệch. Nếu thiếu kết quả, Studio báo **Recorded results incomplete**. Khi sửa từ danh sách ca, nhãn **Manual revision** chỉ kèm mã ca gốc.

## Kết quả bản cài thử

Trên bản sao workspace M25, lần phát hành 19 của run 9 bị chặn do ca 12. Hủy bản nháp giữ nguyên SHA-256 tệp SQLite sau khi nâng cấp. Sau khi lưu, Studio tạo ca 15, lưu trữ ca 12 và ghi một liên kết khớp kết quả. Lượt phát hành mới đạt 1/1 với ca 15. Khi khởi động lại, từ ca 15 mở được kết quả cũ ở dòng 2 cột 16, kỳ vọng 1, thực tế 0. Toàn bộ bản ghi phát hành cũ được đối chiếu và giữ nguyên. Kiểm tra độc lập 8 dòng CSV bằng Decimal khớp cả năm chỉ tiêu, tổng 666490.00.

## Chuyển dữ liệu và hồi quy

Trên bản sao khác từ M26, Studio giữ 15 ca có sẵn và 22 bản ghi phát hành. Ca 15 cũ không được tự gắn nguồn. Sửa thủ công tạo ca 16, có ca gốc 15 và không gắn lần phát hành. Kiểm tra toàn vẹn SQLite và khóa ngoại đạt. Đã xác nhận nhãn sau khi khởi động lại.

Build frontend đạt. Bộ hồi quy Rust mặc định đạt 69/69. Bảy ca phụ được đánh dấu ignored và nằm ngoài lượt này. Ca mới kiểm tra nguồn không hợp lệ, sai mã ca, kỳ vọng khớp và khác, cùng việc hoàn tác toàn bộ thay đổi khi ghi liên kết thất bại.

Đã cài và gỡ bản QA riêng trên Windows x64. Tệp thực thi QA khớp với tệp desktop dùng để đóng bộ cài chuẩn. Bản 0.13.0 đang cài giữ nguyên theo đối chiếu trước và sau. Bản alpha là build debug chưa ký số.

Nhánh asf-m27, commit 442140600af92d5966cce4e0f74d029eaf32c977 và tag cục bộ asf-m27-v0.22.0.

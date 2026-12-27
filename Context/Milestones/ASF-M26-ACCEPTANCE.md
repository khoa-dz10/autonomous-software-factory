# M26 — Nghiệm thu Studio 0.21.0-alpha

Trong **Release history**, chọn **View results for case** rồi **Revise expectations for case … from this result**. Studio mở kỳ vọng đã lưu và hiển thị kết quả ghi nhận bên cạnh biểu mẫu. Người dùng có thể tự nhập giá trị hoặc chọn **Use actual results as draft**. Đối chiếu lại yêu cầu của dự án trước khi bấm **Save revised case**. **Cancel** hủy bản nháp.

## Nghiệm thu trên bộ cài thử

Bản sao dữ liệu M25 có hai ca thất bại của M23. Ca 13 đã lưu trữ chỉ cho xem lịch sử, dù ca 14 cùng tên đang bật. Thao tác sửa từ lần phát hành 19 mở đúng ca 12 của run 9, giữ tổng kỳ vọng ban đầu 666490.01 và hiện số thực tế 666490.00. Sau khi chép kết quả rồi hủy và đóng ứng dụng, tệp SQLite có cùng SHA-256 với trước thao tác.

Sau khởi động lại, người kiểm tra mở lại bản nháp và lưu. Studio lưu trữ ca 12, tạo duy nhất ca 15 và giữ nguyên dữ liệu vào, tên, profile và run gốc. Lệnh publish riêng cho run 9 đạt 1/1 với ca 15. Mở lại Studio vẫn thấy lịch sử thất bại cũ ở dòng 2 cột 16. Đối chiếu SQLite giữ toàn bộ bản ghi phát hành trước đó. Phép tính Decimal độc lập trên 8 dòng CSV khớp cả năm giá trị, gồm tổng 666490.00 và trung bình 83311.25.

## Kiểm tra bổ sung

Bản sao thử riêng với dữ liệu giả lập xác nhận Studio chặn sao chép đầu ra thiếu hoặc vượt giới hạn 16 KiB theo UTF-8. Nếu kỳ vọng đã thay đổi, lịch sử chỉ cho xem. Ca có mã thoát 2, đầu ra chuẩn chứa văn bản giống thẻ HTML và đầu ra lỗi vẫn chép đúng vào bản nháp. Không có thay đổi SQLite sau khi hủy.

Build frontend đạt. Hồi quy Rust mặc định đạt 68/68. Bảy ca bổ sung đánh dấu ignored nằm ngoài lượt này. Bộ kiểm tra giao diện đã được điều chỉnh để đọc nhãn văn bản trong nhóm trường Windows. Sau khi quá trình đóng gói lại gặp tệp đang được dùng, lượt nghiệm thu hoàn chỉnh sử dụng bộ cài QA đã tạo trước đó, đối chiếu mã SHA-256 tệp thực thi. Bản QA đã gỡ và bản 0.13.0 hiện có khớp trạng thái trước thử. Bộ cài alpha là build debug chưa ký số.

Nhánh asf-m26, commit 31d85d0544e914c097636d37f95b392ba7e1a5e3 và tag cục bộ asf-m26-v0.21.0.

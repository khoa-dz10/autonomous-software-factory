# M38 — Thông báo động và lỗi Việt/Anh

Studio 0.33.0-alpha. Dịch trạng thái AI, ngân sách, xác nhận, workflow, kiểm thử, nghiệm thu và lỗi thường gặp. Chuyển ngôn ngữ tại chỗ, giữ dữ liệu người dùng, prompt, JSON, kết quả mô hình và lỗi kỹ thuật chưa có bản dịch. Dùng IPC hiện có.

Kiểm tra npm test và Edge với IPC giả lập, chuyển khi đang chờ, lỗi, đầu ra thô, lưu lựa chọn và hồi quy M32–M37. Trước nghiệm thu cần kiểm tra Rust, CI và bộ cài Windows với workspace QA riêng.

## Ca hồi quy từ QA cục bộ

- Sau khi mô hình trả về văn bản thô trùng với một khóa dịch, đổi ngôn ngữ rồi phát sinh lỗi. Kết quả mô hình giữ nguyên và lỗi đã biết chuyển đúng cả hai chiều.
- Sau khi mở dự án có bản phát hành, chuyển Việt/Anh tại chỗ. Tên lần chạy, phiên bản đang dùng và kết quả SHA-256 đổi ngay. Mã băm, đường dẫn và nút phải còn đủ.
- Dùng đầy đủ các tệp đầu ra của sáu workspace QA khi kiểm tra phiên bản. Cơ sở dữ liệu riêng lẻ chỉ có thông tin tra cứu.
- Đối chiếu bản cài chuẩn và QA trên cùng lần biên dịch. Khi đóng gói lại, tạo lại kịch bản NSIS chuẩn trước bước đối chiếu.

# M22 — Nghiệm thu Studio 0.17.0-alpha

## Phát hành đầu tiên

Bản Windows QA cho lưu ca CSV ngay trên run đã build đạt. Trên dự án thử, plan 4 chọn cột amount và hai chữ số thập phân. Run 8 đạt ngay lần build đầu. Ca 10 có tổng sai bị chặn tại bước publish và không tạo phiên bản active. Lịch sử vẫn hiện kết quả sau khi mở lại Studio. Sau khi lưu trữ ca sai và lưu ca đúng 11, run được phát hành đúng một lần và gate đạt 1/1. Hồi quy Rust xác nhận khi đã có một phiên bản active, ca sai giữ nguyên phiên bản đó và lịch sử phục hồi khi lần phát hành bị gián đoạn.

Gói bàn giao đã được xác minh trong Studio và bằng phép đối chiếu SHA-256 độc lập. verification.json ghi gate đạt 1/1 của lần publish thành công và SHA-256 khớp với archive được kiểm thử. Chạy gói CSV độc lập cho kết quả khớp cả năm chỉ tiêu của M21, gồm tám dòng với tổng 666490.00.

## Tương thích và kiểm thử

- Bản sao cơ sở dữ liệu M20 giữ nguyên ca, kết quả và lịch sử phát hành sau khi nâng cấp. Kiểm tra khóa ngoại đạt.
- Preview của run 3 từ M10 vẫn chạy được và gói bàn giao cũ vẫn xác minh được.
- Build frontend đạt. Bộ Rust mặc định đạt 65/65. Bảy ca bổ sung đánh dấu ignored nằm ngoài lượt hồi quy này. Pilot CSV đã dùng mô hình cục bộ.
- Lượt kiểm tra giao diện đầu tiên đọc được kết quả Preview 9.0 nhưng mẫu kiểm tra bỏ sót nhãn hiển thị. Lượt chạy lại toàn bộ trên một dự án thử mới đạt sau khi sửa mẫu kiểm tra.
- Bản QA dùng cùng tệp thực thi với bộ cài chuẩn. Bản QA được gỡ sau kiểm tra và bản 0.13.0 hiện tại khớp ảnh chụp trạng thái trước nghiệm thu. Bộ cài alpha dùng build debug và chưa ký số.

## So với M21

Bước lưu ca và phát hành đúng chỉ còn một lần publish. Trong hai lượt pilot tự động, thời gian từ phần phát hành và gắn ca giảm từ 27,80 giây ở M21 xuống 14,99 giây ở M22, bỏ được một thao tác kích hoạt lại. M22 đo thời gian lưu ca đúng và publish thành công. Lần cố ý gửi ca sai, mở lại Studio và kiểm tra gói cũ nằm ngoài phép so sánh này.

Nhánh asf-m22, commit c8fbf02c9bdbd49c7c64710294a07882f2cd41bc, tag cục bộ asf-m22-v0.17.0.

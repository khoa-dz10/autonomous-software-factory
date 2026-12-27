# M21 — Nghiệm thu pilot đối soát CSV

Đạt trên Studio 0.16.0 với mô hình cục bộ và một workspace thử riêng. Tôi chọn dữ liệu tổng hợp gồm tám khoản chi và hoàn tiền, có cột amount_usd bên cạnh amount để kiểm tra ứng dụng dùng đúng cột. Phạm vi thử là một quy trình CSV dành cho người thao tác, dùng một tệp mẫu.

Plan 3 chọn cột amount và hai chữ số thập phân. Run 7 đạt ngay lần tạo mã đầu tiên. Studio xuất gói bàn giao và xác minh SHA-256 trong giao diện. Kiểm tra độc lập đối chiếu mã SHA-256 của gói, dữ liệu ca chấp nhận và kết quả chạy zipapp.

| Chỉ tiêu | Kết quả khớp với phép tính Decimal độc lập |
| --- | ---: |
| Số dòng | 8 |
| Tổng chi phí | 666490.00 |
| Nhỏ nhất | -35000.00 |
| Lớn nhất | 215500.00 |
| Trung bình | 83311.25 |

Phiên chạy tự động mất 114,64 giây và ghi 20 thao tác tương đương trên giao diện hoặc dòng lệnh, gồm cả nhập trường và lần chạy kiểm chứng độc lập. Lập kế hoạch mất 30,57 giây. Duyệt và build mất 44,38 giây. Đây là số đo của một lần chạy tự động, bao gồm thời gian chờ kiểm tra trạng thái.

Phải publish run 7 trước khi lưu ca 8 từ màn hình Preview. Lần publish đầu chạy kiểm định mặc định và ghi “Acceptance gate: no enabled cases”. Lần kích hoạt sau đạt 1/1. Gói bàn giao gắn bằng chứng của lần publish đầu, nên verification.json ghi gate “not_configured”. Kết quả 1/1 nằm trong lịch sử kích hoạt. M22 ưu tiên cho phép lưu ca sau khi build đạt và áp dụng ngay lần publish đầu tiên.

Bằng chứng nằm tại F:/AppDevelopment/Testing/ASF-M21. Dùng pilot-result.json, first-publish.txt, activate-with-gate.txt, approved-run.json, actual.txt và verification.log để kiểm tra lại.

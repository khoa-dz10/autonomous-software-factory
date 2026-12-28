# M42 — Số lượt AI dự kiến theo ngân sách đã lưu

Studio 0.37.0-alpha Windows x64. Sau khi chọn Ước tính chi phí cloud, người dùng xem số lượt tương đương có thể chi trả ở thời điểm đọc, gồm lượt đang xem, số lượt thêm sau lượt này và giới hạn chạm trước (token, USD hoặc cả hai). Giải thích giả định cùng lời nhắc, mô hình, giá và giới hạn đầu ra. Việt/Anh.

Dùng lại cloud_estimate và giao dịch chỉ đọc M41. Chia nguyên số dư sau một lượt cho mức dự kiến mỗi lượt, chọn giá trị nhỏ hơn. Đơn vị tiền là micro-USD với quy tắc làm tròn của quote. Khi không đủ cho một lượt, giữ lỗi ngân sách và cho sửa rồi thử lại. Không đổi quyền, định tuyến, claim, settlement hoặc schema. Không tự lặp tác vụ, không đặt chỗ hoặc gửi mạng khi ước tính. Bỏ kết quả cũ khi đổi đầu vào, hủy kết quả IPC về muộn.

Bổ sung trình dự tính 1–100000 lượt. Thay số lượt chỉ tính lại trên giao diện, hiện tổng chi, số dư hoặc phần thiếu cho từng giới hạn. Chạy tác vụ vẫn xử lý một lượt. Kiểm thử biên 0, 1, số lẻ, vượt trần và thay đổi dự toán khi có kết quả mới.

## Tiêu chí phát hành

- Rust: trần token, USD, đồng giới hạn, vừa đủ một lượt, thiếu ngân sách, giá phân số, Unicode, đã đặt chỗ và thay đổi chính sách; so khớp quote và SHA-256 SQLite trước/sau.
- npm test, Edge M32–M42: Việt/Anh, local, ba kiểu giới hạn, stale, lỗi, sửa lại và quyền. Kiểm tra bảo mật phụ thuộc, retry lease, Rust mặc định trên nguồn đã khóa, CI Windows và security cùng artifact.
- NSIS chuẩn và QA định danh riêng, cùng payload, hai ngôn ngữ, cài/gỡ, 12 lượt mở trên sáu fixture M41 và so SQLite. Kiểm tra ứng dụng Windows với model cục bộ Việt/Anh, đối chiếu sức chứa và báo giá trên workspace riêng khi tắt cloud. Không sử dụng API tính phí.
- Đối chiếu mã nguồn, tag, SHA-256 bộ cài, bản tải lại công khai, manifest và bàn giao.

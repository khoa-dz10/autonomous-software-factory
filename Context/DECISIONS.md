# Các quyết định kỹ thuật đã quan sát
- Local-first qua Qwen/llama.cpp, cloud cần xác nhận và ngân sách; không yêu cầu API trả phí để chạy hồi quy.
- Giới hạn profile/hợp đồng có cấu trúc và validator riêng; AppContainer và Job Object cho mã sinh.
- Workspace dữ liệu tách khỏi installer; kiểm thử cài đặt dùng QA product riêng.
- Chỉ thay đổi active release khi qualification và acceptance gate đạt; lưu lịch sử bất biến, case sửa thành bản mới.
- Gói bàn giao xác minh SHA-256 dựa trên mã tham chiếu từ nguồn tin cậy.
- M29 dùng liên kết revision có ghi nhận, không suy đoán lịch sử cũ; giữ bên After cố định.
- Tiếp quản dự án dựa trên file, Git và bằng chứng thay vì phụ thuộc bộ nhớ tài khoản. Trạng thái tự sinh và ghi chú phiên phát triển là hai nguồn bổ sung.

- M29: SQLite bundled được nâng để xử lý RUSTSEC-2026-0459; giữ các phép chuyển u64 có kiểm tra lỗi của ledger qua feature fallible_uint. CI và test runtime là bằng chứng, không đổi schema để nâng thư viện.

M30: giữ cố định ca đang xem và chỉ liệt kê các liên kết tiền nhiệm giảm dần. Dùng chung vị trí cho danh sách, Earlier và Later để cặp hiển thị và lựa chọn luôn khớp sau khi xử lý. Chỉ hiện danh sách khi có ít nhất hai lựa chọn.

M31: Chọn một vùng liên tục cho mỗi luồng khác nhau để người kiểm tra đọc được cả phần giữa hai điểm sửa. Ưu tiên tiền tố ở chuỗi lặp. Dùng cùng đơn vị Unicode scalar như Rust, một emoji đơn đếm một và dấu tổ hợp đếm riêng. Giữ nguyên từng LF và CR đã lưu. Xem gọn dùng chuỗi JSON có ngoặc kép và mã \u0020 cho từng dấu cách. Phía rỗng ghi rõ không có chữ trong vùng. DOM hiển thị qua textContent, không nội suy HTML. Không ghi tùy chọn hiển thị vào workspace.

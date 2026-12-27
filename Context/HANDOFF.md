# Bàn giao M31

Studio 0.26.0 đạt tiêu chí M31 trên Windows x64 cục bộ. Nhánh asf-m31 tách từ 3935798, thay đổi M31 chưa commit. Tag asf-m30-v0.25.0 là bản công bố gần nhất.

Trong Acceptance cases, mở Compare expectations của ca sửa đổi. Chọn ca tiền nhiệm bằng danh sách M30. Standard output và Error output có nút Show changed range riêng nếu khác nhau. Nhấn Show full output để xem đủ. Mỗi luồng dùng một vùng bao từ điểm khác đầu đến điểm khác cuối, kể cả phần trùng ở giữa. Đổi ca thành công đưa về toàn văn. Lỗi truy vấn giữ cặp cũ để thử lại.

npm test và desktop build đạt. Rust 72 đạt, 0 lỗi, 7 bỏ qua. Edge mô phỏng IPC qua 16 cặp và các ca lỗi. Tauri thực qua 4 workspace, mỗi workspace 2 lần mở. Hash SQLite, integrity, khóa ngoại đạt. Bằng chứng ở Testing/ASF-M31/evidence.json và verification.log. Đọc Context/Milestones/ASF-M31-PLAN.md và Context/Milestones/ASF-M31-ACCEPTANCE.md.

Phiên tiếp chạy onboard, xem diff trên asf-m31 trước khi thay đổi. Giữ riêng 5 thư mục M1 và nhật ký cũ. Nếu được yêu cầu phát hành, kiểm tra mã nguồn đã commit trên CI và QA bộ cài có định danh riêng. M32 chưa có phạm vi.

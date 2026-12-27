# Bàn giao sau M30

Studio 0.25.0 đã đạt tiêu chí phát triển cục bộ trên Windows. Từ Acceptance cases mở Compare expectations của ca có nhiều tiền nhiệm. Dùng Compare case … with để chọn trực tiếp ca cũ. Earlier và Later tiếp tục từ lựa chọn đó. Khi tải lỗi, giao diện khôi phục lựa chọn trước.

Đọc Context/Milestones/ASF-M30-PLAN.md và Context/Milestones/ASF-M30-ACCEPTANCE.md. Frontend và build desktop đạt, Rust 72/0/7. Bốn workspace qua hai lần mở, kết quả khớp SQLite và SHA-256 giữ nguyên. Edge mô phỏng riêng lỗi IPC. Log tại Testing/ASF-M30.

Nhánh asf-m30 dựa trên 27a2e21. Thay đổi M30 đang ở working tree. Giữ riêng năm thư mục thử nghiệm M1 và nhật ký các phiên khi rà soát diff. M29 vẫn là bản công bố gần nhất. Nếu chuẩn bị phát hành M30, kiểm tra lại đúng commit trên CI và kiểm thử bộ cài riêng theo skill release. M31 chưa có phạm vi.

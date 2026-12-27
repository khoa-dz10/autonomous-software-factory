# M29 — Đối chiếu ca hiện tại với các bản sửa trước

Sau M28 người dùng thấy thay đổi giữa hai ca liền nhau. M29 giữ ca đang xem làm mốc bên phải, cho chọn lùi và tiến qua các ca gốc đã liên kết. Studio đối chiếu trực tiếp mã thoát, đầu ra chuẩn và đầu ra lỗi theo cặp đang chọn. Kỳ vọng cũ đã chuẩn hóa được so sánh nguyên trạng. Ca lưu trữ và ca sửa tay cũng tham gia khi có liên kết.

Nghiệm thu bằng chuỗi 15 → 16 → 17 → 18 → 19 và dữ liệu gốc M28. Kiểm tra từng cấp, bước quay lại, ký tự Unicode, ca trùng kỳ vọng sau nhiều lần sửa, dữ liệu cũ, điều hướng giữa dự án, nguồn phát hành M27, khởi động lại và đọc dữ liệu trong workspace tách biệt. Xác minh bộ cài riêng và chạy bộ hồi quy mặc định.

## Bổ sung bảo mật
Vá RUSTSEC-2026-0459 (CVE-2026-119375): nâng rusqlite lên 0.41.x, libsqlite3-sys tối thiểu 0.39.0, giữ SQLite bundled. Kiểm tra phiên bản thư viện runtime, phục hồi tương thích ledger u64, dữ liệu workspace cũ, hồi quy mặc định, Cargo Audit/Cargo Deny/NPM audit và CI trên Windows. Không cấp quyền cloud trả phí cho nghiệm thu này.

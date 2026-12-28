# M41 — Ước tính ngân sách cloud trước khi tạo báo giá

Studio 0.36.0-alpha Windows x64. Bổ sung nút ước tính chi phí cloud từ prompt tổng hợp M40. Nếu route local, hiển thị không cần chi phí cloud. Với route cloud, đọc chính sách đã lưu đúng provider/model và sổ ngân sách trong cùng read transaction; tái sử dụng phép tính/giới hạn báo giá. Hiển thị token đầu vào/đầu ra/tổng, USD dự kiến, ngân sách dự kiến còn lại. Không tạo quote, reservation, gọi mô hình hoặc mạng. Dữ liệu dự kiến phụ thuộc chính sách và số dư lúc đọc; báo giá thực tế vẫn kiểm tra lại.

Xóa ước tính khi prompt, workflow, context, locale, reply language, complexity, provider/model hoặc chính sách thay đổi; kết quả IPC stale bị loại. Nút Run và quyền cloud giữ như M40. Backend IPC cloud_estimate chỉ đọc, không đổi schema, không ghi prompt/quote. Hỗ trợ VI/EN, lỗi chưa có policy, sai model, vượt giới hạn và retry.

Nghiệm thu: Rust test ước tính khớp quote, không ghi SQLite, thiếu policy, sai model và vượt budget; npm, Edge M32–M41 với fake IPC, audit, lease, Rust default, CI 2 job; NSIS QA riêng cùng payload, sáu workspace 12 lượt mở, selector VI/EN, model local VI/EN, native estimate/quote on isolated policy, đối chiếu SQLite. Công bố khi đủ bằng chứng và kiểm tra lại SHA-256 tải công khai.

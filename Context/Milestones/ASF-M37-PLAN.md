# M37 — Giao diện đa ngôn ngữ

Studio 0.32.0-alpha. Tiếng Việt mặc định, English tùy chọn từ đầu giao diện. Lưu lựa chọn theo WebView, áp dụng ngay trong phiên. Danh mục locale tập trung, fallback tiếng Anh với khóa chưa dịch.

- Dịch nhãn giao diện các khu vực dự án, runtime/AI, workflow, Engine, handoff, nghiệm thu và các trạng thái/chi tiết phổ biến.
- Giữ nguyên ID, giá trị bộ lọc, dữ liệu nhập, tên dự án và nội dung đầu ra khi chuyển. Không gọi lại IPC, không đổi SQLite.
- Kiểm thử npm locale và Edge hai ngôn ngữ, persistence, fallback, dữ liệu thô; hồi quy các thao tác M32–M36 bằng English.
- QA bộ cài NSIS x64 riêng, 12 lượt mở trên sáu workspace, kiểm tra tiếng Việt mặc định và English sau restart. CI và kiểm tra SHA-256 trước công bố.
- M38 dịch tiếp thông báo động và lỗi; M39 tài liệu, bộ cài và tương tác AI.

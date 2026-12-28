# Danh mục chức năng
| Nhóm | Chức năng đã nghiệm thu theo tài liệu đến M43 |
|---|---|
| Quản lý | Tạo dự án, workflow, lịch sử, bản nháp, workspace độc lập |
| AI | Local inference, cancellation, routing, cloud preview/consent, ngân sách bền vững; live cloud chưa nghiệm thu |
| Planner | Mục tiêu tự nhiên, JSON grammar, hợp đồng profile, duyệt kế hoạch |
| Engine | Calculator, Temperature, Text, CSV Report; module analysis/presentation, chọn cột và 0–4 chữ số thập phân; sửa có giới hạn |
| Bảo mật | AST gate, AppContainer, Job Object, giới hạn đầu ra/thời gian, phục hồi, kiểm soát đường dẫn |
| Knowledge | Bài học sửa lỗi, theo profile/module/precision |
| QA | Build/qualification, preview, reusable cases, suites, release gate, giá trị thực tế/kỳ vọng, Unicode mismatch, revision history |
| Release | Publish/activate/rollback, manifest, SHA-256, bàn giao, nhận/lưu trữ/khôi phục, so sánh và báo cáo |
| M29 | So sánh ca hiện tại với nhiều tổ tiên, điều hướng Earlier/Later, nguồn phát hành và ca trùng kỳ vọng; nghiệm thu cục bộ và CI đạt |
| M30 | Chọn trực tiếp ca tiền nhiệm trong Acceptance cases, đồng bộ Earlier/Later và khôi phục lựa chọn khi truy vấn lỗi |
| M31 | Tô vùng thay đổi kỳ vọng stdout/stderr, đếm Unicode từng phía, xem gọn ký tự ẩn và trở về toàn văn. CI, Windows và QA bộ cài đạt. |
| M32 | Định vị vùng thay đổi, xem ngữ cảnh giới hạn, retry ghi lease Windows khi tạm bị khóa. QA cục bộ, CI và bộ cài Windows đạt. |
| M33 | Tìm Acceptance cases theo tên/ID, lọc status/profile, count/clear và giữ trạng thái đối chiếu. QA, CI và bộ cài Windows đạt. |
| M34 | Kết quả suite gần nhất theo từng ca (toàn bộ lịch sử), nguồn suite/run/preview, lý do và bộ lọc bảy trạng thái. QA, CI và bộ cài Windows đạt. |
| M35 | Mở chi tiết suite result đúng case/suite, expected/actual và first difference, IPC chỉ đọc có source scope. QA, CI và bộ cài Windows đạt. |
| M36 | Duyệt lịch sử kết quả suite của từng ca, chọn trực tiếp/Earlier/Later, refresh và giữ pair. QA, CI và bộ cài Windows đạt. |
| M37 | Tiếng Việt mặc định, English tùy chọn, chuyển tức thời và ghi nhớ lựa chọn. QA, CI và bộ cài đạt. |
| M38 | Thông báo động và lỗi Việt/Anh. QA, CI và bộ cài đạt, đã công bố 0.33.0-alpha. |
| M39 | Bộ cài Việt/Anh, tài liệu song ngữ, gợi ý và yêu cầu ngôn ngữ trả lời AI. QA, local model, CI và bộ cài đạt, công bố 0.34.0-alpha. |
| M40 | Xem trước prompt tổng hợp, số byte UTF-8 và tuyến AI, snapshot lượt chạy, kiểm tra quyền cloud. QA, CI, model local và bộ cài đạt, công bố 0.35.0-alpha. |
| M41 | Ước tính chi phí cloud và ngân sách còn lại trước báo giá, đọc SQLite, đối chiếu trên Windows đạt. Công bố 0.36.0-alpha. |
| M42 | Dự tính số lượt AI, giới hạn token/USD và chi phí 1–100000 lượt. QA, CI và phát hành 0.37.0-alpha đạt. |
| M43 | Xem chi tiết hạch toán từng khoản, làm mới lịch sử và giữ lựa chọn, Việt/Anh. QA và CI đạt, phát hành 0.38.0-alpha. |
Phạm vi chưa chứng minh: sinh ứng dụng tùy ý, web/desktop phức tạp, cloud live và production. Cập nhật theo mã nguồn và bằng chứng khi chức năng thay đổi.

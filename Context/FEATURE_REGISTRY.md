# Danh mục chức năng

## Prompt Studio 0.42.4

Beginner bilingual compose / copy / review guidance, direct feedback-driven repair, explicitly sourced status tables and preservation of source-linked limits. [0.42.4](Milestones/PROMPT-STUDIO-0424-ACCEPTANCE.md).

## Prompt Studio 0.42.3

Count evidence disambiguation, singular key matching and compact bilingual JSON extraction with explicit access controls. [0.42.3](Milestones/PROMPT-STUDIO-0423-ACCEPTANCE.md).

## Prompt Studio 0.42.2

Bilingual two-field JSON guidance, disjoint named source ordering, exact status preservation and offline study scoring. [0.42.2](Milestones/PROMPT-STUDIO-0422-ACCEPTANCE.md).

## Prompt Studio 0.42.1

Bilingual evidence checks for explicit testing claims, verdict veto and recovery. Compact task template for explicit JSON-only contracts. Project storage stays at version 1.

Compact project history with opt-in pins only, evidence-first reference text and bilingual read-only audit prompts. Local paired evaluation covers matching ordinary facts, baseline replay and user effort recorded separately.

## Prompt Studio 0.42.0 candidate

User-controlled pinned completed evidence for long-session prompt context, paired evaluation of project recovery and token usage, and masked independent review material.


## Prompt Studio 0.41.0

Update 2: named project, editable sequential plan, evidence-required Done, session autosave and restore, checkpoint restore, project JSON, contextual prompt injection and bilingual field guidance.


## Prompt Studio 0.40.0

Tích hợp sáu mốc CONTINUATION, PROMPT-QUALITY, PROMPT-RELIABILITY, RESULT-RECOVERY, FACT-RECOVERY và SHORT-OUTPUT: soạn prompt, tiếp tục theo phán quyết, kiểm định JSON/CSV/lịch và bài đăng ngắn, khôi phục từ dữ kiện đã cung cấp, giữ nguyên kết quả gốc và quyền nghiệm thu thủ công.


## ASF Focus 0.39.0
Studio opens on Soạn prompt with a two-column editor/preview and a one-column narrow layout. Type an idea or choose a sample and press Tạo prompt / Ctrl+Enter. The optional brief panel exposes target access, audience, scope, constraints and criteria. Đánh giá accepts external responses and creates a continuation after review. Hồ sơ saves one local record and exchanges JSON, including pending clarification text. Công cụ contains the existing auxiliary panels.
The prompt drafting and questions use local rules for supported patterns; user review and external AI are still needed for content quality. Development follows the existing scope restrictions below.

## Quyết định khóa phát triển theo mục tiêu

Áp dụng cho việc phát triển ASF. Giữ mã, dữ liệu và chức năng cũ. Người dùng vẫn có thể soạn prompt cho AI bên ngoài về mọi lĩnh vực, kể cả lập trình. Các kế hoạch và hồ sơ nghiệm thu lịch sử chỉ dùng để tra cứu. Chỉ mở lại hướng đã khóa khi chủ dự án quyết định rõ phạm vi. Mọi hướng ngoài danh mục cho phép tại SESSION_PROTOCOL.md đều bị chặn theo quy trình.

| Nhóm | Hướng xử lý | Căn cứ và việc cần xác minh |
|---|---|---|
| Planner, workflow, prompt preview | Ưu tiên rà soát và tái sử dụng | Có mục tiêu tự nhiên, kế hoạch và preview theo tài liệu M40. Cần kiểm tra khả năng tạo prompt đa lĩnh vực, xuất thủ công và tiếp nhận kết quả. |
| Context, knowledge, handoff | Giữ và điều chỉnh | Có lịch sử và gói bàn giao; xác minh khả năng khôi phục ngữ cảnh cho AI bên ngoài. |
| AI cục bộ/cloud và chi phí | Giới hạn | Chỉ hỗ trợ trực tiếp luồng cốt lõi, quyền, ngân sách và đo chi phí cho mỗi kết quả đạt. Khóa mở rộng hạ tầng mô hình độc lập. |
| M1–M9, M21, Engine, IDE, sandbox | Khóa mở rộng | Dừng thêm profile Calculator, Temperature, Text, CSV, sinh/sửa mã, môi trường chạy và kiến thức riêng cho Engine. |
| M10–M12 và M22–M36, QA phần mềm do ASF tạo | Khóa mở rộng | Dừng mở rộng bộ ca kiểm thử, so sánh phiên bản, phân tích lỗi sản phẩm sinh ra. Vẫn kiểm thử chính ASF và đánh giá kết quả AI theo brief. |
| Build, publish, rollback, M13–M20 | Khóa dây chuyền phát hành sản phẩm sinh ra | Giữ phần ngữ cảnh, bằng chứng và bàn giao dự án dùng được cho AI ngoài. |
| M41–M44, sổ chi phí cloud | Khóa mở rộng | Dừng chi tiết giao dịch, báo cáo hạch toán và phân trang M44. Giữ phần đã viết tại máy. |
| IDE đa năng và hạ tầng nhiều tác nhân | Khóa | AI đích thực hiện nhiệm vụ, ASF cung cấp hướng dẫn và đánh giá. |

## Lịch sử M1–M43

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

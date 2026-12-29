# Điểm tiếp quản ASF

GitHub main yêu cầu pull request và đúng một hồ sơ mới Context/Tasks/<id>.json cho mỗi PR. Tên file phải khớp id. Đọc Context/SESSION_PROTOCOL.md và kiểm tra phạm vi thực tế trước khi viết mã. Không sửa cổng để hợp thức hóa nhiệm vụ bị chặn.

Khóa phát triển theo Context/FEATURE_REGISTRY.md và Context/SESSION_PROTOCOL.md. Mọi nhiệm vụ phải khai báo workstreams, ENABLER phải có supports. Dừng khi phạm vi thực tế chứa hướng bị khóa dù hồ sơ qua cổng. M44 hạch toán đã đóng băng. Chỉ chủ dự án được mở lại.

## Product Constitution — bắt buộc
Quy trình phiên `AFS START`, `AFS CONTINUE`, `AFS AUDIT`, `AFS CLOSE` tại `Context/SESSION_PROTOCOL.md`. Trước khi sửa, dùng `python scripts/context_sync.py start --task <file-json>` với hồ sơ nhiệm vụ đúng yêu cầu. Gate kiểm tra cấu trúc, AI vẫn phải đánh giá ý nghĩa và quyền hạn. Không dùng `onboard` toàn bộ nếu chỉ cần ngữ cảnh cho một nhiệm vụ.
ASF tạo prompt, kế hoạch và ngữ cảnh để AI bên ngoài thực hiện dự án đúng hướng, đa lĩnh vực, ít token và không bắt buộc API trả phí. Không mở rộng hệ thống tự sinh code/build/QA ngoài mục tiêu này. Hiến pháp chính thức: Context/PRODUCT_CONSTITUTION.md; ưu tiên hơn định hướng sản phẩm cũ. Trước nhiệm vụ chạy `python scripts/verify_constitution.py`; nếu lỗi, dừng. Phân loại CORE/ENABLER/OPTIONAL/OUT_OF_SCOPE, ghi lợi ích, phạm vi và tiêu chí nghiệm thu; dừng nếu lệch hướng. Chỉ chủ dự án phê duyệt thay đổi hiến pháp hoặc cơ chế khóa. Tải ngữ cảnh theo nhu cầu, dùng delta/cache/template, không gọi API trả phí khi chưa duyệt. Bảo toàn công việc M44 và lịch sử; không tự ý xóa, commit hoặc push.

Khi mở phiên mới (kể cả `AFS START`, `AFS CONTINUE`, `Tiếp tục ASF`), từ repo chạy `python scripts/context_sync.py bootstrap` trước khi làm việc. Dừng nếu khóa/gate lỗi. Đây là báo cáo ngắn chỉ đọc, không cấp quyền thực thi; đối chiếu nhiệm vụ hiện tại với yêu cầu người dùng. Chỉ dùng `onboard` khi cần kiểm toán toàn diện. Đọc PROJECT_CONTEXT, ROADMAP, HANDOFF, kiến trúc, bằng chứng và mã nguồn theo nhu cầu, không tải hàng loạt.
Dùng Context/Milestones/ trên một máy mới. Nếu Documentation/ tồn tại trong workspace, đọc hồ sơ gốc và đối chiếu QA/Release. Không suy ra nghiệm thu từ plan/version, không coi bản sao tài liệu là kết quả kiểm thử trực tiếp.
Trước khi sửa: xem Git, xác định thay đổi đã tồn tại, đọc mã liên quan và xác định phạm vi. Không reset, discard hoặc commit công việc ngoài phạm vi được yêu cầu.
Cuối mỗi phiên, chạy python scripts/context_sync.py finish --summary "<việc đã làm>" --next "<việc tiếp theo>" --verification "<kết quả kiểm tra thực tế hoặc chưa chạy>" rồi python scripts/context_sync.py verify. Cập nhật các tài liệu kiến trúc, chức năng, quyết định và mốc khi có thay đổi. Chỉ commit/push những nội dung được phép; xem xét các bản sao tài liệu trước khi công bố.
File CURRENT_STATE.md/json được tạo và bỏ qua trong Git để mỗi checkout có dữ liệu hiện tại. Trên Windows, khi đã được phép thiết lập tác vụ tự động, chạy scripts/install_context_refresh.ps1 để cập nhật định kỳ. Công cụ không cần cùng tài khoản AI; cần truy cập repo và bằng chứng runtime thích hợp.

## Skill chuyên biệt ASF
Các skill có sẵn dưới .agents/skills/ trong repository; đọc SKILL.md phù hợp trước khi thực hiện:
- asf-architecture: hợp đồng module, IPC, SQLite, workspace.
- asf-security-audit: sandbox, dependency, cloud, handoff integrity.
- asf-desktop-qa: Tauri, Windows UI, hồi quy và bộ cài.
- asf-release-management: nghiệm thu, artifact, installer, publish/rollback.
- asf-ai-evaluation: local/cloud evaluation, sửa mã và chi phí.
- asf-context-handoff: tiếp quản, cập nhật và đồng bộ ngữ cảnh.

Read Context/TOOLING.md for reproducible CLI tools and the GitHub Actions workflow. On a clean checkout, use the tools and evidence requirements appropriate to the task.

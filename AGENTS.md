# Điểm tiếp quản ASF
Đọc Context/PROJECT_CONTEXT.md, ARCHITECTURE.md, FEATURE_REGISTRY.md, ROADMAP.md, DECISIONS.md, HANDOFF.md, PUBLISHED_STATE.md và README.md. Từ repo chạy python scripts/context_sync.py onboard để tạo và xem trạng thái checkout hiện tại, kế hoạch hiện tại, checkpoint, nghiệm thu, phiên bàn giao gần nhất và source inventory.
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

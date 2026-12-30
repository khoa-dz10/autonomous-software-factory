# Tiếp quản theo mục tiêu ASF

## Prompt Studio 0.42.4

Beginner workflow, document-cited evidence tables and feedback-driven recovery. The exact prior 29 UI prompts were preserved. The assisted handoff is still below full acceptance on Qwen3 1.7B; human effort and masked independent review remain open. Check the exact new Windows installer and CI before publication. [0.42.4](Milestones/PROMPT-STUDIO-0424-ACCEPTANCE.md).

## Prompt Studio 0.42.3

Windows candidate. Both count regressions passed. Paired participant and masked independent review data for this version remain outstanding. Verify CI on the exact PR and the Windows package before official release. [0.42.3](Milestones/PROMPT-STUDIO-0423-ACCEPTANCE.md).

## Prompt Studio 0.42.2 · Update 3

Local candidate. Review the 26 paired handoffs and two count errors. Collect paired participant effort and independent masked judgments on this version before official publication. [0.42.2](Milestones/PROMPT-STUDIO-0422-ACCEPTANCE.md).

## Prompt Studio 0.42.1 · Update 3

Prompt Studio 0.42.1 runs the evidence guard on paste, verdict, context changes, restore and continuation. Read [the field results](Milestones/PROMPT-STUDIO-0421-ACCEPTANCE.md). Studio 13/18 vs ordinary 10/18; 331.1 vs 404.7 estimated tokens per acceptance. All three negative testing statuses were preserved. Obtain paired human effort and masked review responses before the official GitHub release.


## Prompt Studio 0.41.0

PROMPT-STUDIO-041: use Plan & context to create a project, edit steps, auto-resume, save checkpoints and export JSON. Verify final CI/release before making publication claims.


## PROMPT-STUDIO-040

Phiên bản 0.40.0 là bản tích hợp sáu mốc prompt. Đã kiểm tra frontend, Edge, benchmark replay, Windows native và cài đặt bảo toàn dữ liệu. Xem Milestones/PROMPT-STUDIO-040-LOCAL-QA.md và PR #3 / release để biết trạng thái nghiệm thu cuối. Bước tiếp theo là đo công sức thực tế, độ tự nhiên và khôi phục ngữ cảnh dài hạn.


## ASF-FOCUS-002
Studio 0.39.0 integrates the prompt-first layout and guided workbench. Start from main and use Context/Tasks/ASF-FOCUS-002.json for this change. Read FEATURE_REGISTRY.md and PRODUCT_CONSTITUTION.md; continue evaluation and benchmark work under a new task record. Historical M44 accounting work remains frozen.

Chạy python scripts/context_sync.py bootstrap và đọc AGENTS.md. Hướng phát triển đã khóa theo FEATURE_REGISTRY.md, kể cả phần hạch toán M44. Mỗi PR cần hồ sơ mới theo SESSION_PROTOCOL.md. Tài liệu và mốc lịch sử chỉ dùng để đối chiếu.

## M43 — Checkpoint

Studio 0.38.0-alpha Windows x64. [GitHub Release asf-m43-v0.38.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m43-v0.38.0). Nguồn và tag `b834ce1a2fbb2b642e880af113f68a5ff908fbcd`. [CI 52292282197](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52292282197) đạt 2/2 job. Bộ cài NSIS chưa ký số. SHA-256 `c36968a5ca60cc14d0557d90d4bf6656fc527a63a9a8fe2c4ff0c1b9c3b18cd4`. Đã tải lại bộ cài và SHA256SUMS.txt công khai, mã băm khớp.

Trong **Lịch sử hạch toán cloud**, chọn một khoản gần đây để xem thời điểm, trạng thái, token/USD đã tạm giữ, đã hạch toán và số liệu nhà cung cấp nếu đã ghi nhận. Làm mới giữ định danh còn tồn tại; chọn và chuyển ngôn ngữ chỉ xử lý UI.

M43 đã hoàn thành. Xem ASF-M43-ACCEPTANCE.md và ASF-M43-LOCAL-QA.md. API cloud trả phí và nâng cấp tại chỗ chưa nghiệm thu.

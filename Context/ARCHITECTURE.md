# Kiến trúc ASF

## Prompt Studio 0.42.3

The prompt workflow can reuse concise evidence-only JSON contracts. The session renderer retains all original sources and repeats short count phrases only for ambiguous integer pairs. [0.42.3](Milestones/PROMPT-STUDIO-0423-ACCEPTANCE.md).

## Prompt Studio 0.42.2

Prompt workflow parses the two JSON keys. Session rendering can show one pinned source before confirmed decisions only when names select separate fields. No data is rewritten. The study scorer reads local JSON files and prints aggregate verdicts and paired effort. [0.42.2](Milestones/PROMPT-STUDIO-0422-ACCEPTANCE.md).

## Prompt Studio 0.42.1

The review panel gets independent project decisions and full completed-step records through a separate callback. Local status checks block contradictory acceptance and stale continuations. Structured JSON prompts retain user limits, target access, evidence and exact scope. No transport changes.

Project history uses optional pinnedOnly, default false. Structured requests suppress exact duplicate fields only. Project reference is rendered before the request with quoted facts. Assisted mode retains all contextual fields. Audit is supported in existing record v1.

## Prompt Studio 0.42.0 candidate

Plan steps accept optional `pinned` in vault v1. Completed pinned evidence is copied in full into user-reference project context; up to five pinned entries plus five recent unpinned completed steps. Unpinned legacy entries retain prior behavior. Removing completed status clears the pin.


## Prompt Studio 0.41.0

Project vault v1 is separate from prompt record v1. Named projects store the latest session, plan steps, decisions and up to 20 explicit or automatic checkpoints. Workbench retains its record contract. Session changes persist in local WebView storage; project JSON is portable. Project context is serialized as user data and does not grant permissions.


## Prompt Studio 0.40.0

Workbench dùng idea-intake, prompt-workflow, source-facts và result-validation để dựng prompt và đề xuất sửa từ dữ kiện nguồn. Giữ identifier Tauri, khóa hồ sơ v1, đường dẫn workspace và tên binary nội bộ để tương thích dữ liệu.


## Prompt-first Studio 0.39.0
Frontend mounts one prompt workbench, then studio-layout.ts moves the existing controls into Compose, Evaluate, Records and the Tools menu. All screens share the same record. The prompt-workflow module generates and validates prompts, checks supplied review evidence and serializes version-1 records. idea-intake uses local Vietnamese/English rules to draft editable requirements and ask clarifying questions. The optional pendingAnswer property preserves an unfinished clarification across explicit save/load. No model call is needed for this flow.
- Tauri 2 / TypeScript / HTML CSS: frontend/main.ts, web/index.html, scripts/prepare-frontend.cjs. web/index.html còn mang dấu vết MVP; frontend build tạo dist.
- Rust / SQLite: src-tauri/src/main.rs đăng ký IPC, quản lý dự án, workflow; workspace.rs chọn workspace theo CLI, môi trường hoặc dữ liệu ứng dụng.
- core.rs: llama.cpp/Qwen2.5-Coder 1.5B GGUF Q4_K_M, hủy inference, hướng dẫn Superpowers và phân tuyến local/cloud.
- cloud_budget.rs: chính sách, quote, reservation và settlement bền vững; cloud_transport.rs: HTTPS OpenAI/OpenRouter; mặc định cloud tắt.
- engine.rs: registry bốn profile, sinh mã, AST gate, kiểm thử, sửa giới hạn, lưu bài học, artifact; engine/planner.rs: đề xuất hợp đồng có cấu trúc và duyệt.
- scripts/asf_calculator.py, asf_profiles.py, asf_report.py: validator, runner, đóng gói Python zipapp; asf_sandbox.py: Windows AppContainer không capability, runtime staging, timeout, cleanup/recovery; process_job.rs: Job Object.
- engine/releases.rs: kiểm định, publish/activate, active head, preview và lịch sử; releases/acceptance.rs: case, suite, gate, revision; releases/handoff.rs: xuất, nhận, SHA-256, archive, so sánh và báo cáo.
- SQLite lưu projects, workflow events/drafts, self-test, engine runs/plans/lessons, releases/operations/heads/previews, acceptance cases/suites/results/revisions, cloud policy/quote/reservation. Dữ liệu runtime nằm ở workspace, độc lập bản cài.
- NSIS current-user; Python 3.12+, WebView2, llama.cpp và GGUF là các phụ thuộc vận hành. Dữ liệu model và QA không cần đưa vào Git.

M29 đã nâng bundled SQLite lên phiên bản vá RUSTSEC-2026-0459 bằng rusqlite 0.41.1 / libsqlite3-sys 0.39.1; bật fallible_uint để giữ hợp đồng ledger u64. Runtime được kiểm tra là >=3.54.0, không đổi schema do thay thư viện.

M30 dùng danh sách ca và revision của dự án đang mở trong frontend/main.ts. Khi chọn ca liền trước, giao diện dùng khác biệt đã tải. Với ca xa hơn, engine_compare_case_revisions xác thực chuỗi bằng truy vấn SQLite chỉ đọc. Vị trí hiển thị chỉ cập nhật sau khi có kết quả hợp lệ. API, schema và quy tắc phát hành giữ hợp đồng M29.

M31: Trong Acceptance cases, frontend/main.ts chỉ tạo vùng khi luồng có khác biệt do Rust trả về. Giao diện tách chuỗi đã lưu thành Unicode scalar, duyệt tiền tố chung rồi hậu tố trên phần còn lại. Mỗi luồng có trạng thái riêng gắn với cặp ca hiển thị. Chi phí tuyến tính theo số ký tự khi mở cặp, giới hạn hiện hành 16 KiB mỗi luồng. Đổi cách hiển thị dùng bộ nhớ cục bộ. Hợp đồng IPC, xác minh liên kết theo dự án, schema và gate kế thừa M30.

M32: thêm tọa độ bắt đầu và kết thúc loại trừ theo Unicode scalar ở mỗi phía. Giao diện dùng chung tiền tố/hậu tố M31 để giới hạn phần ngữ cảnh hiển thị, tối đa 80 ký tự mỗi phía. Trạng thái full/range/context theo từng luồng trong cặp. Không thay IPC hay schema.

M32 xử lý thay thế lease trong asf_sandbox.py khi Windows tạm từ chối do chia sẻ tệp. Ghi và fsync tệp tạm như trước, thử lại os.replace tối đa 10 lần cách 50 ms, lỗi kéo dài vẫn phát sinh. Không thay quyền AppContainer, kiểm tra đường dẫn, dấu hiệu PID hay điều kiện resume.

M33: UI chỉ lọc các row Acceptance cases đã render từ acceptance_history của dự án hiện tại. Danh sách nguồn và revision giữ đầy đủ; DOM hidden bảo toàn nội dung đối chiếu khi lọc. Bộ lọc reset khi input dự án đổi, giữ khi refresh hợp lệ. Không đổi IPC, schema, suite hay release gate.

M34: engine_acceptance_history bổ sung latest_suite_results (case_id, suite_id, run_id, status, reason, preview_id). SQL lấy một hàng mới nhất theo suite ID cho mỗi case, cùng project/profile, trong read transaction chung với cases, revisions và 10 suite gần nhất. Suite details cũng kiểm tra quan hệ case-project/profile. Frontend ánh xạ theo case ID và lọc DOM bằng status; không đổi SQLite schema hay release gate.

M35: engine_suite_case_details là IPC chỉ đọc với name/suiteId/caseId; SQL liên kết case, suite, release và preview theo project/profile/run/hash. Trả expected, actual raw, first difference và provenance. Suite details hiện cũng giới hạn preview payload cùng identity. Frontend dùng renderer output chung của release case details; mở lại truy vấn cặp cố định và kiểm tra response còn thuộc dự án đang xem. Không đổi schema hoặc gate.

M36: engine_suite_case_history(name,caseId) đọc metadata mọi suite hợp lệ cùng case/project/profile/release run/hash và preview identity, order suite ID DESC. Dùng chung mapping summary M34. UI lazy Browse suite history trong panel M35, chọn bằng IPC engine_suite_case_details; chỉ giữ summary và kết quả đang hiển thị. Selection được cập nhật sau response identity phù hợp. Không đổi schema/gate.

M37: frontend/i18n.ts quản lý locale vi/en, localStorage và cập nhật nhãn tĩnh/động tại DOM; bảo toàn giá trị và evidence thô. Không đổi IPC/schema.

M38 — frontend/main.ts dùng bindText và bindValue để tính lại thông báo khi đổi ngôn ngữ. Các trường dữ liệu thô gọi rawText và rawValue để gỡ liên kết. Khi một thông báo mới thay thế dữ liệu thô, i18n.ts gắn lại dấu data-i18n-bound để trình cập nhật tìm thấy trường. Lỗi nhận diện theo toàn bộ thông điệp, giữ nguyên lỗi lạ. Phần xác nhận gửi đám mây chỉ định dạng nhà cung cấp, mô hình và USD, sau đó nối nguyên văn prompt.

M39: frontend/i18n.ts giữ ngôn ngữ trong hàm dịch được chốt lúc bắt đầu tác vụ. Gợi ý workflow dùng bindValue, gỡ liên kết khi người dùng nhập. Ngôn ngữ trả lời là tham số UI được nối vào prompt trước khi route_task và cloud_preview. Bộ cài NSIS dùng Vietnamese/English với tệp dịch tùy chỉnh. IPC và SQLite không đổi.

M40: frontend/main.ts dùng một TaskInput và prepareTask chung giữa xem trước và chạy. Preview gọi workflow_guidance (nếu chọn phase) và route_task; không ghi SQLite hoặc yêu cầu mô hình. Revision và đối chiếu input loại dữ liệu xem trước stale; MutationObserver theo dõi metadata. Run chốt snapshot prompt, complexity, provider/model và quyền ban đầu, kiểm tra lại quyền hiện tại trước quote/send. IPC và schema không đổi.

M41: frontend/main.ts dùng chung prepareTask của M40. Khi chọn Ước tính và tuyến cloud, IPC cloud_estimate chuyển provider/model và prompt sang cloud_budget::estimate. Hàm mở SQLite chỉ đọc và đọc chính sách cùng tổng chi trong một giao dịch, dùng lại limits và check_budget. Kết quả gồm chi phí và số dư dự kiến theo micro-USD. Schema giữ nguyên.

M42: cloud_estimate trả số lượt đủ ngân sách từ snapshot M41; chia nguyên từng giới hạn, chọn nhỏ hơn. Frontend dự tính 1–100000 lượt từ dữ liệu trả về. Không đổi schema.

M43: frontend tận dụng cloud_budget_state để chọn một trong tối đa 20 bản ghi hạch toán; dùng các trường đã có và dịch nhãn. Revision của readBudget tránh phản hồi cũ ghi đè snapshot mới.

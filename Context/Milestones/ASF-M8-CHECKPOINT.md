# ASF-M8 checkpoint

M8 đang triển khai. Kế hoạch `F:\AppDevelopment\Documentation\ASF-M8-PLAN.md`. Repo F:\AppDevelopment\Projects\Studio, không reset thay đổi M1–M8.

- Bổ sung `cloud_budget.rs`: policy revision, quote một lần và TTL, token/USD micro-dollar, transaction claim, settlement conservative và lịch sử. `cloud_transport.rs` chỉ gửi qua durable claim; HTTPS cố định, no redirect/no retry, OpenAI max_completion_tokens, OpenRouter max_price. Cập nhật IPC và UI; version 0.4.0.
- Pipeline frontend/Rust/default tests/build/NSIS chạy session 24313 tại Testing/ASF-M8. Kiểm tra `rust-tests.log`, `desktop-build.log`, `installer-build.log`. Đã thêm test ignored `mocked_workspace_ledger` (chỉ mock) sau lúc compiler khởi động; nếu binary không có test đó, chạy cargo test --locked --offline --no-run lần nữa sau pipeline rồi dùng binary mới. Không gửi API trả phí.
- Cần tạo fixture source-less từ M7 fresh workspace, seed ledger bằng test mocked_workspace_ledger với env ASF_M8_TEST_WORKSPACE và STUDIO_ENABLE_CLOUD=0. Kiểm chứng UI actual từ installer 0.4.0, quote, cap USD/token, network disabled, restart và uninstall giữ database; chạy 5 regression AI local trên fixture riêng M7 nếu đủ. Sau khi hoàn tất export NSIS và evidence ở Releases/ASF-M8, viết biên bản. Không nhầm claim budget nội bộ với bảo đảm hóa đơn provider.

Cập nhật: Rust 56/56 mặc định PASS (6 ignored); frontend, desktop build và NSIS 0.4.0 PASS. Bản setup sao chép Testing/ASF-M8/ASF-0.4.0-M8-setup.exe. Fixture workspace-f0f5bfe3 đã seed 2 reservation mock tổng 1290 tokens và 2894 micro-USD. Regression fixture
egression-5bd268fa; session 8116 chạy 6 ignored (1 seed mock, 5 local AI). UI script Testing/ASF-M8/ui-acceptance.ps1 sẵn sàng chạy sau regression; workspace test install installed-3e8259e3 chưa cài. Không thực hiện gửi cloud thật.

**M8 HOÀN THÀNH 8/8.** 56/56 Rust + 6/6 fixture test (5 local AI, 1 mock ledger). UI bản cài PASS, 4 policy/5 quote/2 reservation mô phỏng, không gửi cloud trả phí. Installer test đã gỡ và workspace nguyên vẹn. Bàn giao F:\AppDevelopment\Releases\ASF-M8\ASF-0.4.0-alpha. Xem ASF-M8-ACCEPTANCE.md. Sẵn sàng M9.

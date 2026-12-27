# ASF-M6 — Mốc tiếp tục

**Trạng thái: triển khai xong phần mã nguồn, đang nghiệm thu.**

- Mục tiêu chi tiết `F:\AppDevelopment\Documentation\ASF-M6-PLAN.md`.
- Repo `F:\AppDevelopment\Projects\Studio`. Không reset thay đổi M1–M6.
- M6 đã thêm ReportSpec (cột và precision), kiểm thử/manifest theo hợp đồng, bài học presentation theo precision, UI trường nhập và hiển thị version. Cập nhật `engine.rs`, `engine/releases.rs`, `main.rs`, `scripts/asf_report.py`, `scripts/asf_profiles.py`, `frontend/main.ts`.
- `npm.cmd test` và `python -m py_compile` đã đạt. `contract-tests.py` đã đạt 12 mẫu từ chối; kiểm thử build và requalification precision 0, 4 đạt.
- Workspace riêng từ M5 được ghi trong `F:\AppDevelopment\Testing\ASF-M6\workspace.txt`; hiện `workspace-01d8ab4f`. DB giữ lịch sử M5, CSV active run 24. Mô hình và DLL hardlink từ M5; script tin cậy M6 đã sao chép vào fixture.
- Rust tests và build desktop đang chạy qua session 30137. Kiểm tra `rust-tests.log` và `desktop-build.log` trước khi tiếp tục. Không tuyên bố M6 hoàn thành cho đến khi các kiểm thử đạt.
- Bước tiếp: chạy `powershell.exe -NoProfile -ExecutionPolicy Bypass -File F:\AppDevelopment\Testing\ASF-M6\ui-acceptance.ps1` (UIA thật), kiểm chứng run mới amount/3, Publish, Activate 24 rồi Activate bản mới, restart. Lưu `ui-acceptance.json`, `new-ai-run.json`, UI plan/history; nếu lỗi kiểm tra DB và log trước khi retry. Chạy 5 test Rust ignored với mô hình thật sau UI nếu còn ngân sách. Tạo gói bàn giao `F:\AppDevelopment\Releases\ASF-M6` cùng hai phiên bản CSV cũ/mới và kiểm thử độc lập một CSV gồm cả `value` và `amount` với kết quả khác nhau trong AppContainer. Viết biên bản `ASF-M6-ACCEPTANCE.md` khi đạt đủ.
- `STUDIO_ENABLE_CLOUD=0`, `STUDIO_PYTHON_PATH` là python.exe hiện tại. Tránh chạy hai tác vụ inference đồng thời vì máy 8 GiB.

Cập nhật: 50/50 kiểm thử Rust mặc định PASS, bao gồm report_revisions_requalify_their_own_contract. Kiểm thử biên 0/4 và 12 trường hợp âm PASS. Build desktop đang chạy.
Đã chuẩn bị ui-acceptance.ps1 và verify-release.py trong Testing/ASF-M6. Nếu cần tiếp tục ở lượt mới, chạy UI sau khi build thành công, rồi 5 test AI ignored và verify-release.py.

Build desktop PASS. UIA đã mở bản M6 và tạo run 30 (column=amount, decimals=3). Session 89423 đang kiểm thử UI; kiểm tra ui-acceptance.log và DB fixture trước khi retry.

UIA PASS: run30 amount/3 accepted, phát hành và quay lui 24 rồi Activate 30, restart đúng. 5 real AI regression đang chạy session 30233. Sau khi kết thúc kiểm tra real-ai-tests.log, chạy verify-release.py và viết nghiệm thu.

**Trạng thái cuối: M6 hoàn thành 8/8.** 50/50 Rust + 5/5 AI, UI và gói độc lập PASS. Xem ASF-M6-ACCEPTANCE.md. Sẵn sàng bắt đầu M7 từ bản desktop mới; không chạy lại công việc M6 đã nghiệm thu.

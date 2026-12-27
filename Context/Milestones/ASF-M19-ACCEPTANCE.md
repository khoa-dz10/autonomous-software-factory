# ASF-M19 — Nghiệm thu xuất báo cáo so sánh hai gói bàn giao

**M19 hoàn thành, đạt tiêu chí nghiệm thu của cả 8 vai trò.**

Studio 0.15.0 bổ sung nút **Export comparison report** sau khi so sánh hai gói bàn giao. Studio xác minh lại SHA-256 của cả hai gói dưới khóa workspace rồi lưu `comparison.json` (dữ liệu máy đọc, `ASF-COMPARISON-V1`) và `report.txt` (bản tóm tắt dễ đọc) vào `Releases/asf-comparisons/<report-sha256>`.

| Vai trò | Kiểm chứng |
|---|---|
| ASF-ARC | Tái sử dụng `build_comparison` / `store_files_with_message` / `prefixed_digest` dưới khóa workspace; không sửa SQLite hay gói gốc. |
| ASF-AI | Chỉ ghi nhận bằng chứng các gói do AI cục bộ tạo trước đây. 6/6 kiểm thử AI cục bộ Qwen đạt với `STUDIO_ENABLE_CLOUD=0`. |
| ASF-ENG | Đã xuất và kiểm chứng 3 báo cáo thực tế: run 3 vs run 3 (`Identical` 4/4, `b6138518...`), run 3 vs run 6 (`Different` 3/4 + `README` `Identical`, `0dc88c8b...`), run 3 vs run 4 `archived` (`Different` 4/4, `c5525847...`). |
| ASF-SEC | Từ chối xuất khi SHA-256 sai / path traversal (`../bad`); chặn ghi đè khi báo cáo đã lưu bị sửa đổi (`changed files`) và giữ nguyên byte đã sửa; chặn xuất khi gói nguồn bị sửa (`Handoff SHA-256 mismatch`). |
| ASF-QA | Frontend (`npm.cmd test`), targeted (`2/2`), Rust mặc định (`64/64`), 6/6 bài AI cục bộ (`real-model-tests.log`) + `mocked_workspace_ledger` (`1/1` với `asf-workspace.json` mới), tổng **`71/71` đạt**, cộng QA giao diện bản cài riêng `0.15.0` (`ui-acceptance.json`, `accepted: true`). |
| ASF-KM | Báo cáo lưu đầy đủ project/run/profile, trạng thái từng tệp, SHA-256 hai gói và ghi chú xác nhận nguồn gốc với bên gửi. SQLite snapshot khớp chính xác baseline M17. |
| ASF-UI | Nút `Export comparison report` chỉ bật sau khi so sánh hợp lệ, hiển thị trạng thái xuất/tái sử dụng kèm SHA-256 và đường dẫn, tự vô hiệu hóa sau `Clear baseline`. |
| ASF-REL | NSIS `0.15.0` build offline, bộ QA định danh riêng cài/gỡ sạch. `verify-release.py` xác minh đủ 3 báo cáo, 6 gói bàn giao, 37 tệp bằng chứng và tạo `F:\AppDevelopment\Releases\ASF-M19\ASF-0.15.0-alpha`. Bản M17 (`0.13.0`) được bảo toàn nguyên vẹn. |

## Bằng chứng kiểm thử chính

- Frontend build (`frontend-test.log`): `npm.cmd test` (exit `0`).
- Targeted Rust tests (`targeted.log`): `ok. 2 passed; 0 failed; 69 filtered out; finished in 0.20s`.
- Full Rust tests (`rust-tests.log`): `ok. 64 passed; 0 failed; 7 ignored; 0 measured; 0 filtered out; finished in 291.03s`.
- Real-model local Qwen tests (`real-model-tests.log`): 6/6 bài AI cục bộ đạt (`real_qa_prompt`, `real_engine_repair`, `real_report_module_repair`, `real_requirements_planner`, `real_temperature_repair`, `real_text_repair`); riêng `mocked_workspace_ledger` chạy lại đạt (`mocked-ledger-test.log`: `ok. 1 passed; 0 failed; 70 filtered out; finished in 1.03s`) sau khi bổ sung `asf-workspace.json` cho thư mục ngân sách mới.
- UI acceptance (`ui-acceptance.json` & `ui-acceptance.log`): `accepted: true`, `same_export_reused: true`, `different_exported: true`, `tamper_report_blocked: true`, `tamper_source_blocked: true`, `cross_catalog_exported: true`, `baseline_cleared_disabled_export: true`, `uninstalled: true`, `existing_install_preserved: true`.
- Release verification (`verify-release.py`): `M19 QA PASS: 3 comparison reports verified, reuse/tamper/cross-catalog checked, exact M17 baseline preserved` (exit `0`), `37` tệp bằng chứng trong `evidence/`.
- ExecutionPolicy sau khi chạy vẫn nguyên `Undefined` (`Restricted`) trên cả 5 phạm vi. Chi phí API trả phí: `0`.

| Báo cáo kiểm chứng trên workspace QA | Cặp run | SHA-256 (`ASF-COMPARISON-V1`) |
|---|---|---|
| Cùng gói (`calculator`) | 3 vs 3 | `b6138518e271b5533275a59ee350a4945f68134dfdb18dc6646eb30c7d08101f` |
| Khác gói (`calculator`) | 3 vs 6 | `0dc88c8b06a45a8e23244a7df0360aff9107ae4e2ee1d466f5a058007d41b6a7` |
| Chéo danh mục (`received` vs `archived`) | 3 vs 4 | `c55258477d26c3e300f7a0c5f6debba9d3f09b35ab9151a2a34a98219c272559` |

Bộ cài Windows alpha debug chưa ký số. Nghiệm thu cài/gỡ thực hiện với bộ QA định danh riêng.

| Tệp | SHA-256 |
|---|---|
| ASF-0.15.0-M19-setup.exe | `0e6df5fc8940921a8ee828ff6c90f16a9c805198644dd984ce1588f6a92dc0dc` |
| studio.exe | `3c32266df467431e4231e7ea4d2db3692aaff0e5a3b380879399642a8e237691` |
| ASF-0.15.0-M19-QA-setup.exe | `4e6c618314f1e16b8ef14eb033ad3b72399c573b2adcabc7910ed69e0779a505` |
| M17 studio.exe (bảo toàn) | `880f99949dbeb1c27755f3817ec005de65e86b424e060a1311581b50f7938ac3` |

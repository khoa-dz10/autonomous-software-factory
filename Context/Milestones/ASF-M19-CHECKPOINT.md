# ASF-M19 checkpoint — HOÀN THÀNH

Studio 0.15.0 alpha Windows, đạt 8/8 tiêu chí vai trò. Repo `F:/AppDevelopment/Projects/Studio`. Baseline M18 (`b9bbb1b`, tag `asf-m18-v0.14.0`).

- Bổ sung xuất báo cáo so sánh hai gói bàn giao (`Export comparison report`, lệnh `engine_export_comparison_report`): xác minh lại SHA-256 hai gói dưới khóa workspace và lưu `comparison.json` + `report.txt` theo định dạng `ASF-COMPARISON-V1` vào `Releases/asf-comparisons/<report-sha256>`. Hỗ trợ tái sử dụng báo cáo nguyên vẹn, chặn ghi đè khi báo cáo bị sửa, chặn xuất khi gói nguồn bị sửa.
- Kiểm thử đạt đầy đủ **`71/71`**: frontend build (`npm.cmd test`), targeted (`2/2`), Rust mặc định (`64/64`), 6/6 AI cục bộ Qwen + `mocked_workspace_ledger` (`1/1` với `asf-workspace.json` mới), `STUDIO_ENABLE_CLOUD=0`, chi phí `0`.
- QA bản cài riêng `0.15.0` (`ui-acceptance.json` `accepted: true`): kiểm chứng xuất 3 báo cáo (`b6138518...`, `0dc88c8b...`, `c5525847...`), tái sử dụng, chặn sửa đổi báo cáo/gói nguồn, chéo danh mục `received` vs `archived`, nút xuất tự khóa sau `Clear baseline`, gỡ sạch bản QA.
- SQLite snapshot khớp chính xác baseline M17. Bản người dùng M17 (`0.13.0`) tại `F:/Test/Autonomous Software Factory` được bảo toàn nguyên vẹn (`studio.exe` SHA-256 `880f99949dbeb1c27755f3817ec005de65e86b424e060a1311581b50f7938ac3`). Chính sách PowerShell giữ nguyên `Undefined` (`Restricted`).
- Bàn giao: `F:/AppDevelopment/Releases/ASF-M19/ASF-0.15.0-alpha`. Bộ cài `ASF-0.15.0-M19-setup.exe` SHA-256 `0e6df5fc8940921a8ee828ff6c90f16a9c805198644dd984ce1588f6a92dc0dc`. Windows alpha debug chưa ký số.
- Hồ sơ nghiệm thu: `F:/AppDevelopment/Documentation/ASF-M19-ACCEPTANCE.md`. Manifest, `comparison-reports-proof.json` và 37 tệp bằng chứng nằm trong thư mục phát hành. Log tại `F:/AppDevelopment/Testing/ASF-M19`. Chưa triển khai M20.

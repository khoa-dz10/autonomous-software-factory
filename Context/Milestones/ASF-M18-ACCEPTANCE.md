# ASF-M18 — Nghiệm thu so sánh hai gói bàn giao

**M18 hoàn thành, đạt tiêu chí nghiệm thu của cả 8 vai trò.**

Studio 0.14.0 bổ sung lựa chọn gói gốc (`Set baseline`), đối chiếu với một gói khác (`Compare with baseline`) từ danh mục đã nhận (`Releases/asf-received`) hoặc đã lưu trữ (`Releases/asf-archived`), và xóa lựa chọn (`Clear baseline`). Studio xác minh lại SHA-256 của cả hai gói tại thời điểm đối chiếu trước khi hiển thị bằng chứng nghiệm thu và kết quả giống/khác của từng tệp.

| Vai trò | Kiểm chứng |
|---|---|
| ASF-ARC | Đọc hai snapshot qua bộ xác minh hiện có dưới khóa workspace; giữ nguyên toàn bộ 6 gói/24 tệp và SQLite snapshot sau khi chạy và gỡ bản QA. |
| ASF-AI | Đối chiếu các gói ứng dụng do AI cục bộ tạo trước đây (`M10Calculator` run 3, run 6; `M10Temperature` run 4). Kiểm thử mô hình thật cục bộ (7/7) đạt với `STUDIO_ENABLE_CLOUD=0`. |
| ASF-ENG | `same-comparison.txt` báo 4/4 tệp giống nhau (run 3 vs run 3); `different-comparison.txt` báo đúng khác archive/manifest/verification và giống README (run 3 vs run 6); `cross-catalog.txt` báo khác 4/4 tệp kể cả khác profile (run 3 `calculator` vs run 4 `temperature`). |
| ASF-SEC | Xác minh lại SHA-256 tại thao tác: sửa thử `README.txt` của run 6 sau khi hiển thị danh mục bị chặn với `Candidate: Handoff SHA-256 mismatch` (`tampered-comparison.txt`), sau đó khôi phục nguyên bản byte gốc. |
| ASF-QA | Frontend build, targeted test (`1/1`), Rust mặc định (`63/63`), mô hình cục bộ (`7/7`, tổng `70/70`) và kịch bản UI tự động trên bản cài QA riêng (`ui-acceptance.json`, mã thoát `0`) đều đạt. |
| ASF-KM | Hiển thị đúng thông tin nghiệm thu từ manifest đã kiểm tra (ví dụ: `Qualification 8 tests`, `Acceptance 1/1 passed` ở run 6; `Acceptance summary unavailable` ở run 3 và run 4). SQLite snapshot khớp chính xác baseline M17. |
| ASF-UI | Đã kiểm chứng thực tế chọn gốc (`Set baseline`), đối chiếu trong cùng danh mục và chéo danh mục (`received` vs `archived`), khôi phục về 6 gói và xóa lựa chọn (`Clear baseline` → `Choose a baseline handoff`). |
| ASF-REL | NSIS 0.14.0 build offline, bộ QA định danh riêng dùng cùng executable cài/gỡ sạch. `verify-release.py` xác minh đủ bằng chứng và tạo `F:\AppDevelopment\Releases\ASF-M18\ASF-0.14.0-alpha`. Bản M17 (`0.13.0`) tại `F:\Test\Autonomous Software Factory` được bảo toàn nguyên vẹn. |

## Ghi nhận xử lý kỹ thuật trong giai đoạn kiểm thử

1. **ASF-FIX-001 (`ui-acceptance.ps1`):** Chuyển hai bước chờ văn bản trên giao diện sang `Wait-AnyText` (`Baseline.+run 3` và `Choose a baseline handoff`) do Windows UI Automation không nhận diện ổn định `AutomationId` `comparison-baseline`.
2. **Chính sách thực thi PowerShell (`ASF-ENV-002`):** Các kịch bản `.ps1` đều cục bộ (không có `Zone.Identifier`), chưa ký số (`NotSigned`). Đã chạy dưới `-ExecutionPolicy RemoteSigned` **chỉ cho tiến trình tạm thời**, không dùng `Bypass`/`Unrestricted` và không thay đổi cấu hình bảo mật lâu dài (sau khi chạy, cả 5 phạm vi ExecutionPolicy vẫn `Undefined` / `Restricted`).
3. **Sửa so sánh định dạng JSON (UTF-8 BOM / khoảng trắng):** Windows PowerShell 5.1 xuất JSON có BOM (`EF BB BF`) và thụt lề 4 khoảng trắng khác với tệp baseline cũ (UTF-8 không BOM, 2 khoảng trắng). Đã cập nhật [ui-acceptance.ps1](file:///f:/AppDevelopment/Testing/ASF-M18/ui-acceptance.ps1) (dòng 245–251) và [verify-release.py](file:///f:/AppDevelopment/Testing/ASF-M18/verify-release.py) (dòng 10–11) để so sánh chặt chẽ **nội dung JSON đã phân tích**, đồng thời giữ kiểm tra `sha(before-uninstall.json) == sha(after-uninstall.json)`. Xác nhận toàn bộ 6 trường của bản M17 và 110,797 byte nội dung SQLite snapshot đều giống hệt 100% baseline M17.

## Bằng chứng kiểm thử chính

- Frontend build (`frontend-test.log`): `tsc --project tsconfig.json && node scripts/prepare-frontend.cjs` (exit `0`).
- Targeted Rust test (`targeted.log`): `ok. 1 passed; 0 failed; 0 ignored; 0 measured; 69 filtered out; finished in 0.11s`.
- Full Rust tests (`rust-tests.log`): `ok. 63 passed; 0 failed; 7 ignored; 0 measured; 0 filtered out; finished in 291.12s`.
- Real-model local Qwen tests (`real-model-tests.log`): `ok. 7 passed; 0 failed; 0 ignored; 0 measured; 63 filtered out; finished in 153.07s`.
- UI acceptance (`ui-acceptance.json` & `ui-acceptance-full.log`): `accepted: true`, exit `0`, gỡ cài đặt QA sạch, bản M17 giữ nguyên.
- Release verification (`verify-release.py`): `M18 QA PASS: identical, different and cross-catalog comparisons, tamper rechecked, exact baseline` (exit `0`), `35` tệp bằng chứng trong `evidence/`.

Bộ cài Windows alpha debug chưa ký số. Nghiệm thu cài/gỡ thực hiện với bộ QA định danh riêng. Bộ cài phát hành đã đối chiếu SHA-256.

| Tệp | SHA-256 |
|---|---|
| ASF-0.14.0-M18-setup.exe | 8ea867c16975f3cc9ee942f8ffaf5e5ac228a7997639dca1ec5ad082477a60fd |
| studio.exe | 6e71e1b808b59ec01db2fcbfd9798aa307a468316081316df8c567475974477f |
| ASF-0.14.0-M18-QA-setup.exe | 1dcb3733602be7510aace2ee30509771ee97d80478f54bc5be6fc82cdd141599 |
| M17 studio.exe (bảo toàn) | 880f99949dbeb1c27755f3817ec005de65e86b424e060a1311581b50f7938ac3 |

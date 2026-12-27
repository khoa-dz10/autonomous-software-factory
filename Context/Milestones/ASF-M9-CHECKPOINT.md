# ASF-M9 checkpoint — HOÀN THÀNH

M9 PASS 8/8 phân hệ theo ASF-M9-PLAN.md. Mốc phát hành Studio 0.5.0 local alpha. Repo F:/AppDevelopment/Projects/Studio. Thay đổi M1–M9 còn trong working tree; không reset hay commit.

- Đã hoàn thiện planner JSON grammar/validation/persistence/recovery/provenance, core.infer_plan, transactional approved plan/run, release schema 3, UI Analyze/Approve và version 0.5.0.
- Frontend PASS, Rust 59/59 mặc định + 7/7 fixture = 66/66, desktop build offline PASS, installer NSIS PASS. Mô hình thật phân loại đúng 5/5 mục tiêu kiểm chứng.
- Fixture source-free UI: F:/AppDevelopment/Testing/ASF-M9/workspace-b21a505a. M9LocalReport plan 1 amount/3, đã lưu qua restart trước duyệt (0 run), consumed liên kết run 2 accepted và Active. M9UnsupportedWeb plan 2 unsupported (0 run). Kiểm thử build 31/31, release 12/12, kiểm chứng độc lập 1/1. M8 ledger mock và M7 release giữ nguyên.
- ui-acceptance.json và independent-proof.json PASS. Uninstall bản thử thành công, snapshot trước/sau giống nhau. Registry thử nghiệm không còn. Không gọi API trả phí.
- Log và script nghiệm thu F:/AppDevelopment/Testing/ASF-M9. Regression fixtures regression-7b01fea3 và budget-regression-f020b384.
- Release F:/AppDevelopment/Releases/ASF-M9/ASF-0.5.0-alpha. Installer ASF-0.5.0-M9-setup.exe, SHA-256 2ce2242b187bcb9c293d88826b82395c753f525512b0b48d2d966d6f4d0f72ae. Bản debug chưa ký số, mẫu CSV và bằng chứng kèm theo.
- Biên bản ASF-M9-ACCEPTANCE.md có kết quả tám vai trò, phạm vi và giới hạn. Không còn bước nghiệm thu M9 đang chạy. Sẵn sàng lấy M9 làm baseline cho M10 khi người dùng yêu cầu.

Khi tiếp tục, đọc kế hoạch cùng biên bản M9, kiểm tra trạng thái repo và workspace thực tế trước khi sửa. Không chạy lại bộ cài thử đã nghiệm thu chỉ để tái tạo chứng cứ.

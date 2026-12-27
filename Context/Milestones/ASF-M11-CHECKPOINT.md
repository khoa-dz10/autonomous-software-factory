# ASF-M11 checkpoint — HOÀN THÀNH

M11 PASS 8/8 phân hệ theo ASF-M11-PLAN.md. Studio 0.7.0 local alpha. Repo F:/AppDevelopment/Projects/Studio, working tree M1–M11 được bảo toàn, chưa commit.

- Engine acceptance schema cases/suites/results, typed case input, expected exit/stdout/stderr, origin run, archive/restore. Shared preview_locked reservation và suite result link atomic; recovery dưới lock; verdict, skip khi lỗi hạ tầng. IPC, UI, README, version 0.7.0.
- Frontend PASS, Rust 61/61 mặc định + 7/7 fixture = 68/68. Targeted M11 PASS, hai phiên bản calculator, mismatch, expected exit 2, limit, lock, recovery, tamper. Desktop/NSIS standard PASS.
- Fixture source-free F:/AppDevelopment/Testing/ASF-M11/workspace-e1ae6f65. 6 ca, 5 suite, 8 verdict (7 PASS, 1 intentional mismatch). M9 run 2 suite 1 failed 2/3, case 3 archive, suite 2 PASS 2/2. M10 calculator run 3 suite 3 PASS, temperature run 4 suite 4 PASS, text run 5 suite 5 PASS; restore/archive và restart OK. 7 preview M10 + 8 preview M11 giữ đúng evidence. Không đổi project, run, release/head, M9 plan và ledger M8. SQLite integrity/foreign key check PASS. Không gọi API cloud tính phí.
- Bản user 0.6.0 tại F:/Test/Autonomous Software Factory đã có. QA NSIS product riêng Autonomous Software Factory M11 QA, identifier local.appdevelopment.studio.m11qa, cùng executable với standard bundle bằng SHA-256. Cài QA và uninstall đúng thử nghiệm, snapshot workspace và existing-install-before/after giống nhau. Standard installer 0.7.0 đã build/hash, chưa ghi đè bản user. QA registry và executable đã dọn.
- Log/script F:/AppDevelopment/Testing/ASF-M11; regression-1705be6e và budget-7b86d109. ui-acceptance.json, acceptance-proof.json, qa-bundle-proof.json, existing-install snapshots PASS.
- Release F:/AppDevelopment/Releases/ASF-M11/ASF-0.7.0-alpha. Standard installer ASF-0.7.0-M11-setup.exe SHA-256 ec15f1e4a047c883d3f1d6f5c5451bfa247fa959f762906756c5e52b9b3fd14e. Desktop SHA 91227f24fc6fdf9c546eca00ee2f3828fb10c144f8f64f0947a79edf348057c8. Bản Windows local alpha debug chưa ký số.
- Biên bản ASF-M11-ACCEPTANCE.md có kết quả 8 vai trò, phạm vi, giới hạn và phương án QA bảo toàn bản user. Không còn bước M11 đang chạy, sẵn sàng lấy M11 làm baseline khi người dùng yêu cầu M12.

Lần tiếp theo đọc plan/acceptance/checkpoint, kiểm tra repo và đăng ký cài đặt trước khi chạy installer.

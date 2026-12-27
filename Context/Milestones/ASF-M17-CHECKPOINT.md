# ASF-M17 checkpoint — HOÀN THÀNH

Studio 0.13.0 alpha Windows, đạt 8/8 tiêu chí vai trò. Repo F:/AppDevelopment/Projects/Studio.

- Archive và Restore chuyển cả thư mục gói giữa Releases/asf-received và Releases/asf-archived dưới khóa workspace. Danh mục có hai chế độ, vẫn đối chiếu SHA-256. Gói trùng ở đích chặn thao tác. Gửi lại gói đang archived yêu cầu Restore.
- Frontend và targeted PASS. Rust 63/63 mặc định và 7/7 fixture đạt, tổng 70/70.
- QA trên bản cài riêng. Archive run 6, restart vẫn còn, chặn nhận trùng và xung đột restore. Khôi phục đưa về sáu gói, Verify thành công. Byte của từng gói khớp M16 và SQLite snapshot đối chiếu khớp. Bản Studio 0.6.0 đang dùng được bảo toàn.
- Bàn giao F:/AppDevelopment/Releases/ASF-M17/ASF-0.13.0-alpha. Bộ cài ASF-0.13.0-M17-setup.exe SHA-256 48737d34845ad7be8356ed27a04ad4eb5ff5163163defd7a9763c4835b4b3aea. Windows alpha debug chưa ký số. Bản QA định danh riêng dùng cùng executable.
- Biên bản, manifest, catalog-proof và evidence trong thư mục phát hành. Log và fixture tại F:/AppDevelopment/Testing/ASF-M17. Không còn bước nghiệm thu M17 đang chạy.

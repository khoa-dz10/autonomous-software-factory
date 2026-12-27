# Bàn giao sau M33

Studio 0.28.0-alpha Windows x64 đã công bố. Acceptance cases hỗ trợ tìm theo tên/ID, lọc trạng thái và profile; count và Clear filters, giữ trạng thái compare/draft.

- Nguồn và tag 8e744cc9006b82b2f4361d68f73ec87db295410d. [CI 52106734354](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52106734354) đạt 2/2 job. Rust cục bộ và CI 72 đạt, 0 lỗi, 7 bỏ qua.
- [GitHub Release asf-m33-v0.28.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m33-v0.28.0). Bộ cài NSIS chưa ký số, SHA-256 c1644ad19ce27adc51bd7ad48d2cae08858fe3a5861d98d4a31b540f44a2914c. Payload trùng byte với gói QA và bản đã cài. 10 lượt mở trên năm workspace đạt; 11 quan sát lọc và tám cặp luồng khớp SQLite; fixture, workspace gốc và bản cài hiện hữu giữ nguyên. QA đã gỡ.
- Tệp bộ cài và SHA256SUMS tải công khai khớp hash. Hồ sơ Testing/ASF-M33/release-qa và Releases/ASF-M33/ASF-0.28.0-alpha. Đọc Context/Milestones/ASF-M33-ACCEPTANCE.md và ASF-M33-CHECKPOINT.md.

M34 chưa xác lập. Phiên tiếp theo chạy onboard. Giữ riêng năm thư mục M1 và các nhật ký cục bộ có trước M33. Chưa kiểm định cloud trực tiếp, bảy ca môi trường riêng, upgrade trực tiếp hay ký số.

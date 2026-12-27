# Bàn giao sau M36

Studio 0.31.0-alpha Windows x64 đã công bố. Acceptance cases có Browse suite history, picker Earlier/Later và refresh giữ result, IPC engine_suite_case_history metadata read-only cùng project/profile/run/hash/preview. Exact result M35, schema và gate giữ hợp đồng.

- Nguồn và tag 8b1a84c0e93ed32410440f4e44cd1c1312613000. [CI 52142904587](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52142904587) đạt 2/2 job, Rust cục bộ và CI 72/0/7.
- [GitHub Release asf-m36-v0.31.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m36-v0.31.0). NSIS chưa ký số, SHA-256 54178a45ff0ff5f84668b32b6bda635462a9f95be09b4c16b784a97994615627; payload chuẩn/QA/bản cài khớp byte. 12 lượt trên sáu workspace đạt; 9 lựa chọn/3 count M36, 5 chi tiết M35, 17 quan sát M34, 11 M33, tám cặp luồng M32 khớp SQLite. Bản hiện hữu và SQLite bảo toàn; QA đã gỡ.
- Hai tài sản tải công khai khớp SHA-256. Testing/ASF-M36/release-qa và Releases/ASF-M36/ASF-0.31.0-alpha. Đọc Context/Milestones/ASF-M36-ACCEPTANCE.md và ASF-M36-CHECKPOINT.md.

M37 chưa xác lập. Phiên sau chạy onboard. Giữ riêng năm thư mục M1 và nhật ký cục bộ có trước M36. Live cloud, bảy ca môi trường riêng, upgrade trực tiếp và ký số chưa kiểm định.

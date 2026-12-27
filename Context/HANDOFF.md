# Bàn giao sau M35

Studio 0.30.0-alpha Windows x64 đã công bố. Acceptance cases mở View suite result, hiển thị expected/actual, source IDs, mã thoát, reason và first difference. IPC engine_suite_case_details read-only, kiểm tra project/profile/run/hash và preview; schema/gate/revision giữ hợp đồng.

- Nguồn và tag 764d888ea976d7992218d40a0e207f95820a42c2. [CI 52139575432](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52139575432) đạt 2/2 job, Rust cục bộ và CI 72/0/7.
- [GitHub Release asf-m35-v0.30.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m35-v0.30.0). NSIS chưa ký số, SHA-256 e3ea9331979f4760f12b7ab13a4ae005c4468ac47d8d98e9405eba266ce31694; payload chuẩn/QA/bản cài trùng byte. 12 lượt trên sáu workspace đạt; năm chi tiết M35, 17 quan sát M34, 11 M33 và tám cặp luồng M32 khớp SQLite. Bản hiện hữu và SQLite bảo toàn; QA đã gỡ.
- Hai tài sản tải công khai khớp SHA-256. Testing/ASF-M35/release-qa và Releases/ASF-M35/ASF-0.30.0-alpha. Đọc Context/Milestones/ASF-M35-ACCEPTANCE.md và ASF-M35-CHECKPOINT.md.

M36 chưa xác lập. Phiên sau chạy onboard. Giữ riêng năm thư mục M1 và nhật ký cục bộ có trước M35. Live cloud, bảy ca môi trường riêng, upgrade trực tiếp và ký số chưa kiểm định.

# Bàn giao sau M34

Studio 0.29.0-alpha Windows x64 đã công bố. Acceptance cases hiển thị Latest suite result theo từng case, từ toàn bộ lịch sử cùng project/profile, và lọc bảy trạng thái. IPC acceptance_history thêm latest_suite_results; đọc trong cùng snapshot SQLite. Schema và gate kế thừa M33.

- Nguồn và tag d3e98f4ac948e52483946abda0b4626a51f5385b. [CI 52136107699](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52136107699) đạt cả hai job. Rust cục bộ và CI 72/0/7.
- [GitHub Release asf-m34-v0.29.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m34-v0.29.0). NSIS chưa ký số, SHA-256 0ec024ecb3e32e4bbfa4024a80420fa31917f4a7cf9f1cab564b3b99536e4fe7; payload trùng byte với bộ QA và bản cài. 12 lượt mở trên sáu workspace đạt; 17 quan sát M34/caption, 11 quan sát M33, tám cặp luồng M32 khớp SQLite. SQLite và bản hiện hữu giữ nguyên; QA đã gỡ.
- Cả hai tài sản công khai đã tải và đối chiếu hash. Testing/ASF-M34/release-qa và Releases/ASF-M34/ASF-0.29.0-alpha. Đọc Context/Milestones/ASF-M34-ACCEPTANCE.md và ASF-M34-CHECKPOINT.md.

M35 chưa xác lập. Phiên sau chạy onboard. Giữ riêng năm thư mục M1 và nhật ký cục bộ có trước M34. Live cloud, bảy ca môi trường riêng, upgrade trực tiếp và ký số chưa được kiểm định.

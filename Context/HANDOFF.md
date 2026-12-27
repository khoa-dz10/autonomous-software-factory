# Bàn giao sau M32

Studio 0.27.0-alpha cho Windows x64 đã công bố. Trong Acceptance cases, Compare expectations có vị trí dòng:cột và chế độ Show surrounding context. Sandbox thử lại có giới hạn khi Windows tạm khóa lease.

- Mã nguồn và tag 53cc4a8e31452e60cf32d3f0b2739c25105bfa09. [CI 52103345963](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52103345963) đạt cả hai job. Rust cục bộ và CI 72 đạt, 0 lỗi, 7 bỏ qua.
- [GitHub Release asf-m32-v0.27.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m32-v0.27.0). Bộ cài NSIS chưa ký số, SHA-256 cc20f914813b1d000c5de1ffc08abff818834656b279c8bd72c713ac0f073851. Cả hai gói NSIS và tệp sau cài có payload trùng byte. Tám lượt mở trên bốn workspace đạt; 8 cặp luồng và tọa độ khớp SQLite. Bốn SQLite fixture, bản cài hiện hữu và SQLite gốc giữ nguyên; QA đã gỡ.
- Tài sản công khai bộ cài và SHA256SUMS.txt đã tải và xác minh độc lập. Hồ sơ cục bộ Testing/ASF-M32/release-qa; bộ lưu Releases/ASF-M32/ASF-0.27.0-alpha. Xem Context/Milestones/ASF-M32-ACCEPTANCE.md và ASF-M32-CHECKPOINT.md.

M33 chưa xác lập. Phiên tiếp theo chạy onboard. Giữ riêng năm thư mục M1 và bốn nhật ký cục bộ có trước phiên phát hành. Bảy ca cần môi trường model/workspace riêng, live cloud, upgrade trực tiếp và ký số chưa được kiểm định.

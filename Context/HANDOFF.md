# Bàn giao sau M30

Studio 0.25.0-alpha cho Windows x64 đạt nghiệm thu M30. Trong Acceptance cases, mở Compare expectations của ca có ít nhất hai ca tiền nhiệm. Chọn ca cũ trong Compare case … with. Earlier và Later tiếp tục từ đó. Khi tải lỗi, ứng dụng quay lại cặp đang hiển thị.

- Source và CI 18e7ac94c13c2e97a0579e753901e82f946094fb. [Run 52093061344](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52093061344) đạt 2/2 job. Rust 72 đạt, 0 lỗi, 7 bỏ qua trên máy và CI.
- [Bản alpha asf-m30-v0.25.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m30-v0.25.0). Bộ cài NSIS chưa ký số. SHA-256 9364a5adf199e106862e42ee7c0e953d9311a08df571aa0706556828c77f6517. Tệp studio.exe trong gói chuẩn, QA và sau cài trùng nhau. Kiểm thử bản cài QA riêng trên 4 workspace qua 2 lượt mở mỗi workspace, gỡ thành công và bảo toàn bản cài 0.13.0.
- Xem Context/Milestones/ASF-M30-ACCEPTANCE.md và Context/Milestones/ASF-M30-PLAN.md. Hồ sơ cục bộ ở Releases/ASF-M30/ASF-0.25.0-alpha và Testing/ASF-M30/release-qa. Git tag bao gồm hồ sơ nghiệm thu sau commit mã nguồn.

Phiên tiếp theo chạy onboard, đối chiếu tag và biên bản trước khi phát triển. Năm thư mục thử nghiệm M1 và nhật ký tiếp nhận M29 có sẵn ở máy. M31 chưa xác lập. Các ca cần mô hình riêng và cloud trực tiếp nằm ngoài phạm vi đã thử.

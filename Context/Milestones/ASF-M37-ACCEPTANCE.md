# M37 — Nghiệm thu Studio 0.32.0-alpha

Studio 0.32.0-alpha Windows x64. [GitHub Release asf-m37-v0.32.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m37-v0.32.0). Mã nguồn 61cd19e97a76d82a83bacc59cb6b8859e881b689. [CI 52146896811](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52146896811) đạt 2/2 job. Bộ cài NSIS chưa ký số, SHA-256 7656e8bbbd4f57c7485dad929a122efc7ee59728872d833ac03819d7b53ff985. Hai tệp lưu trên máy khớp digest trong publication.json.

Hồ sơ Testing/ASF-M37/release-qa ghi nhận các kết quả sau.

- npm test, Edge mặc định tiếng Việt, chuyển ngôn ngữ tại chỗ, giữ bản nháp, bộ lọc, dữ liệu thô, lưu lựa chọn sau khi mở lại và kiểm tra số lần gọi IPC đều đạt.
- Rust 72 đạt, 0 lỗi, 7 bỏ qua. Kiểm thử khóa lease trên Windows đạt. CI có hai artifact 17991478944 và 17990188301.
- Hồi quy Edge M32–M36 đạt. Bộ QA có định danh riêng. CRC hợp lệ, payload 16.731.136 byte trùng SHA-256 ed29c1f888f0ef5a3eef42091cfa260fa8608b0238e0c22c40fb3f7bde736ff5.
- 12 lượt mở trên 6 workspace, 9 lượt chọn lịch sử và 3 số đếm M36, 5 chi tiết M35, 17 quan sát M34, 11 M33 và 8 cặp luồng M32 khớp SQLite. Gỡ QA thành công, dữ liệu và bản cài hiện hữu được bảo toàn.
- publication.json ghi nhận đã tải lại và kiểm tra cả hai tài sản công khai. Phạm vi còn lại gồm cloud trực tiếp, ca cần mô hình riêng, nâng cấp tại chỗ và ký số.

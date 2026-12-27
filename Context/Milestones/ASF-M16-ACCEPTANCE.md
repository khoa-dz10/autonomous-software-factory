# ASF-M16 — Nghiệm thu danh mục gói đã nhận

**M16 hoàn thành, đạt tiêu chí nghiệm thu của cả 8 vai trò.**

Studio 0.12.0 bổ sung Received handoffs. M16 được chọn từ tám vai trò và chức năng lưu gói M15. Khi mở Studio, sau khi lưu gói và khi bấm Refresh received handoffs, ứng dụng đọc thư mục nhận và kiểm tra từng gói theo SHA-256 trên tên thư mục. Mỗi gói hiển thị thông tin phiên bản hoặc lý do không khớp. Use stored details nạp đường dẫn và mã vào form xác minh. Người dùng cần đối chiếu mã từ người gửi để xác nhận nguồn gốc.

| Vai trò | Bằng chứng nghiệm thu |
|---|---|
| ASF-ARC | Đọc danh mục M15 trực tiếp từ filesystem, không cần migration SQLite. Khởi động lại đọc đúng sáu gói. |
| ASF-AI | Danh mục gồm sáu phiên bản do AI tạo tại các mốc trước, bốn CLI. Kiểm tra gói thực hiện cục bộ. |
| ASF-ENG | Sáu gói sắp xếp theo fingerprint. Gói sai có trạng thái riêng, gói khác vẫn được hiển thị. Thư mục tạm được bỏ qua. |
| ASF-SEC | Dùng bộ xác minh M14 kiểm tra byte, manifest và SHA-256. Gói sai không hiển thị project/run chưa xác minh. Chỉ đọc, không thực thi archive. |
| ASF-QA | Frontend, targeted test và kiểm thử bản cài. Phát hiện một gói bị sửa, giữ năm gói hợp lệ; khôi phục sáu gói; thử restart và Verify. |
| ASF-KM | Danh mục hiển thị project/run/profile và mã gói. Từng byte của các gói cuối cùng trùng nguồn M15. SQLite snapshot vẫn đúng baseline. |
| ASF-UI | Received handoffs, Refresh received handoffs, Use stored details, chỉ báo tổng/đạt/lỗi. UI kiểm tra thành công gói đã nạp vào form. |
| ASF-REL | Desktop/NSIS 0.12.0 build offline. Cài và gỡ bản QA riêng với cùng executable. Hash và snapshot bản Studio 0.6.0 đối chiếu khớp. |

QA gồm CSV run 1, 2, calculator run 3, 6, temperature run 4 và text run 5. Danh mục ban đầu hiển thị 6 total, 6 intact, 0 invalid. Sau khi thay đổi README của bản thử run 6 và thêm thư mục staging, chức năng refresh báo 6 total, 5 intact, 1 invalid. Sau khôi phục dữ liệu và restart, cả sáu gói đạt. So sánh độc lập bằng Python xác nhận byte của tất cả các tệp và mã gói trùng với M15. Snapshot SQLite và cài đặt trước/sau trùng nhau.

Bộ cài standard là Windows alpha debug chưa ký số. Nghiệm thu cài/gỡ thực hiện bằng bộ QA có tên sản phẩm riêng nhưng cùng executable. Bản Studio 0.6.0 hiện có được bảo toàn.

| Tệp | SHA-256 |
|---|---|
| ASF-0.12.0-M16-setup.exe | 19d9a6a30703f3a85a61136f71832c6eb63852e86b3b4f3e04c573281c908c28 |
| studio.exe | c5c2daf7d4712de268ba7583f2d9204c4bec94859718e1ec6d0ab5cee40c90f8 |
| ASF-0.12.0-M16-QA-setup.exe | 13775b67a9e145904987382926fb244caaf0f70de2517f57369f7b414bbe0821 |

Frontend và kiểm thử chuyên biệt đạt. Toàn bộ 63 kiểm thử Rust mặc định và 7 kiểm thử fixture đều đạt. Bằng chứng gồm nhật ký giao diện, snapshot trước và sau, hash bộ cài và nhật ký kiểm thử.

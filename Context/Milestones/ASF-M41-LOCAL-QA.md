# M41 — Kiểm thử cục bộ Studio 0.36.0-alpha

Nguồn `dbe0f984718de9188be0f974ae404c9c13b1086e`. Hồ sơ QA tại Testing/ASF-M41/frontend-qa và Testing/ASF-M41/release-qa.

- npm test và bảy kịch bản hồi quy Edge M32–M41 đạt. Đã sửa kỳ vọng sai ngôn ngữ trong lần kiểm thử đầu, sau đó chạy lại. Kiểm tra tuyến cục bộ, Unicode, lỗi sai mô hình, thử lại, đổi giao diện và thao tác sửa trong lúc đợi IPC. Ảnh estimate-en.png và estimate-vi.png cho bố cục rộng và hẹp.
- Rust mặc định trên Windows đạt 73, lỗi 0, bỏ qua 7 ca cần môi trường riêng. Kiểm thử mới đối chiếu byte trước/sau, dữ liệu trống, mô hình sai, giới hạn ngân sách và đặt chỗ đã có. Lease retry Windows đạt. npm audit 0 lỗ hổng. Cargo Audit và Deny đạt với cảnh báo field-offset 0.3.7 đã bị rút.
- NSIS chuẩn và QA khác tên sản phẩm và định danh. CRC hợp lệ, SHA-256 tệp thực thi cùng bằng `46812bbdaef96aed67f942a5f50ae5197f69ccc2c5694c6523a839c260b09668`. Hai hộp thoại ngôn ngữ vi/en đạt. Cài QA riêng và gỡ thành công, kiểm tra trước/sau bản cài hiện hữu và workspace khớp.
- Sáu bộ dữ liệu M40 sao chép riêng, mỗi bộ mở hai lần. Hai lượt ước tính cục bộ trên QA đạt. History, manual, chain, equal, filters, results khớp SQLite qua kiểm tra nguồn, toàn vẹn, khóa ngoại và SHA-256.
- Trên workspace AI cách ly, mô hình trả lời đúng tiếng Anh và tiếng Việt, 77 và 90 byte lời nhắc. Chặn mạng cloud. Lời nhắc CSV với chính sách thử 10.000 token và 0,10 USD cho đầu vào 131, trần đầu ra 512, tổng 643 và 1.155 micro-USD. Số dư dự kiến 9.357 token và 98.845 micro-USD. SQLite cùng SHA-256 trước và sau bước ước tính. Số báo giá và đặt chỗ lần lượt (0,0) trước và sau ước tính, (1,0) sau khi chủ động tạo báo giá ngoại tuyến. Xem estimate-proof.json.

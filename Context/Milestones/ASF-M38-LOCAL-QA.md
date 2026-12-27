# M38 — Kiểm thử cục bộ Studio 0.33.0-alpha

Nhánh asf-m38. Nguồn và tệp JavaScript được đối chiếu bằng source-manifest.json. Hồ sơ Testing/ASF-M38/frontend-qa và Testing/ASF-M38/release-qa. Bản thử Windows x64 ở Releases/ASF-M38/ASF-0.33.0-alpha-local.

## Kết quả trên máy

- npm test đạt sau lần sửa cuối. Kiểm tra TypeScript, cú pháp hai mô-đun JavaScript, lưu ngôn ngữ và cập nhật lại trường sau khi dữ liệu thô thay thông báo.
- Edge với IPC giả lập đạt scripts/test-dynamic-locale.py và sáu kịch bản M32–M37. Bao gồm đổi ngôn ngữ khi chờ IPC, đầu ra mô hình trùng thông báo, lỗi đã biết và lỗi lạ, báo giá JSON, từ chối gửi, tên dự án, báo cáo, tiêu đề phát hành, mã băm và đường dẫn. Khi đổi ngôn ngữ, số lần gọi IPC giữ nguyên.
- cargo test --locked --manifest-path src-tauri/Cargo.toml -j 1 -- --test-threads=1 đạt 72, lỗi 0, bỏ qua 7 ca có điều kiện. Thử lại khi khóa lease Windows đạt. Sau kiểm tra Rust, phần sửa cuối ở giao diện đã được biên dịch lại và kiểm tra trên Edge và bộ cài Windows.
- Hai bộ NSIS khác định danh sản phẩm. CRC hợp lệ. Mã SHA-256 của tệp thực thi đã cài khớp payload của hai bộ cài. Bộ cài chuẩn 4,467,201 byte, chưa ký số. SHA-256 e2d127e8e1934d087c3b315a2351b82ede9d59729673771f2b624a3955824127.
- 12 lượt mở trên sáu workspace cách ly. Tiếng Việt mặc định và English sau khi mở lại đạt. Hai lần đổi Việt/Anh trực tiếp trên dòng phát hành xác minh phiên bản đang dùng và nhãn SHA-256.
- Đối chiếu SQLite đạt 9 lượt chọn lịch sử/3 số đếm, 5 kết quả chi tiết, 17 quan sát kết quả, 11 quan sát bộ lọc, 8 cặp đầu ra. Sáu SQLite qua kiểm tra toàn vẹn, khóa ngoại và đối chiếu SHA-256. Đã gỡ bộ QA, bản hiện hữu và SQLite chính giữ nguyên.

## Lỗi đã xử lý

Khi một trường hiển thị dữ liệu thô, liên kết ngôn ngữ cũ được gỡ. M38 gắn lại dấu nhận diện khi hiển thị thông báo mới. QA ban đầu thiếu các tệp phát hành đi kèm dữ liệu mẫu. Sau khi khôi phục bản sao đầy đủ, kiểm thử Windows phát hiện tiêu đề phiên bản vẫn giữ tiếng Anh vì kiểm tra văn bản của cả hàng bao gồm các nút con. Đã gắn bản dịch riêng cho tiêu đề, kế hoạch và nút, thêm ca hồi quy, biên dịch và kiểm tra lại. Xem initial-pilot.log, pre-fix-pilot.log, pilot.log và verification.log.

## Trước khi công bố

M37 là phiên bản đã phát hành theo hồ sơ. M38 còn cần rà soát thay đổi, kiểm tra CI trên commit nguồn, đối chiếu artifact và cập nhật hồ sơ công bố. Chưa kiểm tra cloud trực tiếp, suy luận thật, nâng cấp tại chỗ và ký số. M39 dự kiến tiếp tục tài liệu, bộ cài và tương tác AI.

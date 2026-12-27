# M31 — Nghiệm thu vùng thay đổi trong Acceptance cases

**Đạt tiêu chí phát triển cục bộ Windows x64, Studio 0.26.0.** Đối chiếu ASF-M31-PLAN.md. Nhánh asf-m31, nền 393579835c23a19d2c7cf870710ec94823b07ecd (tag M30). Mã đang ở working tree. Hồ sơ QA nằm ngoài Git tại Testing/ASF-M31. SHA-256 chương trình desktop debug đã chạy là a05280d28dfdbd7cb4f4317ae4b685696779ba936cf3454e1c7f95d06bd443f0.

## Kiểm tra và kết quả

| Kiểm tra | Kết quả thực đo |
|---|---|
| npm.cmd test | TypeScript, tạo dist và kiểm tra cú pháp JS đạt. |
| cargo test --locked --manifest-path src-tauri/Cargo.toml -j 1 -- --test-threads=1 | Rust 72 đạt, 0 lỗi, 7 bỏ qua, mất 342.97 giây. Gồm xác minh tổ tiên và cô lập dự án. Sáu ca dùng mô hình riêng và một ca M8 cần môi trường biệt lập. |
| cargo build --locked --manifest-path src-tauri/Cargo.toml -j 1 | Build desktop debug đạt. Chạy studio.exe với --workspace tuyệt đối và cloud tắt. |
| Edge, IPC mô phỏng | 16 cặp chuỗi. Kiểm tra nội dung và vùng tô bằng DOM, ký tự tiếng Việt, emoji, dấu tổ hợp, xuống dòng cuối, chèn/xóa, chuỗi lặp, nhiều thay đổi, ký tự giống HTML, 16 KiB, chuyển chế độ bằng phím, stdout/stderr độc lập. Số lời gọi so sánh khi bật tắt bằng 0. Thử riêng lỗi, retry, trả lời trễ sau đổi dự án, ca trùng và chỉ khác mã thoát đều đạt. |
| Tauri trên Windows, UI Automation | Tám lượt mở, hai lần mỗi workspace. Kết quả cả hai lượt giống nhau. Kiểm tra giữ nguyên dữ liệu và cách ly dự án đạt. Đối chiếu 8 cặp luồng khác nhau ở hai chế độ với SQLite bằng script Python độc lập. |

## Hồi quy thực tế trên bốn bản sao M30

- history: 12 và 15, giá trị 1 thành 0 ở dòng 2 cột 16. Mở lại kết quả nguồn, ca cũ thiếu liên kết, chuyển dự án.
- manual: 15 và 16, giá trị 0 thành 2, ca sửa tay và một tiền nhiệm.
- chain: giữ ca 19, chọn thẳng 15 và 17, kiểm tra Earlier/Later, đóng/mở, mã thoát 0 thành 2, Unicode ở stderr, vùng rỗng, đồng thời stdout và stderr. Chuyển dự án loại cặp cũ.
- equal: 20 với 15 trùng kỳ vọng, chuyển sang 16 có khác biệt, quay về 15. Không hiển thị nút vùng trên luồng giống nhau.

Dữ liệu lấy từ Testing/ASF-M30/release-qa, đối chiếu baseline.json. Bốn SQLite giữ nguyên SHA-256 trước và sau so với bản gốc, integrity_check trả ok, foreign_key_check trả 0 hàng. Truy vấn đối chứng chỉ đọc đối chiếu cả liên kết revision. Cả bốn lần khởi động lại khớp dữ liệu đã kiểm tra.

## Bằng chứng và giới hạn

Chạy range-browser.py bằng môi trường Tools/asf-qa-venv từ repo. Xem edge.log, amount-full.png, amount-range.png, whitespace-full.png và whitespace-range.png. Đây là ảnh của frontend dùng dữ liệu mô phỏng. Bằng chứng Tauri thực nằm trong pilot.ps1, pilot-result.json, pilot.log, verify-pilot.py và verification.log. evidence.json lưu mã băm và metadata.

Lượt QA đầu chỉ tìm InvokePattern, trong khi WebView2 cung cấp TogglePattern cho nút aria-pressed. Một lần khác công cụ cố đóng danh sách đã tự đóng sau chọn. Đã cập nhật pilot để đợi cặp mới và danh sách thật sự thu gọn rồi chạy lại cả tám lượt. Trình đọc UIA nối các nút văn bản bằng LF. Bộ kiểm chứng so chính xác từng đoạn và dấu phân cách do trình đọc thêm, đồng thời đối chiếu riêng văn bản gọn. Khôi phục toàn văn được kiểm tra trên desktop và DOM. Xem các log attempt-*.

Đợt này giới hạn ở ứng dụng cục bộ. Chưa chạy CI từ xa, bộ cài M31, mô hình thật hoặc cloud trực tiếp. M30 là mốc đã công bố.

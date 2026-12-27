# M32 — Xem ngữ cảnh và định vị vùng thay đổi

## Phạm vi
Studio 0.27.0 trên nhánh asf-m32 từ tag asf-m31-v0.26.0. Bổ sung chức năng đọc expectation của ca đã lưu, dùng chuỗi do IPC hiện có cung cấp.

## Tiêu chí
- Hai phía hiện tọa độ dòng:cột bắt đầu và kết thúc loại trừ theo Unicode scalar, bắt đầu từ 1. LF chuyển dòng; vùng rỗng có hai tọa độ trùng nhau.
- Mỗi luồng có ba chế độ full, changed range và surrounding context. Context giữ toàn bộ vùng đổi và tối đa 80 ký tự chung mỗi bên, đánh dấu phần lược bỏ. Có thể trở lại full từ hai chế độ. Luồng khác độc lập, cặp mới trở về full.
- Dữ liệu HTML chỉ dưới dạng văn bản, Unicode và khoảng trắng giữ chính xác. Lỗi IPC giữ cặp, chuyển dự án loại thông tin cũ. Luồng giống nhau hoặc chỉ đổi exit không có điều khiển.
- npm test, 17 cặp Edge với fixture IPC, Rust mặc định và desktop local. Đối chiếu native với bản sao cơ sở SQLite M31; kiểm tra SHA-256, integrity và foreign keys. Ghi nhận từng môi trường kiểm chứng.
- Phát hành bộ cài và CI từ xa là bước riêng.

## Hồi quy phát sinh
Lượt Rust đầu ghi nhận WinError 5 ở os.replace ghi lease sandbox, ca chạy riêng đạt. Bổ sung thử lại có giới hạn 500 ms cho WinError 5/32/33; nếu quá giới hạn giữ lỗi và tệp lease hoàn chỉnh trước đó. Kiểm tra Windows thực với handle giữ tệp, rồi chạy lại Rust và build/desktop.

## Điều kiện phát hành

CI Windows và dependency trên mã nguồn, npm/Edge/Rust mặc định, build NSIS Windows x64, kiểm tra chữ ký và hash. Gói QA tách tên/định danh, payload trùng bộ chuẩn, cài/mở hai lần trên bốn workspace, gỡ và xác minh lại bản cài và SQLite gốc. Tải public assets và đối chiếu SHA-256; cập nhật manifest và bàn giao.

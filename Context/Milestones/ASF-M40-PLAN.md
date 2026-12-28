# M40 — Xem trước tác vụ AI và tuyến xử lý

Studio 0.35.0-alpha Windows x64. Sau M39, người dùng có thể kiểm tra lời nhắc chính xác trước khi yêu cầu mô hình chạy, kể cả tác vụ cục bộ.

## Phạm vi

- Thêm nút Xem trước tác vụ, hiển thị prompt đã tổng hợp nguyên văn, số byte UTF-8 và tuyến đề xuất cùng lý do. Cả Việt/Anh. Hỗ trợ General, workflow, metadata dự án và ba lựa chọn ngôn ngữ trả lời.
- Dùng chung cách thu thập dữ liệu và chuẩn bị prompt giữa xem trước và Run task. Xem trước chỉ gọi workflow_guidance và route_task, không infer, quote, send hoặc ghi ngân sách. Cho phép chạy trực tiếp như trước.
- Kết quả xem trước bị xóa khi prompt, context, workflow, complexity, ngôn ngữ phản hồi hoặc giao diện đổi; kết quả đang chờ bị loại nếu dữ liệu không còn khớp. Lỗi hiển thị rõ và cho thử lại. Run task chốt toàn bộ snapshot trước khi chờ IPC, hiển thị prompt thực sự được định tuyến cùng số byte/route. Lượt đang chạy dùng snapshot riêng dù draft được sửa. Snapshot cloud provider/model và quyền ban đầu không thể bị mở rộng trong lúc chờ; người dùng vẫn phải xác nhận nội dung thực tế trước khi gửi.
- Không thay schema, IPC hoặc quy tắc định tuyến/ngân sách. Không lưu prompt xem trước vào workspace. UI giữ raw prompt, cả Unicode và ký tự đặc biệt.

## Tiêu chí nghiệm thu

- npm test và Edge M40: General/workflow, context, VI/EN, byte, raw Unicode, không gọi quote/send/infer khi xem trước, stale trong và sau IPC, lỗi/retry, run/preview cùng payload, routing và xác nhận cloud bằng IPC giả lập.
- Hồi quy Edge M32–M39, Rust mặc định, npm audit, Cargo Audit, Cargo Deny, CI Windows và bảo mật.
- NSIS chuẩn và QA cùng payload; chọn hai ngôn ngữ, cài/gỡ QA riêng, sáu fixture acceptance M39 trên bản sao mới và đối chiếu SHA-256 SQLite. Native preview thực tế và AI local VI/EN trên workspace QA. Kiểm tra phiên bản, checksum, tag, hai tệp công khai và hồ sơ bàn giao trước khi công bố.

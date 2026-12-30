# Các quyết định kỹ thuật đã quan sát

## Prompt Studio 0.42.3

Keep the complete brief and the data permission boundary even on simple extraction. Do not infer the answer from field position. Compare the cost of repairs and failed attempts as well as first input. [0.42.3](Milestones/PROMPT-STUDIO-0423-ACCEPTANCE.md).

## Prompt Studio 0.42.2

Keep status requests in their original evidence order. Align separate named sources only for clear pairs. Measure all attempts and report new cases separately from development cases. [0.42.2](Milestones/PROMPT-STUDIO-0422-ACCEPTANCE.md).

## Prompt Studio 0.42.1

Treat claimed test execution separately from outcome. A smoke test cannot certify the interactive GUI. An external answer cannot authorize or verify itself. Hold the verdict pending on conflicting claims and let the reviewer request a correction. Count every model attempt in token comparisons.

Prefer explicit project history selection and exact field matching. Preserve original brief and full pinned evidence. Track failures and repairs in total tokens and keep historic form time distinct from current paired effort.

## Update 3 — long-session evaluation

Preserve critical historical evidence by explicit user pins. Require completed status and cap the number of pins; keep the underlying project vault compatible. Outcome and effort evaluation use paired tasks and independent review; machine latency does not measure user effort.


## Prompt Studio 0.41.0

Keep manual saved-record v1 and installed bundle identifier; store named projects in a separate local vault. Guard against concurrent changes and quota failures; keep checkpoint history explicitly bounded.


## Đổi tên sản phẩm

Chủ dự án duyệt tên Prompt Studio và Update 1 (0.40.0). Tên hiển thị, gói cài, metadata và tài liệu hiện hành chuyển sang Prompt Studio. Các định danh lưu trữ và hồ sơ nghiệm thu lịch sử giữ tương thích.


## ASF-FOCUS-002
Focus is the primary Studio interface. Keep one record across views, use explicit save/restore, retain version-1 compatibility and keep old auxiliary panels accessible from Tools. Existing M43 functionality is preserved in the published source baseline. Version 0.39.0 identifies the prompt-first update.
- Local-first qua Qwen/llama.cpp, cloud cần xác nhận và ngân sách; không yêu cầu API trả phí để chạy hồi quy.
- Giới hạn profile/hợp đồng có cấu trúc và validator riêng; AppContainer và Job Object cho mã sinh.
- Workspace dữ liệu tách khỏi installer; kiểm thử cài đặt dùng QA product riêng.
- Chỉ thay đổi active release khi qualification và acceptance gate đạt; lưu lịch sử bất biến, case sửa thành bản mới.
- Gói bàn giao xác minh SHA-256 dựa trên mã tham chiếu từ nguồn tin cậy.
- M29 dùng liên kết revision có ghi nhận, không suy đoán lịch sử cũ; giữ bên After cố định.
- Tiếp quản dự án dựa trên file, Git và bằng chứng thay vì phụ thuộc bộ nhớ tài khoản. Trạng thái tự sinh và ghi chú phiên phát triển là hai nguồn bổ sung.

- M29: SQLite bundled được nâng để xử lý RUSTSEC-2026-0459; giữ các phép chuyển u64 có kiểm tra lỗi của ledger qua feature fallible_uint. CI và test runtime là bằng chứng, không đổi schema để nâng thư viện.

M30: giữ cố định ca đang xem và chỉ liệt kê các liên kết tiền nhiệm giảm dần. Dùng chung vị trí cho danh sách, Earlier và Later để cặp hiển thị và lựa chọn luôn khớp sau khi xử lý. Chỉ hiện danh sách khi có ít nhất hai lựa chọn.

M31: Chọn một vùng liên tục cho mỗi luồng khác nhau để người kiểm tra đọc được cả phần giữa hai điểm sửa. Ưu tiên tiền tố ở chuỗi lặp. Dùng cùng đơn vị Unicode scalar như Rust, một emoji đơn đếm một và dấu tổ hợp đếm riêng. Giữ nguyên từng LF và CR đã lưu. Xem gọn dùng chuỗi JSON có ngoặc kép và mã \u0020 cho từng dấu cách. Phía rỗng ghi rõ không có chữ trong vùng. DOM hiển thị qua textContent, không nội suy HTML. Không ghi tùy chọn hiển thị vào workspace.

M32: tọa độ bắt đầu từ 1, kết thúc loại trừ; một LF tăng dòng, Unicode scalar tăng cột. Context giữ nguyên toàn bộ vùng thay đổi và cắt riêng phần chung hai bên ở 80 ký tự; dấu lược bỏ không thuộc dữ liệu đã lưu.

M32: Windows có thể trả lỗi 5, 32 hoặc 33 khi lease đang được đọc. Tiếp tục dùng atomic replace; giới hạn retry ở 500 ms và chỉ áp dụng lỗi Win32 tương ứng. Ghi nhận lỗi hết giới hạn và dọn tệp tạm.

M33: truy vấn tên dùng NFC, lowercase và contains; số hoặc #số là ID chính xác. Trạng thái và profile kết hợp AND. Chỉ ẩn row theo bộ lọc, giữ dữ liệu revision và draft trong phiên. Profile options chỉ lấy từ AcceptanceHistory hiện tại.

M34: dùng suite ID lớn nhất trong toàn bộ lịch sử để chọn kết quả đã ghi, kể cả Pending/Skipped/Interrupted; không suy diễn từ trạng thái suite chung hoặc ca tổ tiên. UI ghi rõ Latest suite result và No suite result recorded. Group status/profile/result kết hợp AND.

M35: truy vấn chính xác suite/case đã hiển thị; status có thể tiến triển nếu pending, mở lại lấy trạng thái mới. Chỉ chuẩn hóa actual để tính first difference; UI giữ raw, phân biệt empty và Not recorded. Không tạo liên kết revision từ kết quả suite.

M36: chỉ liệt kê source có liên kết hợp lệ, bỏ preview sai phạm vi. History fetch riêng metadata; chọn result mới bằng exact suite. Lỗi truy vấn giữ pair và selection. Refresh history giữ suite đang xem, cập nhật actual khi metadata selected thay đổi. Đóng/mở trở lại latest của card.

M37: mặc định vi, English tùy chọn; locale được lưu riêng theo WebView. Khóa tiếng Anh làm fallback; M38 mở rộng thông báo động/lỗi, M39 tài liệu, bộ cài và tương tác AI.

M38 — Chỉ dịch lý do và lỗi có thông điệp đã biết ở vị trí trạng thái. Giữ bản gốc của JSON, bằng chứng, đầu ra mô hình, mã băm và tên do người dùng nhập. Đổi ngôn ngữ chỉ cập nhật các trường trên màn hình. Gọi lại IPC cần thao tác riêng của người dùng.

M39: Nhãn bước dùng bản dịch, định danh và skill gốc giữ nguyên. Gợi ý chỉ dịch đến khi người dùng sửa; lựa chọn ngôn ngữ trả lời độc lập giao diện. Khi chạy, chốt ngôn ngữ và nội dung theo lần gọi; xác nhận dùng nguyên prompt đã tính byte UTF-8.

M40: Nội dung preview được hiển thị nguyên văn qua textarea readonly; số byte tính trên UTF-8 của toàn prompt. Người dùng có thể chạy trực tiếp, không cần bắt buộc preview. Khi chỉnh đầu vào, preview cũ bị loại. Run giữ snapshot riêng, xác nhận cloud theo payload thực tế; quyền được chọn sau thời điểm bắt đầu không mở rộng lượt chạy.

M41: Ước tính đọc chính sách đã lưu và số dư tại thời điểm kiểm tra, dùng cùng quy tắc làm tròn như báo giá. Báo giá ngoại tuyến và đặt chỗ vẫn cần thao tác riêng. Giao diện loại bỏ kết quả khi đầu vào liên quan đổi hoặc chính sách được lưu, kể cả phản hồi về muộn.

M42: số lượt gồm lượt đang xem, dùng cùng prompt, mô hình, đơn giá và giới hạn đầu ra. Dự tính UI không đặt chỗ hay gửi API.

M43: chi tiết hạch toán giữ provider/model thô, hiển thị null riêng với 0. Chi phí nhà cung cấp vượt số nguyên an toàn hiển thị trạng thái giới hạn. Chọn và đổi locale không gọi IPC.

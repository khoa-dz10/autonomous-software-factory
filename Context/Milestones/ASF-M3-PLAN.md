# ASF-M3 — Engine đa loại và cô lập thực thi Windows

M3 mở rộng Engine tích hợp của M2 thành một workflow có nhiều profile CLI. Calculator, converter nhiệt độ và xử lý văn bản sử dụng chung quá trình sinh mã qua AI cục bộ, xác thực profile, kiểm thử, sửa lỗi, lưu kiến thức và đóng gói. Mã sinh chạy trong AppContainer Windows không có capability mạng, bên cạnh Job Object, timeout và AST gate.

| Phân hệ | Điều kiện nghiệm thu M3 |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Registry ba profile, lưu profile và lịch sử run trong SQLite, tương thích dữ liệu M2. |
| [ASF-AI](#private-session-reference-omitted) | Mô hình local sinh mã thật cho hai profile mới, prompt và sửa lỗi bám hợp đồng profile. |
| [ASF-ENG](#private-session-reference-omitted) | Một Engine chung tạo ba loại sản phẩm và kiểm thử theo profile. |
| [ASF-SEC](#private-session-reference-omitted) | Thực thi mã sinh trong Windows AppContainer không cấp quyền mạng hoặc tạo tiến trình con. Kiểm chứng token, đọc/ghi tệp riêng bên ngoài bị từ chối, loopback và tạo tiến trình bị chặn. Không có fallback thực thi ngoài sandbox. |
| [ASF-QA](#private-session-reference-omitted) | Test hợp đồng từng profile, sửa lỗi thật, giữ kết quả cũ, test hồi quy M2 và các đầu ra nguy hiểm. |
| [ASF-KM](#private-session-reference-omitted) | Truy xuất và lưu bài học theo từng profile, không trộn profile, xác nhận SQLite integrity. |
| [ASF-UI](#private-session-reference-omitted) | Chọn nhiều profile từ giao diện Tauri, hiển thị trạng thái đúng profile, chạy và khôi phục lịch sử sau restart. |
| [ASF-REL](#private-session-reference-omitted) | Gói .pyz cho các profile, kiểm thử độc lập gói và lưu hash, build Tauri offline. |

M3 kiểm chứng nhiều loại ứng dụng CLI với hợp đồng rõ ràng và AppContainer Windows. Khả năng tự tạo mọi loại ứng dụng, API trả phí và giới hạn tiền cloud nằm ngoài mốc này. Không tải thêm mô hình, không dùng API trả phí.

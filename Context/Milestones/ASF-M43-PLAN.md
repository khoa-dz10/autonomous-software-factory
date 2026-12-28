# M43 — Chi tiết lịch sử hạch toán cloud

Studio 0.38.0-alpha Windows x64. Từ lịch sử hạch toán 20 khoản giữ gần nhất, chọn báo giá để đối chiếu token/USD đã tạm giữ với số đã hạch toán, token đầu vào/đầu ra/tổng và chi phí nhà cung cấp nếu đã ghi nhận. Hiện thời điểm tạo UTC, provider/model và trạng thái. Dữ liệu null hiển thị chưa ghi nhận, số 0 giữ đúng giá trị. Nếu chi phí báo cáo vượt miền số nguyên an toàn của JavaScript, hiển thị trạng thái ngoài giới hạn hiển thị chính xác thay vì làm tròn. Tiếng Việt/English.

Tận dụng các trường của cloud_budget_state đã có. Chọn mục và đổi ngôn ngữ chỉ xử lý UI; nút làm mới gọi cùng IPC, giữ mục còn tồn tại, bỏ lựa chọn nếu mục không còn trong 20 dòng. Loại kết quả làm mới cũ, báo lỗi và cho thử lại. Không thay schema, quyền cloud, quote/reservation hoặc settlement. Không tự gửi API hay mô hình.

Nghiệm thu triển khai: npm test, Playwright mock với dữ liệu cũ/trống, nhiều trạng thái, trường null/0, đổi ngôn ngữ, làm mới và lỗi/thử lại, giữ lựa chọn và loại lựa chọn không còn. Rust mặc định và QA Windows trên bản cài riêng trước phát hành alpha. API trả phí không cần thực hiện.

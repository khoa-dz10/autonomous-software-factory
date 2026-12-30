# Prompt Studio 0.42.4 — ứng viên cải thiện trải nghiệm

Một người dùng yêu cầu trợ giúp trực tiếp khi thực hiện bài thử soạn prompt bàn giao QA. Phiên do AI điều khiển máy được lưu riêng. Đây là phản hồi định tính về độ dễ sử dụng; chưa phải phép đo công sức người dùng.

- Giao diện tiếng Việt và tiếng Anh hướng dẫn theo trạng thái thực tế: dán đề và dữ kiện, tạo prompt, sao chép vào AI, dán kết quả và sửa. Đặt nút sửa cạnh nhận xét, không yêu cầu chọn kết luận trước khi tạo prompt sửa theo nhận xét.
- Khi yêu cầu bảng QA trích dẫn các tài liệu có mã, tạo khung ba cột với mô tả, trạng thái và tài liệu, tách giới hạn và kiểm chứng đề xuất. Kiểm tra trạng thái theo mã nguồn đã cung cấp, tên phép kiểm và tài liệu. Không coi kết quả AI là bằng chứng gốc.
- Prompt sửa giữ nhận xét của người dùng. Với bảng đã có đầy đủ dữ kiện trong prompt gốc, yêu cầu tạo lại từ nguồn để giảm việc lặp lại bảng sai.

## Kết quả quan sát

- npm test đạt, bao gồm kiểm định bảng có mã nguồn và sửa theo nhận xét. Edge regression 7/7, gồm luồng dành cho người mới và thay đổi ngôn ngữ. 29/29 prompt từ hồ sơ đánh giá trước khớp từng ký tự, do đó kết quả inference lịch sử vẫn có thể dùng để đối chiếu đúng các prompt đó; không phải lượt inference mới của 0.42.4.
- Bài QA bàn giao tiếng Việt, Qwen3 1.7B cục bộ, temperature 0, seed 42, bốn luồng, context 2048, 500 token sinh tối đa. Bản 0.42.3 không đạt, 324+122 token lượt đầu, 570+130 lượt sửa. Ứng viên 0.42.4: lượt đầu 564+190 token, cả ba trạng thái và dẫn nguồn đúng, giữ giới hạn triển khai, nhưng nhiều phần còn tiếng Anh và kiểm chứng chưa sát yêu cầu. Một lượt sửa theo feedback 677+177 token bảo toàn trạng thái nhưng vẫn còn tiếng Anh và đưa giới hạn vào bảng, không đạt đủ tiêu chí. Tổng 1.608 token ước tính cho hai lượt; không có kết quả được nghiệm thu nên token trên kết quả đạt không xác định. Các lượt thử phát triển khác lưu riêng, không đưa vào thống kê cặp người dùng. Không gọi API trả phí.

## Điều kiện phát hành

Ứng viên còn phải đối chiếu bộ cài Windows cuối cùng và CI đúng commit. Bài thử thực tế với người dùng chưa đạt đủ điều kiện đo cặp; chưa có đánh giá độc lập ẩn nhánh. Cần đo trên người tham gia thực sự và một người chấm khác trước khi công bố chính thức. Không suy diễn hiệu quả từ phiên AI điều khiển máy hoặc coi phản hồi mô hình là bằng chứng độc lập.

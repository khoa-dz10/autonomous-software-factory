# Prompt Studio 0.42.2 · Đánh giá trước phát hành

Ứng viên Windows cục bộ. Hạng mục đang chờ gồm đo người dùng theo cặp, nhận xét độc lập, đối chiếu bằng chứng và kiểm tra bắt buộc trên PR. Chưa đủ căn cứ công bố chính thức.

## Đo token trên hồ sơ dự án

Mỗi nhiệm vụ yêu cầu phục hồi hai trường JSON từ dữ liệu đã rút gọn. Hai cách dùng cùng yêu cầu, bằng chứng, quyền và tiêu chí. Đối chứng soạn thường đã bỏ lịch sử thừa. Studio dùng quyết định cùng bằng chứng ghim, khôi phục 12 lần qua JSON trước khi soạn. Lượt đầu và lượt cuối dùng cùng luật về tên, giá trị, kiểu, khóa trùng và khóa thừa. Mỗi ca được sửa tối đa một lượt. Ca trượt vẫn tính đủ token. Cộng token đầu vào và token sinh từ log sampler, sau đó chia cho tổng kết quả đạt. Không có lượt gọi API tính phí.

| Nhóm | Cách soạn | Đạt đầu và cuối | Sửa | Tổng token | Token / kết quả đạt |
|---|---|---:|---:|---:|---:|
| 18 ca đã dùng để phát triển | Soạn thường | 10/18 | 8 | 4.047 | 404,7 |
| 18 ca đã dùng để phát triển | 0.42.1 đã đo | 13/18 | 5 | 4.304 | 331,1 |
| 18 ca đã dùng để phát triển | 0.42.2 | 17/18 | 1 | 3.066 | 180,4 |
| 8 ca bổ sung | Soạn thường | 3/8 | 5 | 2.585 | 861,7 |
| 8 ca bổ sung | 0.42.2 | 7/8 | 1 | 1.542 | 220,3 |
| Cả 26 ca | Soạn thường | 13/26 | 13 | 6.632 | 510,2 |
| Cả 26 ca | 0.42.2 | 24/26 | 2 | 4.608 | 192,0 |

Studio dùng 3.787 token đầu vào lượt đầu, so với 2.884 của đối chứng. Các lượt sửa giảm từ 13 xuống 2, giúp giảm 30,5% tổng token và giảm 62,4% token trên mỗi kết quả đạt. Studio trả đúng 49/52 trường, đối chứng đúng 32/52. Riêng tiếng Việt đạt 10/10 và 6/10. Trên 18 bài cũ, tổng token thấp hơn 28,8% so với 0.42.1 và token trên mỗi kết quả đạt giảm 45,5%. Tỷ lệ này chỉ áp dụng cho mẫu đã thử. Không quy đổi thời gian máy thành công sức, tiền điện hoặc chi phí người dùng.

## Kiểm tra thêm ở ba lĩnh vực

Ba ca tổng hợp tách riêng gồm giáo dục, vận hành và nghiên cứu. Cả hai nhánh đạt 3/3 ngay lần đầu. Studio dùng 573 token, đối chứng dùng 408 token. Khi hai bên đều đã có đủ dữ kiện và cùng đạt ngay, chi phí bổ sung để nêu nguồn và quyền làm tăng 165 token. Nhóm này không cộng vào 26 nhiệm vụ từ hồ sơ dự án.

## Nguồn và lỗi còn gặp

Hồ sơ PhotoLook, biên bản QA phần mềm, kiểm kê tài liệu kỹ thuật và nâng cấp Windows đã được trích thành đề. Tám ca bổ sung dựa vào biên bản ảnh V49, hồ sơ nghiệm thu Studio 0.40.0 và 0.41.0, giới hạn lưu dự án và kiểm tra SQLite sau nâng cấp. Một số bài dùng chung nguồn và có nội dung tương tự. Mẫu bổ sung được xác định trước khi chạy, đã xem kết quả trong quá trình kiểm tra. Đây là phép thử bàn giao trên hồ sơ, với lịch sử trung gian mô phỏng. Không suy rộng sang tỷ lệ hoàn thành trọn dự án.

Đã sửa bốn lỗi bàn giao cũ liên quan đến tuyến xuất, thời gian, bộ nhớ và cấu trúc tài liệu. Mô hình còn lấy số ca Rust thất bại làm số ca đạt và đảo số bài kiểm tra trình duyệt với số bài kiểm tra đơn vị. Cả hai đều trượt sau một lần sửa. Các yêu cầu trạng thái GUI và thử tải được đối chiếu riêng. Trong thử nghiệm phát triển, mô hình từng đổi trạng thái GUI chưa thử thành chưa xác minh. Bản cuối giữ cách ghi trạng thái và thứ tự nguồn gốc khi yêu cầu nêu trạng thái. Hai bài bị tác động đã chạy lại cả hai phương pháp, cả hai kết quả Studio đạt ngay. Không dùng điểm cao nhất giữa các phiên bản để chọn kết quả.

## Tái lập

Qwen3 1.7B cục bộ, llama.cpp, seed 42, nhiệt độ 0, bốn luồng, 2.048 token ngữ cảnh và tối đa 100 token sinh. Đã thử nhiều cách diễn đạt ngắn trên năm ca cũ. Lượt đo chính chạy 26 cặp, sau đó chạy lại hai cặp trạng thái. Đối chiếu từng prompt của bản cuối với log suy luận và giao diện Edge 26/26. Trình chấm tự động thứ hai đọc phản hồi đã ẩn nhánh rồi mới nối lại nhãn. Bảng tính dùng 52 phản hồi cuối cùng và tính cả 15 lượt sửa trong 67 lượt suy luận. Các phép dò ban đầu, lượt đã thay thế và kiểm tra phụ nằm ngoài chi phí sử dụng thử nghiệm đã ghép cặp.

Hồ sơ gốc, khóa giải mã và phản hồi ở ngoài Git. Dùng session-benchmark.py với --pin-evidence --pins-only --focused-ordinary và bộ ca cục bộ. Đối chiếu bằng verify_session_results.py. Bộ kiểm tra soạn prompt, quyền truy cập, kiểm tra phản hồi sai bằng chứng, yêu cầu sửa, bàn giao và khôi phục nằm trong npm test và bài thử Edge. Kiểm tra liên kết lịch sử, bằng chứng dài, giới hạn ghim và tách dự án nằm trong session-render.mjs.

## Đối chiếu Hiến pháp v1

| Nhóm | Bằng chứng | Trạng thái |
|---|---|---|
| Ý tưởng và nhiệm vụ | Tách mục tiêu, câu hỏi bổ sung, kế hoạch có tiêu chí, prompt tổng và nhiệm vụ, quyền của AI đích | Đạt trên bộ kiểm tra giao diện và luồng soạn |
| Xuất và tiếp nhận | Sao chép, JSON, dán phản hồi, đánh giá, sửa, tiếp tục, quyền duyệt của người dùng | Đã thử trên các định dạng hỗ trợ |
| Lưu và bàn giao | Hai dự án độc lập, ghim, mốc khôi phục, đổi ngôn ngữ và trợ giúp | Đã thử trong Edge và phép đo phiên |
| Đa lĩnh vực và quyền | 26 bài hồ sơ, ba ca tổng hợp, mô hình cục bộ, không cần API trả phí, Hiến pháp và giới hạn hướng sản phẩm | Đạt kiểm tra tự động đã nêu |
| Chi phí và chất lượng | Đếm cả lỗi và sửa, so khớp chính xác hai trường | Còn hai ca sai số lượng |
| Công sức và khả năng dùng thực tế | Đo theo cặp, mã xác nhận công việc, đánh giá độc lập | Chờ người dùng và người chấm |

## Đo người dùng và chấm độc lập

Chưa có phiếu người dùng hoặc phiếu chấm độc lập cho 0.42.2. Người tham gia và người chấm sử dụng hai mã riêng. Mỗi người thử thực hiện hai việc tương đương, tối đa một lượt sửa. Tách thời gian chuẩn bị, tổng thời gian thao tác và chờ mô hình. Ghi cả nhiệm vụ dừng. Người chấm đọc 52 mục đã đảo thứ tự, đối chiếu cả đầu ra ban đầu và cuối, ghi lý do. Kiểm tra biên bản theo mã bằng chứng và đối chiếu đánh giá trước khi kết luận. Chương trình score_session_study.py chỉ tổng hợp sau khi nhận đủ phiếu. Thử xuất biểu mẫu bằng dữ liệu kỹ thuật đã được loại khỏi số liệu.

## Kiểm tra kỹ thuật trên Windows x64

Đã chạy npm test, 13 bài quy trình và Hiến pháp, 7 bài benchmark và 6 bài Edge. Rust mặc định đạt 75, trượt 0, bỏ qua 7 bài cần môi trường chuyên biệt. Đã xác nhận 26/26 prompt trên giao diện khớp từng ký tự, cả trước và sau khi tạo gói. Không phát hiện lỗi khi chấm lại phản hồi ẩn tên nhánh. Hai biểu mẫu xuất được JSON trong bài thử kỹ thuật tách biệt. Bộ chấm từ chối phiếu thiếu bản ghi.

Đã dựng NSIS x64 cục bộ. Chạy chương trình 0.42.2 trong WebView2 với thư mục hồ sơ riêng, đối chiếu hai lần mở, thao tác dự án, trợ giúp và tiếng Việt. Dùng hồ sơ thử khác chạy 0.42.1 rồi chuyển qua chương trình 0.42.2, khớp cả ba dự án về mã, tên, tóm tắt, quyết định, bước và mốc lưu. Chưa kiểm thử nâng cấp qua NSIS trên hồ sơ đang sử dụng. Gói và chương trình đều chưa ký số.

- Prompt Studio_0.42.2_x64-setup.exe · SHA-256 `5a9c021f1078da1a9d9027e6bc7531990ac30e721082820886df4f76409459ba`
- studio.exe · SHA-256 `a997cdf2a25784d0cfcac83ca548fc088d164c4fed748122f6ea8f63242a946b`

## Điều kiện công bố

Cần đối chiếu người thật trên ứng viên, phẩm chất câu trả lời và các ca chưa đạt, kiểm tra gói Windows, bảo toàn dữ liệu, xác minh CI của đúng PR, sau đó mới công bố và xác minh tài sản tải lại. Giữ nguyên Hiến pháp và phần công việc M44 đã đóng băng.

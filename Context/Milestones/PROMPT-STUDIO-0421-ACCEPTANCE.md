# Prompt Studio 0.42.1 — kiểm chứng trước phát hành

## Kết quả chính

Ở 18 nhiệm vụ bàn giao có nguồn đối chiếu, bản 0.42.1 đạt ngay 13 nhiệm vụ (72,2%). Bản 0.42.0 trước tối ưu đạt ngay 10 và đạt 12 sau khi sửa. Prompt thường đạt 10. Studio giảm 36,1% token ước lượng trên một kết quả đạt so với ứng viên 0.42.0 trước tối ưu, giảm 18,2% so với prompt thường trên cùng bộ nhiệm vụ. Không có lệnh gọi API trả phí.

| Phép đo | Thường | 0.42.0 trước tối ưu | 0.42.1 |
|---|---:|---:|---:|
| Đạt lượt đầu | 10/18 | 10/18 | 13/18 |
| Đạt sau tối đa một lượt sửa | 10/18 | 12/18 | 13/18 |
| Trường đúng kiểu và giá trị cuối | 24/36 | 26/36 | 29/36 |
| Lượt sửa | 8 | 8 | 5 |
| Đầu vào lượt đầu | 1.945 | 3.539 | 2.596 |
| Tổng token bao gồm ca trượt và lượt sửa | 4.047 | 6.215 | 4.304 |
| Token ước lượng mỗi kết quả đạt | 404,7 | 517,9 | 331,1 |
| Có dữ kiện cũ đã ghim và quyết định | 18/18 | 18/18 | 18/18 |
| Sáu trường hợp bổ sung đạt cuối | 4/6 | 6/6 | 6/6 |
| Công sức người dùng trên ứng viên | Chưa đo | Chưa đo | Chưa đo |

Tổng lượng token của Studio vẫn cao hơn cách thường 257 token (+6,4%). Mẫu so sánh đo hiệu suất trên mỗi kết quả đủ điều kiện. Trong 12 ca đã dùng để phát triển, Studio đạt 7/12 và dùng 484,0 token trên một kết quả đạt, đối chứng đạt 6/12 và dùng 482,7. Trên 6 ca bổ sung, Studio đạt 6/6 với 152,7 token trên kết quả đạt, đối chứng đạt 4/6 với 287,8. Cả hai phiên bản Studio đều đạt 6/6 ở nhóm bổ sung. Các ca tiếng Việt đạt 3/6 với Studio và 4/6 với cách thường. Cần mở rộng khả năng gán đúng giá trị cho từng trường tiếng Việt.

## Phạm vi và tiêu chí

- 12 bài bàn giao rút từ hồ sơ kiểm tra trước đây và 6 bài bổ sung trước lần so sánh cuối. Gồm QA ảnh, bảng và tệp nhúng trong báo cáo kỹ thuật, định dạng tài liệu và mô hình, hiệu năng xuất ảnh và bộ nhớ, phiên bản đã cài, dữ liệu được giữ qua nâng cấp, kết quả kiểm thử phần mềm. Đã đối chiếu thêm với hồ sơ ảnh V43/V44/V51 và hồ sơ nâng cấp, nhật ký Rust của bản 0.40.0. Tệp số liệu nguồn lưu riêng. Dữ liệu rút gọn được chuyển thành yêu cầu bàn giao có đầu ra JSON, 12 chu kỳ lưu và khôi phục cục bộ mỗi trường hợp. Đây là phép đo trên hồ sơ thực tế với các phiên mô phỏng. Chưa đo tốc độ hoàn thành toàn bộ dự án của người dùng.
- Cùng dữ kiện liên quan, dùng mô hình cục bộ Qwen3 1.7B, 4 luồng, nhiệt độ 0, seed 42, cửa sổ 2048, tối đa 100 token sinh mỗi lượt và một lượt sửa. Tên nhánh ordinary và studio được luân phiên. Đối chứng soạn tay đã lược bước trung gian. Studio ghim biên bản bước đầu, chỉ chọn lịch sử ghim. Tiêu chuẩn cứng là JSON chính xác, trường đúng tên, kiểu và giá trị, không thêm khóa. Ghi cả lỗi, lượt sửa và kết quả trượt. Đo token theo nhật ký sampler của llama.cpp. Ở phép so sánh với quyết định phát hành, chi phí là token ước lượng và lượt sửa. Chi phí điện và công sức người dùng chưa xác định.
- Đã khớp mã băm mô hình, chương trình và hai module tạo prompt. Kết xuất lại 18 prompt trùng với bản đã chạy. Phiên cũ được phát lại riêng từ module sao lưu. Xác minh bằng một trình chấm JSON thứ hai, chấm trước khi nối lại tên nhánh, đối chiếu raw output, khóa trùng, số lượt và tổng token. Kiểm tra tự động khớp 36 bản ghi, chưa có phán quyết của người chấm độc lập.
- Các vòng thử dùng ba ca tổng hợp trong 15 nhiệm vụ phát triển được lưu riêng. Cấu hình ghim kèm lịch sử đạt 10/15 và 422,5 token mỗi kết quả đạt. Cấu hình rút gọn trung gian đạt 8/15 và 562,5 token mỗi kết quả đạt. Chọn prompt nén chuyên cho yêu cầu JSON có hợp đồng rõ và giữ nguyên nguồn, tiêu chí, quyền. Sáu ca mới có sẵn trước khi chạy vòng 18. Không suy rộng tỷ lệ này cho tác vụ viết tự do, mô hình khác hay toàn bộ công việc thực tế.

## Bằng chứng kiểm thử

Ba nhiệm vụ có trạng thái đã thử và chưa thử. Cả ba phản hồi Studio đầu tiên đều giữ đúng từng trạng thái, gồm GUI tương tác, tải kéo dài và smoke. Ứng dụng từ chối cả hai câu trả lời sai còn lưu từ 0.42.0 và cả 24 biến thể gán sai trạng thái. Cổng áp dụng cho các mẫu trạng thái Anh, Việt, JSON và văn bản được hỗ trợ. Dữ kiện đối chiếu lấy từ quyết định của dự án và bằng chứng bước đã đạt. Phản hồi AI, yêu cầu mong muốn và thao tác chấm đạt thủ công không tự chứng minh đã chạy thử. Bằng chứng trùng mục có thể mâu thuẫn, khi đó cần người kiểm tra phân giải. Không khẳng định ứng dụng đã thực hiện kiểm thử bên ngoài. Người nghiệm thu vẫn phải kiểm tra nguồn.

UI đã kiểm tra cả thao tác dán kết quả sai, chọn nghiệm thu, chuyển ngôn ngữ, thay đổi nguồn, khôi phục phiên, chặn tiếp tục theo đáp án sai và cho sửa. Kiểm tra dựng lại prompt bằng giao diện Edge cho 18/18 nhiệm vụ trùng từng ký tự với dữ liệu thử. Bản ghi gốc giữ nguyên. Khi có mâu thuẫn, prompt sửa nhắc đối chiếu từng hạng mục với hồ sơ và bỏ câu trả lời chưa có bằng chứng để tránh lặp lại dữ kiện sai.

## Kết quả chưa đạt

Năm ca còn lỗi khi chấm nghiêm ngặt. Năm mục trượt gồm tuyến xuất ảnh, thời gian xuất theo định dạng, RAM theo định dạng, thống kê tài liệu chi tiết và số kiểm thử Rust đã đạt. Mọi ca này đều tính trượt. Không suy ra trạng thái đã kiểm thử từ số lượng hạng mục được khai báo.

## Kiểm tra kỹ thuật và điều kiện công bố

Đã chạy npm test, Edge 6/6 và kiểm tra thủ công tự động hóa trên Edge với phản hồi giả định, nạp lại và đổi ngôn ngữ. Native WebView2 PASS trong hồ sơ riêng (cô lập dự án, mốc lưu, phục hồi khi khởi động lại và hướng dẫn tiếng Việt). Unit Hiến pháp và quy trình 13/13, benchmark 7/7. Đã tạo NSIS x64 0.42.1 chưa ký số. Tệp SHA256SUMS.txt dành cho đối chiếu bên ngoài.

Cần đo công sức theo cặp với người dùng thật bản 0.42.1 và nhận phiếu chấm độc lập đã điền. Nhật ký V/W đã xác thực thuộc bản cũ. Hai phiếu mới hoạt động ngoại tuyến, không chứa kết quả giả. Trước phát hành cần PR qua kiểm tra bắt buộc trên chính mã nguồn ứng viên và xác minh tệp tải lại sau công bố. Phát hành chính thức đang chờ các điều kiện trên.

## Kết quả Windows cuối cùng

- Cargo test --locked, một luồng, 75 đạt, 0 lỗi, 7 bỏ qua theo cấu hình. UI Edge 6/6. Kiểm tra riêng trên Edge khớp 18/18 prompt với chuỗi đã gửi mô hình. Hai biểu mẫu chấm thử bằng dữ liệu giả lập ở hồ sơ thử riêng. Không tính thao tác giả lập thành dữ liệu con người.
- NSIS 0.42.1 nâng cấp tại chỗ từ 0.42.0 trên Windows x64. Đã sao lưu phiên bản 0.42.0, Local Storage và SQLite. Tauri báo đúng phiên bản. Kiểm tra toàn vẹn SQLite đạt, mã băm kết xuất logic, số dự án (2) và hai bản ghi WebView trước/sau giống nhau. Đã chạy lại bài thử khởi động lại với chính chương trình đã cài trên hồ sơ QA riêng. Khác biệt ba byte giữa mã nhị phân biên dịch và bản NSIS đã cài nằm ở nhãn định dạng gói của Tauri. Đối chiếu SHA-256 theo đúng loại tệp.

- Prompt-Studio-0.42.1-setup.exe — `52ab1a1556c67978bb56f156f317285c6ba5f6e870fc37811a3df9076f03b18e`
- studio.exe — `8f321d636ca0852c37958fce8ac2e0accdf24b2a20cc8f9a73a4a2e04600fa86`

## Quy trình người thật

Hai biểu mẫu ngoại tuyến 0.42.1 lưu tệp trên máy. Người sử dụng thực hiện hai nhiệm vụ A/B có điều kiện và tiêu chí tương đương. Đồng hồ tách thời gian thao tác và thời gian chờ AI. Người chấm độc lập nhận 36 mẫu cho hai cách soạn, có nguồn, đáp án và phản hồi đầu/cuối, ẩn tên nhánh. Tệp sinh tự động, lần tự chấm cũ, thời gian mô hình và dữ liệu thao tác V/W không thể thay thế tệp người tham gia chấm, đo trên 0.42.1. Chưa thu được phiếu người thật cho bản này. Trạng thái phát hành công khai: chờ nghiệm thu.

Giới hạn của cổng bằng chứng: đối chiếu cục bộ hỗ trợ các cụm trạng thái trực tiếp đã kiểm tra và nguồn được người dùng ghi nhận. Cần ghi mỗi mục trên một dòng riêng, ví dụ GUI: untested. Trạng thái lồng nhau, cách nói gián tiếp, bằng chứng giả mạo, phép thử khác môi trường và nội dung phi cấu trúc cần người có chuyên môn xem xét. Từ chối một kết quả cũng có thể do sai tên khóa hoặc kiểu dữ liệu. Phép chấm JSON nghiêm ngặt tách biệt với cơ chế chặn tuyên bố thiếu bằng chứng. Có hai nhiệm vụ GUI dựa trên cùng một biên bản, nên mọi tỷ lệ ở trên chỉ mô tả các nhiệm vụ đã thử.

### Đối chiếu phiên bản

Ba ca trạng thái có đáp án gốc được phục hồi đúng. Hai bài về GUI trích cùng một hồ sơ. So sánh chéo 18/18 prompt do giao diện phát sinh với prompt benchmark đạt. Tổng đầu vào lượt đầu của Studio giảm 26,6% (3.539 xuống 2.596). Số lượt kiểm thử tại máy không thay thế dữ liệu người dùng. Kết quả bản cũ 0.42.0 được tái chạy trên toàn bộ 18 ca với cùng mô hình. Tổng token bao gồm đầu vào và đầu ra của mọi lượt suy luận, tính từ nhật ký sampler. Mọi suy luận đều cục bộ và không trả phí API.

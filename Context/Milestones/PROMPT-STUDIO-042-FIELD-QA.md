# Prompt Studio 0.42.0 · Kiểm chứng Update 3 trên hồ sơ dự án

**Trạng thái: ứng viên thử nghiệm cục bộ.** Nguồn nền là main của 0.41.0. Bản 0.42.0 cài ở vòng trước có ghim, bản dựng mới bổ sung bộ lọc lịch sử và kiểm toán. Chưa phát hành công khai.

## Phương pháp và giới hạn

Sáu nhiệm vụ trích xuất dữ kiện từ ba dự án thật. Hai nhiệm vụ từ hướng dẫn và biên bản QA xử lý ảnh, hai nhiệm vụ từ hồ sơ mô phỏng và cấu trúc tệp DOCX, hai nhiệm vụ từ biên bản nâng cấp và kiểm thử Windows. Đã đối chiếu sáu đáp án với tài liệu gốc trên máy bằng mã kiểm tra riêng. Chỉ đưa dữ kiện chọn lọc vào mô hình cục bộ. Mỗi trường hợp được mô phỏng qua 12 lần lưu và nạp lại JSON với một bằng chứng cũ được ghim. Các bước trung gian là dữ liệu tạo để thử khôi phục. Đây là phép thử bàn giao và trích xuất, chưa đo chất lượng toàn bộ dự án hoặc 12 phiên làm việc thực của người dùng.

Cùng mô hình Qwen3 1.7B trên máy (llama.cpp, seed 42, nhiệt độ 0, 4 luồng, cửa sổ 2048, tối đa 100 token sinh/lượt), luân phiên thứ tự, tối đa một lượt sửa, cùng bộ dữ kiện và đáp án, đánh giá đúng khóa, kiểu, giá trị JSON và cấm khóa thừa. Đối chứng cuối đã được lược lịch sử thừa như ứng viên. Mô hình có thể trả lời sai dù prompt chứa đủ bằng chứng. Hai phép thử ban đầu có dùng lịch sử rộng hơn và được dùng để điều chỉnh ứng viên. Sáu trường hợp đã được xem khi phát triển, cần kiểm định thêm trên đề mới. Các kết quả đều tính cả token của lượt sửa và lượt thất bại, chia cho số kết quả đạt. Số token ước lượng dựa trên log llama.cpp. Không có phí API, chưa đo điện năng hay khấu hao máy.

## Kết quả so sánh cùng dữ kiện thiết yếu

| Phạm vi | Nhánh | Đạt ngay | Đạt cuối | Lượt sửa | Trường đúng | Dữ kiện giữ trong prompt | Token tổng | Token/kết quả đạt |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Hồ sơ thật | Thường | 4/6 | 4/6 | 2 | 8/12 | 6/6 | 1271 | 317,8 |
| Hồ sơ thật | Studio | 5/6 | 5/6 | 1 | 11/12 | 6/6 | 1654 | 330,8 |
| Tổng hợp | Thường | 3/3 | 3/3 | 0 | 6/6 | 3/3 | 408 | 136,0 |
| Tổng hợp | Studio | 3/3 | 3/3 | 0 | 6/6 | 3/3 | 665 | 221,7 |
| Cả hai nhóm | Thường | 7/9 | 7/9 | 2 | 14/18 | 9/9 | 1679 | 239,9 |
| Cả hai nhóm | Studio | 8/9 | 8/9 | 1 | 17/18 | 9/9 | 2319 | 289,9 |

Ở sáu ca dự án, Studio tốn thêm 4,1% token/kết quả đạt so với đối chứng ngắn. Trên cả chín ca, chênh lệch là +20,8%. Đã cải thiện ca dữ liệu nghiên cứu tiếng Việt. Ca đánh giá giao diện vẫn sai: mô hình chuyển trạng thái chưa kiểm thử thành đã kiểm thử. Chấm trượt cả hai lượt. Khi nghiệm thu thủ công, yêu cầu trích dẫn từng dòng biên bản và giữ trạng thái chưa đủ bằng chứng.

## Quá trình giảm token trên cùng sáu nhiệm vụ

| Cấu hình Studio | Đạt | Token tổng | Lượt sửa |
|---|---:|---:|---:|
| 0.42 đầu phiên có ghim, kèm lịch sử | 1/6 | 5079 | 5 |
| Bỏ lặp, rút gọn nhãn, còn lịch sử gần | 3/6 | 2903 | 3 |
| Chỉ bước ghim, ngữ cảnh dạng JSON ở cuối | 1/6 | 2766 | 5 |
| Dữ kiện có nhãn trước yêu cầu, chỉ ghim | 5/6 | 1654 | 1 |

Giảm 67,4% tổng token giữa hai cấu hình Studio đầu và cuối. Phép đo gộp ảnh hưởng của độ dài đầu vào, đầu ra và lượt sửa. Chế độ chỉ ghim là lựa chọn từng dự án. Hồ sơ cũ tiếp tục lấy tối đa năm bước hoàn tất gần nhất chưa ghim. Quyết định, giới hạn, tiêu chí bổ sung và vướng mắc được giữ lại. Cần kiểm tra trước khi sao chép nếu dự án có bằng chứng dài.

## Dữ liệu người dùng và nghiệm thu

Đã đối chiếu SHA-256 hai tệp gốc V, W với hồ sơ lịch sử. V là bài thư viện: soạn thường 135,88 giây, biểu mẫu cũ 153,02 giây, tăng 17,14 giây. Cả hai đầu ra đều chưa đạt. W là bài tuyển sinh 61,29 giây cho một phương án, thiếu nhánh đối chứng. Đây là thời gian đọc và nhập trước đây, bao gồm thời gian nghỉ. Thời gian chạy mô hình được tách riêng. Chưa có đủ dữ liệu cho cặp thao tác thật của 0.42.0 hoặc phiếu chấm độc lập đã hoàn tất cho 18 đầu ra. Các bài chấm Codex lịch sử có lộ nhánh.

## Đối chiếu Hiến pháp v1

| Yêu cầu | Bằng chứng tại ứng viên | Trạng thái |
|---|---|---|
| Làm rõ ý tưởng, brief, kế hoạch | Kiểm thử intake, câu hỏi theo lĩnh vực, validation brief và kế hoạch từng bước | Đạt trong các ca thử |
| Master, task, loại prompt, quyền AI đích | Kiểm thử tất cả loại, bổ sung audit đọc bằng chứng hai ngôn ngữ, kiểm tra quyền web và workspace | Đạt trong các ca thử |
| Xuất, thu nhận, đánh giá, sửa, tiếp tục | Hồi quy Workbench, JSON, criteria và bằng chứng từng mục, phục hồi | Đạt trong các ca thử |
| Khôi phục và bàn giao đa phiên | 12 vòng lưu/nạp, dự án riêng, ghim bằng chứng, mốc lưu, WebView2 khởi động lại | Đạt trong các ca thử |
| Đa lĩnh vực, cục bộ, giới hạn quyền | 3 dự án, 3 ca tổng hợp, 0 lượt API trả phí, kiểm tra hiến pháp, sao chép thủ công | Đã kiểm tra |
| Khả năng tiếp cận | Kiểm tra nhãn, phím tắt, hướng dẫn hai ngôn ngữ, trợ giúp bằng bàn phím; chưa đánh giá đầy đủ với người dùng trình đọc màn hình | Một phần |
| Token, lượt sửa, mức giữ ngữ cảnh, mức đạt | Số liệu trong bảng, cùng cấu hình, tính cả lượt thất bại | Đã đo, chi phí token còn cao |
| Công sức người dùng và chất lượng độc lập | V/W đã xác thực, biểu mẫu ngoại tuyến đã thử xuất dữ liệu giả | Chờ dữ liệu người thật cho ứng viên |
| Quản trị phát hành | Kiểm tra cục bộ, GitHub main có quy tắc PR, CI và quy tắc bảo vệ | Chưa có PR/CI cho nguồn ứng viên |

Chưa đạt điều kiện phát hành chính thức. Cần có bằng chứng thực tế và đánh giá độc lập, xử lý lỗi đảo trạng thái, kiểm tra lại trên bộ đề mới, kiểm tra CI trên chính phiên bản chuẩn bị phát hành. Không có số liệu công sức người dùng nào được suy diễn từ kiểm thử tự động.

## Kiểm tra lại bản dựng sau tối ưu

- `npm test` đạt. Bộ kiểm tra Hiến pháp và hướng phát triển 13/13, benchmark unit 7/7. Rust mặc định 75 đạt, 0 lỗi, 7 bỏ qua theo cấu hình (411,65 giây). Lần đầu chuyển sang thư mục kiểm thử Rust dùng lại bộ nhớ đệm. Đã chạy lại toàn bộ với Cargo.lock.
- Edge 6/6, native WebView2 Tauri với hồ sơ thử riêng đạt cả hai lần mở. Kiểm tra ghim toàn văn hơn 500 ký tự, tùy chọn chỉ ghim khi nạp lại và nhập bản sao, tách dự án và hướng dẫn hai ngôn ngữ. Kiểm tra hai trang đo/chấm ngoại tuyến trên Edge bằng dữ liệu giả lập, xuất JSON hợp lệ. Đã loại dữ liệu thử biểu mẫu khỏi kết quả.
- Bản x64 NSIS mới đóng gói thành công, chưa ký số. Đã chạy trực tiếp bản thực thi mới với hồ sơ riêng, chưa cài đè ứng viên 0.42.0 trước tối ưu. Mô-đun biên dịch và từng prompt đã đối chiếu với lần đo cuối. SHA-256 bộ cài `fb54634558b93006132435b3609ec3611569fee44f244ec381a56f1f0d6d6a63`. SHA-256 chương trình `890f010b7e44bdaa54c0355d1e7dc950df0093517e30e2ce1d568b5b9e9bfbde`.
- Hai bản gần nhất trên GitHub đều được đánh dấu thử nghiệm (0.41.0 và 0.40.0). Kiểm tra trên main hiện tại đã đạt. Nhánh main yêu cầu PR và kiểm tra trạng thái. Mã nguồn ứng viên chưa công bố. Bản cài chính thức cần thử đúng gói sau nâng cấp trước khi phát hành.

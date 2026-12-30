# Prompt Studio 0.42.3 · Kiểm tra ứng viên

Đây là bản đang chờ nghiệm thu. Công bố chính thức còn phụ thuộc vào đo công sức theo cặp, đối chiếu độc lập, bảo toàn dữ liệu, kiểm tra Windows và CI của đúng PR.

## Hai lỗi đếm

Trong biên bản hồi quy, số lỗi bằng 0 đã bị gán cho số bài đạt. Một biên bản khác bị đảo số kịch bản trình duyệt với số kiểm tra đơn vị. Bản mới giữ nguyên bằng chứng gốc. Nếu có hơn hai cụm đếm trong hai nguồn cho hợp đồng JSON hai số nguyên, ứng dụng nhắc lại từ ba đến sáu cụm số kèm danh từ, kể cả dữ kiện không cần đưa vào kết quả. Ứng dụng không gán số vào đáp án. Với nguồn nêu tên trường riêng biệt, ứng dụng nhận dạng thêm dạng số ít của khóa tiếng Anh số nhiều để trình bày nguồn theo thứ tự trường. Yêu cầu giữ trạng thái sử dụng thứ tự cũ.

Kết quả ghi nhận từ mô hình cục bộ đúng 75 đạt và 7 bỏ qua, 6 kịch bản trình duyệt và 7 bài đơn vị ngay lần đầu. Đây là các con số lịch sử của hai biên bản. Không dùng chúng làm kết quả kiểm thử ứng viên.

## Thử lại có đối chứng

Qwen3 1.7B, llama.cpp cục bộ, seed 42, nhiệt độ 0, 4 luồng, ngữ cảnh 2.048, tối đa 100 token sinh và một lượt sửa. Cùng dữ liệu nguồn, mô hình, điều kiện và tiêu chí JSON nghiêm ngặt. Luân phiên thứ tự, ghim bằng chứng cũ và giữ quyết định sau 12 vòng lưu và khôi phục mỗi bài. Đối chứng chỉ nhận dữ kiện liên quan. Lưu phản hồi gốc cục bộ, chấm lần hai khi ẩn nhánh. Đã tính cả token vào và ra của lượt sửa và ca trượt. Chi phí API bằng 0.

| Nhóm | Cách soạn | Đạt ngay / cuối | Lượt sửa | Tổng token ước tính | Token / kết quả đạt |
|---|---|---:|---:|---:|---:|
| 26 bàn giao từ hồ sơ | Thường | 13 / 13 | 13 | 6.632 | 510,2 |
| 26 bàn giao từ hồ sơ | 0.42.2 | 24 / 24 | 2 | 4.608 | 192,0 |
| 26 bàn giao từ hồ sơ | 0.42.3 | 26 / 26 | 0 | 4.219 | 162,3 |
| 3 bài ngắn | Thường | 3 / 3 | 0 | 408 | 136,0 |
| 3 bài ngắn | 0.42.2 | 3 / 3 | 0 | 573 | 191,0 |
| 3 bài ngắn | 0.42.3 | 3 / 3 | 0 | 478 | 159,3 |

So với 0.42.2, giảm 8,4% tổng token và 15,5% token mỗi kết quả đạt trên 26 bài. Tổng đầu vào lượt đầu tăng từ 3.787 lên 3.804. Hai lượt sửa tránh được bù cho 17 token bổ sung. Đúng 52/52 trường, trước đó 49/52. Đối chứng đạt 32/52. Cả 10 ca tiếng Việt của Studio đạt.

Nhóm ngắn gồm giáo dục, vận hành và nghiên cứu. Studio giảm 95 token (16,6%) nhờ dùng lại ràng buộc định dạng và quyền đã có trong yêu cầu. Đầu vào giảm từ 524 xuống 417, tổng còn cao hơn cách thường 70 token. Giữ mục tiêu, người đọc, phạm vi, giới hạn, tiêu chí, quyền truy cập, thông tin ghim và chỉ dẫn dữ liệu không cấp quyền. Mẫu nhỏ đã dùng trong quá trình điều chỉnh. Các bài đo chuyển giao trên hồ sơ rút gọn với lịch sử mô phỏng. Không tuyên bố khả năng hoàn tất toàn bộ dự án hay bảo đảm prompt luôn đúng.

## Lặp lại

Chạy npm test và dùng scripts/prompt-quality/session-benchmark.py với --pin-evidence --pins-only --focused-ordinary cùng --dist dist, --engine, --model và --output riêng. Mặc định ba bài tổng hợp trong session-cases.json. Cung cấp --cases cho hồ sơ riêng. Chạy verify_session_results.py với thư mục kết quả và tệp đề. Bộ chấm dùng khóa riêng sau khi đánh giá, kiểm tra kiểu, trường bổ sung, khóa trùng và cả hai lượt. Lưu riêng hồ sơ người dùng, đáp án, bảng giải mã và nhật ký. Không tính các thử nghiệm phát triển vào bảng đo sử dụng đã ghép cặp.

## Đối chiếu Hiến pháp

Thử nghiệm tự động bao gồm làm rõ ý tưởng, brief, kế hoạch, prompt tổng và từng việc, quyền của AI đích, sao chép và trao đổi JSON, nhận và kiểm tra phản hồi, yêu cầu sửa, tiếp tục, ghim và phục hồi. Các kiểm tra về Hiến pháp và giới hạn tính năng giữ nguyên. Cần xác nhận mức hỗ trợ người dùng bằng dữ liệu thực tế và chấm độc lập. Phiếu công sức so sánh hai việc tương đương, tách chờ mô hình khỏi thao tác. Người chấm khác đọc 52 phản hồi ẩn phương pháp. Dùng score_session_study.py với thư mục thử, tệp công sức và kết quả chấm sau khi kiểm tra nguồn. Dữ liệu thử biểu mẫu bị loại khỏi kết quả.

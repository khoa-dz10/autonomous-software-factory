# ASF-SHORT-OUTPUT-001 · Kiểm tra bài đăng ngắn và mảng JSON

Bản Windows thử nghiệm cục bộ trên nhánh asf-short-output-001, nền 9c835b8 cùng các thay đổi frontend và QA từ Studio-fact-recovery. Mốc này bổ sung hai mẫu yêu cầu có đủ dữ kiện. Giới hạn áp dụng gồm bài giới thiệu tiếng Việt có ràng buộc rõ và mảng JSON phẳng, tối đa 128 phần tử thuộc các kiểu chuỗi ngắn, số nguyên an toàn, boolean hoặc null. Đề có thêm chỉ dẫn mâu thuẫn hay thiếu dữ kiện cần xem xét thủ công. Bản gốc và quyết định nghiệm thu được lưu riêng.

## Phát lại đúng ba lỗi

- Qwen2.5-Coder viết quá dài và thêm quảng cáo. SmolLM2 chép chỉ dẫn. Cả hai đề xuất mới đều là “Bạn đang tìm hộp bút màu xanh cho học sinh?” với 10 từ theo khoảng trắng, giới hạn 18.
- SmolLM2 trả nhãn và ba mảng rời. ASF lấy đúng danh sách từ đề và đề xuất [7,4,2].
- Trên 51 phản hồi lưu trữ, 20 đạt ngay, 48 đạt theo quy trình cũ, 51 đạt sau sửa. Không mất ca đạt. Hai tin nhắn Qwen2.5-Coder được quy trình có sẵn diễn đạt lại dù đã đạt thước đo ban đầu. Cả hai vẫn đạt. Các lượt lưu trữ chỉ được phát lại.

## 12 đề mới, mỗi đề chạy trên cả ba mô hình

| Mô hình | AI lần đầu | ASF cũ | ASF mới | Số lượt hỏi lại ở bản cũ | Phát lại cũ → mới |
|---|---:|---:|---:|---:|---:|
| qwen3 | 4/12 | 4/12 | 12/12 | 6 | 17/17 → 17/17 |
| qwen25-coder | 0/12 | 3/12 | 12/12 | 6 | 16/17 → 17/17 |
| smollm2-360m | 4/12 | 4/12 | 12/12 | 7 | 15/17 → 17/17 |
| Tổng | 8/36 | 11/36 | 36/36 | 19 | 48/51 → 51/51 |

Sáu bài đăng, năm mảng và một đối chứng đối tượng JSON. Cả 18 lượt bài đăng đều cần ASF dựng câu từ dữ kiện. Trong 36 lượt, ASF giữ nguyên 8 câu trả lời đạt, bỏ khung Markdown ở 6 lượt và tạo 22 đề xuất từ đề gốc. Không có lượt đạt ban đầu bị sửa trên tập mới. Kết quả chấm giả định người dùng chọn đề xuất. Giao diện vẫn chờ người dùng nghiệm thu.

| Đợt | AI lần đầu | ASF cũ | Bản sửa đầu | Bản cuối |
|---|---:|---:|---:|---:|
| 9 đề phát triển | 6/27 | 9/27 | 24/27 | 27/27 |
| 3 đề xác nhận | 2/9 | 2/9 | — | 9/9 |

Ba lỗi ở lượt phát triển đầu cùng thuộc đề “bộ thẻ từ vựng”. Sau khi khóa bộ xác nhận, thay cách nhận diện từ chỉ ràng buộc và kiểm tra toàn bộ từ để tránh nhầm “giáo viên” với “giá”. Ba đề xác nhận gồm từ điển, bảng từ tính và mảng hỗn hợp có phần tử trùng. Bộ nhỏ dùng các mẫu câu tương tự nhau. Điểm tự động kiểm tra điều kiện hình thức và dữ kiện. Cả sáu bài đăng đều dùng cùng một kiểu mở đầu sau khôi phục. Chưa có đánh giá độc lập về văn phong hoặc thời gian người dùng thực sự tiết kiệm.

## Đối chứng và chi phí

Dùng cùng prompt và cùng phản hồi đầu tiên cho hai quy trình, tối đa một lần khôi phục mỗi bên. Bộ chấm chạy ngoài sản phẩm. So khớp bản kiểm định trước sửa, hành động, phản hồi, rubric và dấu vết nguồn khi phát lại. Bộ chấm kiểm tra sản phẩm, đối tượng, độ dài, câu hỏi cuối và nội dung cấm. Mảng phải khớp kiểu, số lượng, thứ tự và phần tử trùng.

llama.cpp cục bộ với Qwen3 1.7B, Qwen2.5-Coder 1.5B Instruct Q4_K_M và SmolLM2 360M Instruct Q8_0. Seed 42, temperature 0, 4 luồng, ngữ cảnh 2048, giới hạn sinh 512. Tổng cộng 55 lần chạy thật gồm 36 phản hồi đầu và 19 lần hỏi lại của bản cũ. Phần mới xử lý cục bộ với 0 lần hỏi lại. Chi phí API trả phí bằng 0. Đầu vào ghi nhận 4.976 token ban đầu và 8.303 token hỏi lại. Ước tính sinh 2.177 và 5.032 token tương ứng. Tổng thời gian gọi đo được lần lượt 282,501 và 467,926 giây, gồm tải mô hình và có tác vụ biên dịch song song.

## Kiểm tra cục bộ

- npm test, 7 bài Python benchmark, 13 bài hiến pháp và phiên đều đạt. short_controls.py đạt 300 kiểm tra gồm 60 đáp án hợp lệ, 90 mảng sai, 90 bài đăng sai và 60 ca cần từ chối dựng lại. verify_fact_mutations.py đạt 300 kiểm tra hồi quy.
- test-dynamic-locale.py đạt 5/5. verify_fact_workbench.py khớp 87/87 trên Edge. Chạy lại short_compare.py cho cùng dữ liệu cho ra bảng điểm, chi tiết và mã băm frontend trùng khớp.
- npm exec tauri build -- --no-bundle và qa-short.py đạt. Dùng native-workspace và native-webview trong thư mục QA. Ba kịch bản kiểm tra chẩn đoán, đề xuất, prompt tiếp theo, quyền chỉnh tay và bản gốc. Ca ngôn ngữ còn kiểm tra lưu, tải lại và mở hồ sơ. Xác minh giao diện Windows cục bộ, chưa chạy CI, cài đặt hoặc phát hành.
- SHA256 studio.exe 73f29d1e21a76e6d5057b7ef6a6baff8c619a86a8e66991ac9efb4dc8d7b04b4

## Bằng chứng

Thư mục F:/AppDevelopment/Testing/ASF-SHORT-OUTPUT-001 chứa before/, tally-01/, final/summary.json, final/comparison.json, final/hashes.json, final/edge-parity.json, recheck/, qa-short.py, native-array.png, native-short-post.png và native-language.png. Từng thư mục mô hình chứa metadata.json cùng phản hồi và log theo đề. Xem scripts/prompt-quality/SHORT-PLAN.md để phát lại.

| Thành phần | SHA256 |
|---|---|
| llama-completion | 9e5a3ad06f4858e07951362772338c3ac3af5b3f912e9bf09de4caa3058ffa04 |
| qwen3 | 3d0b790534fe4b79525fc3692950408dca41171676ed7e21db57af5c65ef6ab6 |
| qwen25-coder | cc324af070c2ecbfd324a30884d2f951a7ff756aba85cb811a6ec436933bb046 |
| smollm2-360m | 48ab3034d0dd401fbc721eb1df3217902fee7dab9078992d66431f09b7750201 |

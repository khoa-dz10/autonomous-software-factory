# ASF-FACT-RECOVERY-001 · Đối chiếu dữ kiện và đề xuất sửa

## Kết quả cục bộ

Trên 51 phản hồi ghép cặp, 20 đáp ứng tiêu chí ngay từ đầu. Cơ chế khôi phục cũ đạt 36/51. Cơ chế mới đạt 48/51 khi tính bản đề xuất được sao chép hoặc một lượt sửa theo lỗi. Tăng 12 ca (+23,5 điểm phần trăm) nhờ dựng lại trên máy từ dữ kiện rõ trong yêu cầu. Số lần cần nhờ mô hình sửa giảm từ 13 xuống 3. Không mất ca đã đạt, không có đề xuất từ rule mới cho ca đã đúng. Các kết quả là số đo trên bộ đề này, không phải xác suất thành công chung.

| Mô hình | Ban đầu | Cách cũ | Cách mới | Lượt sửa AI trước → sau | Đề xuất mới đạt |
|---|---:|---:|---:|---:|---:|
| Qwen3 1.7B | 13/17 | 15/17 | 17/17 | 2 → 0 | 2 |
| Qwen2.5-Coder 1.5B | 5/17 | 12/17 | 16/17 | 5 → 1 | 4 |
| SmolLM2 360M | 2/17 | 9/17 | 15/17 | 6 → 2 | 6 |
| Gộp | 20/51 | 36/51 | 48/51 | 13 → 3 | 12 |

## Cách đọc kết quả

- 39 phản hồi lưu từ mốc ASF-RESULT-RECOVERY-001, cùng SHA trình dựng, mô hình và engine. Phát lại cùng phản hồi đầu theo từng ca. Tỷ lệ đạt tăng từ 30/39 lên 37/39.
- 12 phản hồi mới từ bốn đề trên ba mô hình. Lần đầu đạt 4/12, cơ chế cũ 6/12, cơ chế mới 11/12. Ba phản hồi JSON đối tượng mới đúng dữ kiện sau khi xử lý định dạng nếu cần. Ca CSV mới cải thiện ở cả ba mô hình, lịch mới cải thiện ở hai. Ca đối chứng mảng JSON vẫn thất bại trên SmolLM2.
- 17 lượt sinh cục bộ mới gồm 12 phản hồi đầu và 5 lượt sửa của đối chứng. Một lượt sửa chung giữa hai nhánh ở bộ mới, hai lượt ở dữ liệu lưu trữ được dùng lại khi prompt sửa trùng từng ký tự. Giảm 10 lượt là chênh lệch số lần cần yêu cầu sửa theo luồng, không phải số lần trừ đi từ 17 lượt đã chạy. Không phát sinh phí API.
- 12 cải thiện gồm 1 lỗi JSON sai chữ hoa của mã, 5 lỗi CSV và 6 lỗi lịch học. Chỉ tính đề xuất khi thỏa rubric tách riêng trong Python. Phần mềm dựng phương án sửa từ văn bản yêu cầu, không đọc bộ đáp án. Đề xuất này cần người dùng xem lại rồi sao chép. Các ca sai còn lại gồm bài đăng giới hạn độ dài trên Qwen2.5-Coder và SmolLM2, cùng mảng JSON trên SmolLM2.

## Phạm vi hỗ trợ và giới hạn

Trong Đánh giá, dữ kiện lấy từ ý tưởng của hồ sơ tác vụ qua luồng gợi ý, không dùng dữ liệu do AI trả để suy diễn giá trị gốc. Các kiểm tra mới có mẫu cú pháp được mô tả ở README. Tên khóa, chữ hoa, kiểu số nguyên, boolean và chuỗi được so sánh trong đối tượng JSON phẳng. Với CSV hai cột, đối chiếu hàng, thứ tự, số lượng kể cả số 0 và chuỗi số có số 0 đầu. Lịch tiếng Việt dùng các bước liên tiếp trong ngày, đối chiếu tên kèm giờ dựa trên tổng thời lượng khớp.

Không dùng mẫu dữ kiện cũ nếu người dùng đã ghi đè các gợi ý. Giữ dữ liệu gốc và trạng thái nghiệm thu thủ công. Nút khôi phục theo lỗi vẫn chỉ tạo prompt để người dùng sao chép. Nếu thiếu dữ liệu, dữ liệu xung đột, cú pháp nằm ngoài mẫu, kiểm tra định dạng và đánh giá thủ công vẫn hoạt động. Phạm vi chưa gồm JSON lồng nhau, mảng tùy ý, CSV nhiều cột bất kỳ, lịch qua đêm hay các yêu cầu diễn đạt tự do.

## Kiểm thử và bằng chứng

- npm test, 7/7 unit benchmark, 13/13 kiểm thử quản trị và 4/4 kịch bản Edge đạt. Workbench trên Edge khớp cả 51 prompt, dữ liệu nhập, chẩn đoán và bản sửa, phán quyết vẫn chờ người dùng. Pass các ca lưu/nạp và loại bỏ đề xuất ngay khi chỉnh tay.
- 300 phép thử xác định riêng bằng trình sinh và chấm Python gồm 60 đầu ra đúng, 180 đột biến và 60 yêu cầu mơ hồ cần bỏ qua. Tất cả đạt. Đây là kiểm tra bổ sung, không cộng vào 51 phản hồi mô hình.
- Tauri release cục bộ 0.39.0 (7 phút 51 giây), không đóng gói. Windows WebView2 trên http://tauri.localhost đạt cả ba luồng JSON, CSV và lịch. Đã kiểm tra form gốc, bản đề xuất, prompt khôi phục, lưu/mở lịch, trạng thái nghiệm thu và khi người dùng sửa tay. Ảnh chụp và script ở thư mục kiểm thử tách biệt. SHA-256 studio.exe `30fe6847e94734dfec63ca73f6b1e912cf72fda4ae0e4de3eecea4543ba31a47`.
- Bằng chứng cục bộ trong Testing/ASF-FACT-RECOVERY-001. Bản xuất bảng điểm ở final/summary.json, chi tiết ở final/details.json, hash sản phẩm ở final/hashes.json, UI thực tế ở final/edge-parity.json và các kiểm soát tại final/mutations.json. Cấu hình và log suy luận mới nằm trong từng thư mục *-fresh. Lệnh tái lập tại scripts/prompt-quality/FACT-PLAN.md.
- Model chat format theo cấu hình mốc trước, temp 0, seed 42, 4 luồng, context 2.048, tối đa 512 token, một hành động khôi phục. Validator cũ SHA-256 `6610c447e58bae32b36812b308336a7684861d968866c4df23e1217a949d3a90`, đề mới `2faf8350fb6b0bf6bb212507fef9aafa86b0e1e38e347ccb14583c56eac88157`, engine `9e5a3ad06f4858e07951362772338c3ac3af5b3f912e9bf09de4caa3058ffa04`.
- Qwen3 1.7B SHA-256 `3d0b790534fe4b79525fc3692950408dca41171676ed7e21db57af5c65ef6ab6`.
- Qwen2.5-Coder 1.5B SHA-256 `cc324af070c2ecbfd324a30884d2f951a7ff756aba85cb811a6ec436933bb046`.
- SmolLM2 360M SHA-256 `48ab3034d0dd401fbc721eb1df3217902fee7dab9078992d66431f09b7750201`.

## Giới hạn và bàn giao

17 đề mô phỏng × 3 mô hình cục bộ, mỗi tổ hợp có một đầu ra ban đầu. Rubric viết riêng, không phải chấm mù từ người dùng độc lập. Bốn đề mới được ghi trước suy luận, cùng họ với ca từng lỗi và đã dùng khi kiểm tra tích hợp. Không suy rộng sang mọi đề hay khả năng tự sửa của AI. Chưa chạy lại toàn bộ Rust, bộ cài, CI ngoài máy hay phát hành. Nhánh cục bộ asf-fact-recovery-001 nền 9c835b8 kế thừa nội dung frontend/kiểm thử của mốc trước. Cần rà soát diff gộp trước tích hợp.

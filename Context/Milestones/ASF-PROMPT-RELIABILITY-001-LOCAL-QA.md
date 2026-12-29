# ASF-PROMPT-RELIABILITY-001 — Nghiệm thu cục bộ

Mục tiêu CORE: khắc phục ba nhóm lỗi CSV, lời nhắc người nhận và bài đăng ngắn từ ASF-PROMPT-QUALITY-001, sau đó kiểm tra cùng một biến thể trên ba mô hình cục bộ. Nguồn nền origin/main 9c835b8, tiếp nối đúng hash builder của mốc trước trên nhánh riêng `asf-prompt-reliability-001`.

## 1. Kết luận theo ngưỡng đặt trước

Giữ biến thể. Trên Qwen3 và Qwen2.5-Coder, cả ba lỗi lịch sử đều chuyển từ chưa đạt sang đạt sau tối đa một lượt sửa; hai ca đối chứng không hồi quy. Ba ca mới đạt 3/3 trên Qwen3 và 2/3 trên Qwen2.5-Coder. SmolLM2 360M không đạt trọn vẹn ca nào trong hai nhóm, dù giảm token. Kết quả giới hạn ở các mẫu văn bản nhận diện được và mô hình thực nghiệm.

## 2. Kết quả trên tổng tám ca cho mỗi mô hình

| Mô hình | Phiên bản | Đạt lần đầu | Đạt cuối | Lượt sửa | Tổng token ước tính | Token/bài đạt | Tiêu chí đạt cuối (35) |
|---|---|---:|---:|---:|---:|---:|---:|
| Qwen3 1.7B | Trước | 3/8 | 3/8 | 5 | 2548 | 849.3 | 28/35 |
| Qwen3 1.7B | Sau | 7/8 | 8/8 | 1 | 1284 | 160.5 | 35/35 |
| Qwen2.5-Coder 1.5B | Trước | 0/8 | 0/8 | 8 | 3406 | — | 17/35 |
| Qwen2.5-Coder 1.5B | Sau | 5/8 | 5/8 | 3 | 1534 | 306.8 | 31/35 |
| SmolLM2 360M | Trước | 0/8 | 0/8 | 8 | 7709 | — | 11/35 |
| SmolLM2 360M | Sau | 0/8 | 0/8 | 8 | 4921 | — | 11/35 |

Tổng tất cả mô hình: 3/24 → 13/24 ca đạt cuối; 3/24 → 12/24 ca đạt lần đầu. Token chỉ so sánh trước/sau trong cùng mô hình do tokenizer khác nhau. Thời gian gồm nạp và có hoạt động tải model song song ở một phần phiên, vì vậy không suy diễn cải thiện latency.

## 3. Kết quả từng nhóm

| Mô hình | Ca lỗi cũ trước → sau (3) | Ca mới và đối chứng trước → sau (5) | Lượt sửa cũ trước → sau | Lượt sửa holdout trước → sau |
|---|---:|---:|---:|---:|
| Qwen3 1.7B | 0 → 3 | 3 → 5 | 3 → 1 | 2 → 0 |
| Qwen2.5-Coder 1.5B | 0 → 3 | 0 → 2 | 3 → 0 | 5 → 3 |
| SmolLM2 360M | 0 → 0 | 0 → 0 | 3 → 3 | 5 → 5 |

| Ca | Qwen3 trước → sau | Qwen2.5-Coder trước → sau | SmolLM2 trước → sau |
|---|---|---|---|
| hold-csv | Chưa đạt → Đạt lần đầu | Chưa đạt → Đạt lần đầu | Chưa đạt → Chưa đạt |
| dev-message | Chưa đạt → Đạt sau sửa | Chưa đạt → Đạt lần đầu | Chưa đạt → Chưa đạt |
| hold-marketing | Chưa đạt → Đạt lần đầu | Chưa đạt → Đạt lần đầu | Chưa đạt → Chưa đạt |
| new-csv | Chưa đạt → Đạt lần đầu | Chưa đạt → Chưa đạt | Chưa đạt → Chưa đạt |
| new-message | Đạt lần đầu → Đạt lần đầu | Chưa đạt → Đạt lần đầu | Chưa đạt → Chưa đạt |
| new-post | Chưa đạt → Đạt lần đầu | Chưa đạt → Đạt lần đầu | Chưa đạt → Chưa đạt |
| hold-issue | Đạt lần đầu → Đạt lần đầu | Chưa đạt → Chưa đạt | Chưa đạt → Chưa đạt |
| hold-schedule | Đạt lần đầu → Đạt lần đầu | Chưa đạt → Chưa đạt | Chưa đạt → Chưa đạt |

## 4. Thay đổi sản phẩm

- `frontend/idea-intake.ts` nhận diện toàn bộ cấu trúc yêu cầu rõ ràng, không dùng so khớp một phần: CSV với header 2 cột và các cặp tên/số nguyên theo thứ tự; tin nhắn nhắc người nhận có hành động và hai lựa chọn, giới hạn từ; bài đăng sự kiện có chủ đề, giờ, ngày, địa điểm, giới hạn từ và danh sách nội dung cấm.
- Tạo mẫu để AI sao chép từ dữ kiện đã cung cấp; bảo toàn tên/case/header, vai trò hành động, thứ tự, mốc thời gian; đếm từ và tránh cụm cấm trước khi dùng. Prompt giữ quyền chỉ xử lý văn bản. Khi có phần sửa tay, dữ kiện thiếu, cú pháp không khớp, nội dung cấm hoặc giới hạn không thể đáp ứng, dùng trình dựng bình thường, không bỏ thông tin.
- Ba ca cũ đều đạt trên hai mô hình Qwen: CSV đúng header và chữ hoa, lời nhắc đúng hành động nhận ảnh và hai lựa chọn, bài đăng đúng ngày/giờ/phòng, số từ và câu hỏi cuối. Qwen2.5-Coder vẫn thêm dấu code fence ở CSV mới và JSON, thiếu tên hoạt động trong lịch; các ca vẫn được chấm fail. SmolLM2 đổi giá trị hoặc lặp chỉ dẫn, không đủ năng lực bám định dạng ở bộ đề này.

## 5. Bằng chứng và tái lập

- Đề cố định SHA-256 `c242a3c2e93eef85fea20e9c7c898ee5e232352dd4a3b1b65f614dccd519f3c3`. Candidate SHA-256 idea-intake `e7db2d7e4474f16250f8906407af12c009652bc043fa34bd8f179c05b4866459`; prompt-workflow `1df338ab6e4f0d52c02c074ea84719b8b65f6e3238d236bb9f2861c95d1108aa`. Baseline khớp builder mốc trước. Chỉ điều chỉnh bộ dựng trước khi chạy holdout; không sửa rubric sau khi xem kết quả.
- Nguồn mô hình thứ ba: HuggingFaceTB/SmolLM2-360M-Instruct-GGUF, revision `593b5a2e04c8f3e4ee880263f93e0bd2901ad47f`, Q8_0 (386.404.992 byte), hash tải khớp công bố. Lượt tải bản 1.7B dừng do tiến độ chậm; các file tạm do phiên tạo đã dọn.
- Config: Qwen3 no-think, Qwen2.5-Coder và SmolLM2 ChatML, seed 42, temp 0, 4 luồng, context 2.048, cap 512 token, một lượt sửa theo tiêu chí. Thứ tự hai nhóm luân phiên. Cả sáu bộ chạy có cùng hash đề, engine và builder; metadata ghi rõ hash từng model. Mã băm model:
  - Qwen3 1.7B: `3d0b790534fe4b79525fc3692950408dca41171676ed7e21db57af5c65ef6ab6`
  - Qwen2.5-Coder 1.5B: `cc324af070c2ecbfd324a30884d2f951a7ff756aba85cb811a6ec436933bb046`
  - SmolLM2 360M: `48ab3034d0dd401fbc721eb1df3217902fee7dab9078992d66431f09b7750201`
- Engine SHA-256 `9e5a3ad06f4858e07951362772338c3ac3af5b3f912e9bf09de4caa3058ffa04`.
- Tổng 81 lượt sinh thực tế, 0 lỗi runtime, 0 API trả phí. Token sinh là ước tính từ sampler trừ prompt. Token/bài đạt = tổng mọi lượt gồm lỗi và sửa chia số bài đạt cuối; để trống nếu không có bài đạt.
- Bằng chứng thô (prompt, answer, check, token), metadata, summary, hai bản dist, parity UI ở Testing/ASF-PROMPT-RELIABILITY-001. Hướng dẫn chạy ở `scripts/prompt-quality/RELIABILITY-PLAN.md`.

## 6. Kiểm thử kỹ thuật

- npm test PASS: kiểm tra CSV, giữ vai trò, giới hạn từ, dữ kiện, quyền workspace, trường hợp sửa tay và fallback khi cú pháp/giới hạn không hỗ trợ.
- 5/5 benchmark unit, 13/13 constitution/session PASS; scope cây làm việc và diff check PASS.
- Edge hồi quy 2/2 PASS. Parity Workbench 8/8 khớp từng ký tự với prompt ứng viên được chạy trên ba mô hình (cùng hash).

## 7. Giới hạn

Đề mô phỏng có chủ đích, ba ca mới theo họ cú pháp được hỗ trợ, hai ca đối chứng đã biết. Không phải kiểm chứng trên mọi cách diễn đạt hay tác vụ sáng tạo. Cấu trúc mẫu kết quả tạo bằng quy tắc, benchmark đo độ trung thành của AI với dữ kiện/mẫu, không chứng minh AI tự suy luận tốt hơn. SmolLM2 nhỏ hơn đáng kể và được công bố chủ yếu cho tiếng Anh; không so sánh năng lực tuyệt đối giữa các model. Chưa có chấm độc lập, đo công sức người dùng, chạy cloud, Rust/native/installer/CI mới. Chưa commit, push hoặc tích hợp nhánh trước.

## 8. Bước tiếp theo

Ưu tiên xác minh đầu ra thô khi AI trả thêm Markdown, phát hiện/khắc phục lỗi định dạng còn lại (có quyền người dùng); mở rộng bộ câu hỏi tự nhiên ngoài cú pháp mẫu, chấm độc lập và đánh giá mô hình đủ năng lực đa ngôn ngữ.

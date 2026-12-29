# ASF-PROMPT-QUALITY-001 — Nghiệm thu benchmark cục bộ

Mục tiêu CORE: đánh giá và tối ưu prompt tác vụ đa lĩnh vực. Nền Studio 0.39.0, origin/main 9c835b8; nhánh `asf-prompt-quality-001`. Hồ sơ `Context/Tasks/ASF-PROMPT-QUALITY-001.json`.

## Kết luận

Giữ biến thể cuối theo tiêu chí đặt trước. Trên sáu ca giữ lại, số bài đạt ngay lần đầu tăng từ 3 lên 4, tiêu chí đạt cuối từ 15 lên 16/18 và token ước tính trên mỗi bài đạt giảm từ 515 xuống 349 (-32,2%). Số lượt sửa giảm từ 3 xuống 2. CSV và marketing vẫn chưa đạt. Hai ca thăm dò đạt 1/2 ở cả ASF hiện tại và biến thể; biến thể dùng thêm token sau lượt sửa tin nhắn.

## Sáu ca giữ lại

| Chỉ số | Thường | ASF hiện tại | ASF tối ưu |
|---|---:|---:|---:|
| Đạt lần đầu | 3 | 3 | 4 |
| Đạt cuối | 3 | 3 | 4 |
| Lượt sửa | 3 | 3 | 2 |
| Tiêu chí đạt cuối (/18) | 12 | 15 | 16 |
| Tổng token ước tính | 1399 | 1545 | 1396 |
| Token/bài đạt | 466.3 | 515.0 | 349.0 |
| Giây gồm nạp | 54.93 | 50.45 | 47.12 |
| Lỗi runtime | 0 | 0 | 0 |

| Ca | Thường | ASF hiện tại | ASF tối ưu |
|---|---|---|---|
| hold-issue | Đạt lần đầu | Đạt lần đầu | Đạt lần đầu |
| hold-csv | Đạt lần đầu | Chưa đạt | Chưa đạt |
| hold-schedule | Chưa đạt | Đạt lần đầu | Đạt lần đầu |
| hold-inventory | Chưa đạt | Chưa đạt | Đạt lần đầu |
| hold-marketing | Chưa đạt | Chưa đạt | Chưa đạt |
| hold-survey | Đạt lần đầu | Đạt lần đầu | Đạt lần đầu |

## Hai ca thăm dò đã siết rubric

| Chỉ số | Thường | ASF hiện tại | ASF tối ưu |
|---|---:|---:|---:|
| Đạt lần đầu | 0 | 1 | 1 |
| Đạt cuối | 0 | 1 | 1 |
| Lượt sửa | 2 | 1 | 1 |
| Tiêu chí đạt cuối (/12) | 6 | 11 | 11 |
| Tổng token ước tính | 652 | 573 | 676 |
| Token/bài đạt | — | 573.0 | 676.0 |
| Giây gồm nạp | 23.15 | 19.2 | 20.99 |
| Lỗi runtime | 0 | 0 | 0 |

| Ca | Thường | ASF hiện tại | ASF tối ưu |
|---|---|---|---|
| dev-stock | Chưa đạt | Đạt lần đầu | Đạt lần đầu |
| dev-message | Chưa đạt | Chưa đạt | Chưa đạt |

## Thay đổi và kiểm tra nội dung

Bộ dựng `taskOutput` rút gọn hướng dẫn chung, nhắc kiểm tra giới hạn độ dài, nhấn mạnh vai trò người thực hiện hành động và mốc hẹn trong tin nhắn. Giữ quyền đích, dữ kiện, giới hạn, ô trống và phép tính đã có. Ca tồn kho giữ lại: bản hiện tại thiếu đơn vị ở kết luận, biến thể trả đúng 50 hộp và thừa 2 hộp. Cả hai ASF vẫn bỏ header CSV, đổi chữ hoa thường. Marketing chưa đạt độ dài hoặc dấu hỏi. Tin nhắn thăm dò chưa đạt vì thiếu hành động nhận ảnh hoặc chứa lời mô tả cách viết.

Rubric dùng JSON nghiêm ngặt (kiểu dữ liệu, trùng khóa, thiếu/thừa khóa), CSV chính xác (header, hàng, thứ tự), số dòng, số từ, mốc giờ và mẫu bắt buộc/cấm. Phát hiện trên thăm dò ban đầu rubric lỏng chấm đạt câu hỏi chứa đáp án sai ngữ cảnh; siết tiêu chí trước mọi lượt suy luận holdout, lưu riêng lần đầu. Lượt cuối không sửa rubric hoặc biến thể sau khi xem holdout.

## Điều kiện đo và tái lập

- Qwen3 1.7B GGUF, seed 42, temperature 0, 4 luồng, context 2.048, trần 512 token sinh, tối đa một lượt sửa với thông tin tiêu chí thiếu dùng chung. Luân phiên thứ tự nhóm theo ca.
- Đề mô phỏng tình huống thực tế Việt/English. Cùng dữ kiện ở ba nhóm; ASF dựng từ đúng văn bản đề. Holdout 26 lần sinh, development-final 10 lần, thăm dò ban đầu 8 lần. Không gọi API trả phí.
- Token sinh ước tính từ sampler trừ prompt theo adapter llama.cpp có sẵn; tổng gồm cả lượt lỗi và lượt sửa. Mẫu số là số bài đạt lượt cuối; thời gian gồm nạp model.
- Dữ liệu prompt, phản hồi thô, metadata, case, summary và hai bản dựng tại `Testing/ASF-PROMPT-QUALITY-001`; hướng dẫn tái lập ở `scripts/prompt-quality/PLAN.md`.
- Hash đề cuối `14e0ed505f65e90e98ff4ef157f6a74b10937d4fd556e8ea92523fadd7cc8c82`.
- Hash engine `9e5a3ad06f4858e07951362772338c3ac3af5b3f912e9bf09de4caa3058ffa04`; hash model `3d0b790534fe4b79525fc3692950408dca41171676ed7e21db57af5c65ef6ab6`.
- Hash builder trước `352b16b10e3b502fc40966a2599c3b62efd2ea986f164bb68cce54eaabfa1ef1`; hash builder cuối `1df338ab6e4f0d52c02c074ea84719b8b65f6e3238d236bb9f2861c95d1108aa`.

## Kiểm thử kỹ thuật

- npm test PASS, 5/5 ca benchmark Python PASS (gồm chống false positive và token/bài đạt).
- Edge dynamic locale 2/2 PASS. Workbench parity 8/8 PASS: prompt UI khớp từng ký tự với benchmark, không gọi cloud hoặc local inference từ UI.
- Hiến pháp, 13 ca quản trị PASS; hash source build hiện tại khớp metadata candidate-final.

## Giới hạn

Rubric máy đo dữ kiện và định dạng đặt trước, chưa thay thế chấm ngữ nghĩa độc lập. Sáu ca giữ lại chưa chạy trước tinh chỉnh nhưng do cùng người thiết kế. Cỡ mẫu nhỏ, một mô hình cục bộ; không suy rộng kết quả cho mọi AI. Chưa đo công sức nhập tay, chi phí điện, chấm độc lập. Rust, Tauri native, bộ cài, CI hoặc phát hành chưa chạy trong mốc này; phạm vi mã ứng dụng là trình dựng TypeScript.

## Việc tiếp theo

Tập trung cải thiện xuất CSV, tin nhắn và bài marketing có giới hạn từ. Đánh giá độc lập trên các mô hình và ca người dùng khác khi có dữ liệu được phép.

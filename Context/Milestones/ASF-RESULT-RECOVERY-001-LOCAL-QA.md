# ASF-RESULT-RECOVERY-001 — Nghiệm thu cục bộ

Mốc CORE kiểm định phản hồi AI và khôi phục dựa trên rule trong Workbench. Nhánh `asf-result-recovery-001` từ main 9c835b8, tiếp nối mã reliability/continuation tại các checkout riêng. Hồ sơ `Context/Tasks/ASF-RESULT-RECOVERY-001.json`.

## Kết luận theo kế hoạch nghiệm thu

Đạt. Trên 39 phản hồi ban đầu, 16 ca đạt. Cách sửa chung theo rubric đạt cuối 18/39; luồng mới đạt 30/39, không mất ca đạt ban đầu. Số lượt gọi AI để sửa giảm 23→8. Có 16 đề xuất local đạt rubric độc lập, hai đề xuất ở ca vốn đã đạt, cho 14 ca mới đạt. Tách riêng rõ ràng: các lời nhắc sửa theo lỗi máy đã tạo và chạy, nhưng 8 lượt sửa bằng model của luồng mới không tạo thêm ca đạt. Tăng tỷ lệ đạt là nhờ gỡ khung Markdown hoặc phục hồi từ mẫu gốc chứ không phải cải thiện suy luận của model.

## Kết quả gộp 13 ca mỗi mô hình

| Mô hình | Ban đầu | Sửa chung đạt cuối | Luồng mới đạt cuối | Lượt sửa AI cũ → mới | Token cũ → mới | Token trên ca đạt cũ → mới |
|---|---:|---:|---:|---:|---:|---:|
| Qwen3 1.7B | 10/13 | 12/13 | 12/13 | 3 → 1 | 2458 → 2067 | 204.8 → 172.2 |
| Qwen2.5-Coder 1.5B | 5/13 | 5/13 | 10/13 | 8 → 3 | 3612 → 3020 | 722.4 → 302.0 |
| SmolLM2 360M | 1/13 | 1/13 | 8/13 | 12 → 4 | 7735 → 5607 | 7735.0 → 700.9 |

## Ca cũ và ca giữ lại mới

| Mô hình | Ca cũ 8: ban đầu / sửa chung / mới | Ca mới 5: ban đầu / sửa chung / mới | Gỡ Markdown | Khôi phục mẫu |
|---|---:|---:|---:|---:|
| Qwen3 1.7B | 7 / 8 / 8 | 3 / 4 / 4 | 0 | 2 |
| Qwen2.5-Coder 1.5B | 5 / 5 / 7 | 0 / 0 / 3 | 4 | 3 |
| SmolLM2 360M | 0 / 0 / 6 | 1 / 1 / 2 | 0 | 7 |

### Kết quả xác minh trực tiếp

- Hai phản hồi Qwen2.5-Coder cũ và hai ca mới JSON/CSV: chỉ có khung Markdown sai; bỏ khung và rubric độc lập xác nhận nội dung đúng. Không sửa giá trị bên trong.
- Qwen3: mẫu lời nhắc cũ bị lặp cả chỉ dẫn và ca tin nhắn mới chưa đạt; đề xuất mẫu đã soạn sẵn, rubric xác nhận đạt, không gọi AI thêm.
- SmolLM2: sáu ca cũ và một ca mới có hợp đồng copy mẫu rõ được khôi phục từ dữ kiện đã dựng trước đó. Không gán các ca này là model tự sửa thành công.
- Tổng đề xuất local: 4 gỡ khung + 12 khôi phục mẫu = 16; có hai trường hợp Qwen2.5-Coder đã đạt rubric nhưng khác mẫu đã yêu cầu, được đề xuất lại mẫu. Không ghi đè dữ liệu, người dùng copy nếu phù hợp.
- SmolLM2 sai giá trị `Bug-204` trong JSON hợp lệ nhưng rule chỉ kiểm tra hình dạng, khóa và định dạng; không tự phát hiện sai ngữ nghĩa này. Ca lịch thiếu tên hoạt động, CSV sai nội dung, bài marketing chưa đúng giới hạn hoặc thêm chi tiết vẫn chưa phục hồi bằng AI.

## Triển khai và tính an toàn

- `frontend/result-validation.ts`: kiểm JSON bao gồm khóa trùng, mảng/đối tượng và khóa đặt rõ; CSV có phân tích quote, header và số cột; mẫu chính xác, giới hạn từ, số dòng, dấu hỏi cuối. Chỉ bật raw format khi có chỉ dẫn xuất định dạng rõ, tránh kích hoạt khi người dùng chỉ yêu cầu giải thích. Không tự gán nghiệm thu, qua rule chưa chứng minh nội dung đúng.
- Khôi phục local gỡ đúng một khung Markdown với JSON/CSV thô nếu phần bên trong kiểm định đạt, giữ cả xuống dòng bên trong. Hoặc lấy mẫu gốc đáng tin cậy từ prompt do ASF dựng, kiểm lại đủ rule trước khi đề xuất. Không đoán dữ liệu mới.
- Workbench hiển thị kiểm tra khi nhập kết quả, nút sao chép đề xuất và tạo prompt khôi phục theo lỗi. Phản hồi gốc và phán quyết thủ công giữ nguyên. Chỉnh brief, pending details, kết quả hay mở hồ sơ sẽ tính lại kết quả; hồ sơ v1 vẫn dùng được. Prompt khôi phục giữ quyền/phạm vi gốc, trích dẫn kết quả cũ cho trường hợp không có mẫu. Không tự gửi mô hình hay API.

## Điều kiện benchmark và bằng chứng

- Qwen3 1.7B, Qwen2.5-Coder 1.5B, SmolLM2 360M; model-specific ChatML, seed 42, temp 0, 4 luồng, context 2048, cap 512 token, tối đa một hành động khôi phục. 24 phản hồi cũ cùng các lượt sửa chung được đọc từ bằng chứng mốc trước, so sánh byte prompt; 15 phản hồi đầu mới được sinh một lần và dùng chung. Tổng 34 lượt sinh mới (15 đầu, 11 sửa chung mới, 8 sửa theo lỗi), 0 API trả phí. Không cộng trùng dữ liệu đã chạy lại.
- Rubric độc lập có dữ kiện, cấu trúc, định dạng và giới hạn; sửa chung nhận các tiêu chí chưa đạt từ rubric, luồng mới chỉ nhận rule của sản phẩm, không nhận giá trị đáp án oracle. Ca chưa đạt nhưng không phát hiện lỗi được giữ nguyên. Kết quả local được rubric chấm lại như đề xuất, không gọi mô hình thêm.
- Token tính theo prompt + token sinh ước tính, bao gồm lần đầu và mọi lượt sửa mỗi nhánh; chỉ so sánh trong cùng mô hình/tokenizer. Không so sánh thời gian vì chạy build song song.
- Evidence Testing/ASF-RESULT-RECOVERY-001, raw prompt/answer, kiểm tra, proposal, meta, summary và product-dist. Hướng dẫn `scripts/prompt-quality/RECOVERY-PLAN.md`. Trình dựng cuối thay đổi guard raw format nhằm chặn văn bản chỉ giải thích định dạng; không chỉnh rubric hoặc đầu ra model. Kiểm chứng parity cuối xác nhận cả 39/39 chẩn đoán, đề xuất và prompt sửa không đổi so với lượt thực nghiệm.
- Hash validator khi benchmark `924c30cbc0afc0cd2e0b16b19826baa49bad8353085831a451840cb61ab203e0`; hash cuối `6610c447e58bae32b36812b308336a7684861d968866c4df23e1217a949d3a90`; xem final-evidence-parity.json. Mã băm model, engine, đề, renderer và builder trong từng metadata.

## Kiểm thử kỹ thuật

- npm test PASS, bao gồm strict JSON/CSV, quote đa dòng, no auto overwrite, trạng thái lỗi/đạt, fallback khi brief thiếu/chỉnh sửa và hồ sơ v1. Manual continuation đã được mang theo đúng prompt gốc.
- 7/7 benchmark unit, 13/13 constitution/session PASS, scope PASS. Edge 3/3 PASS, luồng kiểm định, đề xuất, prompt sửa, lưu/nạp và phán quyết thủ công. Parity 39/39 PASS.
- `npm exec tauri build -- --no-bundle` PASS (release profile 8m41s). Native WebView2 `http://tauri.localhost` PASS trong workspace/profile riêng: gỡ khung, khôi phục mẫu gốc, lưu/nạp raw, sinh prompt, không kích hoạt rule khi chỉ hỏi giải thích raw JSON, phán quyết thủ công giữ nguyên. SHA-256 executable `1ea18c0d3791879f97675f5302c9ad9e1e6a965724760333fb8342a6a607d803`; ảnh và script native trong Testing/ASF-RESULT-RECOVERY-001.

## Giới hạn và hướng tiếp theo

Đề mô phỏng có kích thước nhỏ, cùng người thiết kế, ba mô hình cục bộ. Hai loại khôi phục từ dữ liệu có sẵn hiệu quả với trường hợp định dạng/mẫu; chưa chứng minh cải thiện model khi gửi prompt sửa. Các lỗi ngữ nghĩa ngoài rule, JSON đúng cú pháp nhưng sai giá trị và lịch thiếu hoạt động cần đề xuất kiểm chứng mới. Không tự chấp nhận mọi dữ kiện; chưa có chấm độc lập, đo công sức nhập tay, chạy lại Rust default suite, hosted CI, bộ cài hoặc phát hành.

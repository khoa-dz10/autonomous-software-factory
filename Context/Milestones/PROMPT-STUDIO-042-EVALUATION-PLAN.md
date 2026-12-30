# Update 3 — Đánh giá ngữ cảnh dài hạn

## Phạm vi

CORE: đối chiếu khả năng khôi phục ngữ cảnh, đầu ra và token trên cùng dữ kiện nguồn; kiểm chứng thực tế trước khi mở rộng tính năng. Hiến pháp yêu cầu đánh giá độc lập và công sức người dùng. Hồ sơ `Context/Tasks/PROMPT-STUDIO-042-EVAL.json`.

## Phép thử tái lập

Ba tình huống tổng hợp thuộc giáo dục, vận hành và nghiên cứu, hai ngôn ngữ. Mỗi dự án có 12 bước và 12 lần tuần tự lưu/nạp JSON, cùng một dự án đối chứng độc lập. Dữ kiện cần dùng được đặt ở bước đầu. Nhánh ordinary được cấp toàn bộ dữ kiện nguồn theo cách ghép prompt thủ công; nhánh Studio dùng prompt từ brief và ngữ cảnh của dự án đã khôi phục. Dữ kiện bị bỏ sót là một phần kết quả đo quy trình, vì vậy đây là phép thử đầu cuối khả năng giữ ngữ cảnh. Hai nhánh dùng cùng Qwen3 1.7B cục bộ, một lượt sửa tối đa và bộ tiêu chí JSON nghiêm ngặt. Mẫu nhỏ và tổng hợp.

```powershell
npm test
python scripts/prompt-quality/session-benchmark.py --engine <llama-completion.exe> --model <qwen3.gguf> --dist dist --output <new-path>
python scripts/prompt-quality/session-benchmark.py --engine <llama-completion.exe> --model <qwen3.gguf> --dist dist --output <another-new-path> --pin-evidence
```

Lưu raw prompt, phản hồi, lỗi, thời gian và ước lượng token; bộ phân tích token của adapter dùng số liệu sampler và prompt của llama.cpp. Nhánh ghim cần người dùng chọn bằng chứng quan trọng. Chỉ chia sẻ `share/review.json` với người chấm; giữ `private/key.json` riêng cho đến khi phiếu hoàn tất. Người chấm kiểm tra cả đầu ra ban đầu và đầu ra cuối theo dữ kiện, điền phán quyết và ghi chú. Không thay đổi tiêu chí sau khi biết kết quả.

## Đo công sức trên công việc thật

Mời người tham gia tự chọn công việc đa phiên họ thực sự cần hoàn thành. Chuẩn bị hai nhiệm vụ tương đương về lĩnh vực, độ khó, nguồn và tiêu chí. Luân phiên thứ tự ordinary/Studio giữa người tham gia, dùng cùng AI bên ngoài và điều kiện truy cập. Bắt đầu đồng hồ từ lúc đọc yêu cầu đến khi sẵn sàng gửi, sau đó ghi tổng thời gian hoạt động của người dùng đến khi đạt hoặc dừng. Tách thời gian chờ AI. Ghi số lượt hỏi đáp làm rõ, lần sửa prompt, lần sửa kết quả, lần khôi phục, token nếu có, và bằng chứng nghiệm thu. Chọn trước giới hạn lượt sửa và tiêu chí dừng. Người chấm độc lập nhận đầu ra đã bỏ tên nhánh. Báo cáo kết quả theo cặp, số bỏ cuộc và trường hợp chưa đạt; ghi `unknown` cho số liệu thiếu. Chỉ so sánh token trên kết quả được nghiệm thu và ghi rõ chi phí từng nhánh.

Bảng thu thập (mỗi dòng một nhiệm vụ):

| Mã người tham gia | Mã nhiệm vụ | Nhánh | Thứ tự | Phút chuẩn bị | Phút thao tác tổng | Phút chờ AI | Lượt hỏi | Lượt sửa | Lượt khôi phục | Token vào/ra | Đạt | Bằng chứng |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---|---|---|
| | | | | | | | | | | | | |

Không dùng thời gian chạy tự động hoặc dữ liệu mô phỏng để thay thế công sức của người thật. Giới hạn hiện tại là chưa có người chấm độc lập và người tham gia cung cấp kết quả thực tế.

## Project handoff replay

Use `--cases <local-study.json>` to supply a frozen set in the same format as session-cases.json. Use unique alphanumeric IDs with optional hyphens. Keep private project fixtures and model outputs local. The ordinary prompt joins the supplied brief and history. With `--focused-ordinary` remove the intermediate filler from the ordinary arm. For the matched comparison use `--pin-evidence --pins-only --focused-ordinary`. For a three-arm replay, pass `--baseline-dist <frozen-frontend>` with a pinned-evidence capable snapshot. The renderer checks restoration, history preferences, maximum pinned count, long evidence, malformed input, duplicate suppression, distinct acceptance criteria, blocked steps and project isolation. Rebuild the dist directory first. The runner uses the local Qwen3 chat template with a maximum of one repair and stores all input, output and inference logs outside source control.

First and final acceptance are exact JSON checks. All retries and rejected cases count toward total tokens, divided by the number accepted. Undefined when no results pass. Treat elapsed inference time separately from user effort. Include failure cases and domain-specific results when reading the summary. The six cases drawn from private records are development examples; reserve fresh work for subsequent independent confirmation.

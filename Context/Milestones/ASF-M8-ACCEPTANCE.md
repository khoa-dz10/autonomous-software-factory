# ASF-M8 — Biên bản nghiệm thu kỹ thuật

**M8 đạt 8/8 phân hệ trong phạm vi ngân sách AI cloud lưu bền và cổng dự phòng chi phí cục bộ.**

Theo [kế hoạch M8](ASF-M8-PLAN.md), Studio 0.4.0 có chính sách USD/token theo workspace, giá input/output theo model, báo giá ngoại tuyến, quote dùng một lần và ledger SQLite. M8 nghiệm thu transport mô phỏng qua cùng cổng claim/settlement với transport thật, cùng với giao diện của bản cài Windows. Số dư trong bằng chứng kiểm thử là giá trị mô phỏng. Không gửi yêu cầu cloud tính phí.

## Nghiệm thu tám phân hệ

| Phân hệ | Kết quả |
|---|---|
| ASF-ARC | PASS. Policy phiên bản hóa, quote và reservation lưu bền SQLite. Transaction Immediate kiểm chứng hai claim đồng thời không thể vượt hạn mức. SQLite integrity/foreign key check đạt. |
| ASF-AI | PASS. Cấu hình OpenAI max_completion_tokens và OpenRouter max_price/no fallback được kiểm thử payload. Ghi nhận usage, chi phí báo cáo, hồi quy AI cục bộ 5/5. |
| ASF-ENG | PASS. Quote gắn prompt digest, provider/model và policy revision; claim ghi reservation trước transport, settle giữ khoản dự phòng khi lỗi và tính thêm usage cao hơn. |
| ASF-SEC | PASS. Mặc định network tắt, khóa API từ môi trường, endpoint HTTPS cố định, tắt redirect/retry. Quote sai prompt, hết hạn, replay và thay policy bị từ chối. Ledger không chứa prompt thô hoặc key. |
| ASF-QA | PASS. 56/56 Rust mặc định, 6/6 test theo fixture (5 model thật cục bộ + 1 mock ledger), kiểm thử cạnh tranh, USD/token, thiếu usage, báo cáo vượt mức và giao diện bản cài. |
| ASF-KM | PASS. Bốn phiên bản policy cùng hai reservation mô phỏng được lưu và phục hồi. Hạn mức đổi không làm mất lịch sử hoặc đặt lại tổng dự phòng. |
| ASF-UI | PASS. Lưu USD/token và rate, offline quote, chặn network, chặn USD/token độc lập, restart đúng policy và lịch sử. Hiển thị lịch sử phát hành M7. |
| ASF-REL | PASS. Build offline và NSIS 0.4.0; cài thử, xác minh hash, gỡ cài và đối chiếu snapshot dữ liệu trước/sau. Có bộ cài, manifest và bằng chứng. |

## Kiểm thử dự phòng và sử dụng

Giá thử nghiệm là 1,25 USD/1M token đầu vào và 2,50 USD/1M token đầu ra. Prompt `hello` có estimate 133 token đầu vào và giới hạn 512 token đầu ra, tổng 645. Khoản dự phòng làm tròn lên 167 + 1280 = 1447 micro-USD (0,001447 USD). Hai lần mô phỏng gồm một thành công (usage báo cáo 15 token) và một timeout giữ tổng 1290 token, 2894 micro-USD. Quote ngoại tuyến tiếp theo dự kiến tổng 1935 token, 4341 micro-USD. Các quote không được claim không cộng vào ledger.

Ca OpenRouter mô phỏng báo cáo chi phí 0,00210001 USD, được làm tròn lên 2101 micro-USD. Ledger tính mức cao hơn dự phòng và chặn quote tiếp theo với cap 2000 micro-USD. Hai claim đồng thời tranh phần ngân sách chỉ đủ một request cho đúng một kết quả thành công. Quote đã hết hạn, đã claim hoặc sai prompt/policy bị chặn trước transport. Khi không có usage, reservation còn hiệu lực; không tự hoàn tiền hoặc retry.

Đối với OpenAI, tham số max_completion_tokens bao gồm token đầu ra và reasoning. OpenRouter được cấu hình trần giá prompt/completion, không cho per-request fee và tắt fallback cấp provider trong payload. Tài liệu API và giá tham chiếu [OpenAI Chat Completions](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create), [OpenAI pricing](https://platform.openai.com/pricing/), [OpenRouter provider routing](https://openrouter.ai/docs/guides/routing/provider-selection) và [OpenRouter pricing](https://openrouter.ai/pricing/).

## Kiểm thử bản cài Windows thực tế

| Thao tác UI | Kết quả |
|---|---|
| Cài Studio 0.4.0 trên F | PASS, SHA-256 executable và registry đúng |
| Mở workspace copy, policy 1 và ledger mock | PASS, 0,002894/0,010000 USD và 1290/10000 token |
| Offline quote | PASS, 1447 micro-USD dự phòng, không ghi reservation |
| Yêu cầu live khi network tắt | PASS, hiển thị chặn và không gửi dữ liệu |
| Policy 2, USD cap 0,003 | PASS, quote bị chặn bởi USD |
| Policy 3, token cap 1290 | PASS, quote bị chặn bởi token |
| Policy 4, khôi phục cap và restart Studio | PASS, lịch sử và tổng dự phòng còn nguyên |
| Kiểm tra M7InstalledReport | PASS, run 1 Active và SHA-256 gói đúng |
| Gỡ cài | PASS, snapshot database và các gói không thay đổi |

Lần khởi chạy UIA đầu tiên hết thời gian nhận diện installation-status trong lúc WebView2 đang tải. Cây UI sau đó xác nhận văn bản và version đúng. Script kiểm thử được bổ sung polling khi khởi tạo; nghiệm thu tiếp tục trên bản cài đó và đạt. Sau gỡ cài, đăng ký thử nghiệm và executable đã được dọn, workspace còn nguyên.

SQLite cuối cùng có 4 policy, 5 quote và 2 reservation mô phỏng. Hai quote đã claim, ba quote ngoại tuyến chưa claim. Không có yêu cầu live. Kiểm thử 62/62 Rust tổng cộng, frontend PASS, build desktop PASS.

## Bàn giao

- Bộ cài `F:\AppDevelopment\Releases\ASF-M8\ASF-0.4.0-alpha\ASF-0.4.0-M8-setup.exe`.
- SHA-256 installer `2c6eec0db6e1271103a603cf81fd175490abcd4e4ec1a8b7aa6d47c2e0e4e6f7`.
- SHA-256 desktop `50fa7307dedc6c1bc0749c6f2cfb74934b91ed982e69b0648450efe210505669`.
- `release-manifest.json`, `budget-proof.json`, `README.txt`, `evidence` đi kèm.

## Phạm vi chi phí và giới hạn

M8 sử dụng giá người dùng nhập sau khi xác minh biểu giá model và lưu khoản dự phòng ước tính cục bộ. Estimate đầu vào bằng số byte UTF-8 cộng 128, không thay thế phép đếm token chính xác của provider. Phí thực tế có thể khác do tokenization, rate và các khoản tính phí của provider. Người dùng cần cấu hình thêm giới hạn tài khoản nhà cung cấp. Không gọi API tính phí trong nghiệm thu; transport live chưa được kiểm chứng bằng giao dịch trả phí. Bản cài alpha debug chưa ký số, dùng WebView2/Python/model có sẵn. Chưa tạo Git commit.

# ASF-M8 — Ngân sách AI cloud lưu bền và cổng phát hành yêu cầu

M8 kế thừa M7. Các phiên chuyên trách chưa đặt tiêu chí M8 riêng; phạm vi được lựa chọn từ nhiệm vụ điều phối AI, quản lý token/chi phí và bảo mật chưa hoàn thiện sau M7. Studio 0.4.0 có chính sách ngân sách theo workspace, định giá USD nhập từ bảng giá mà người dùng đã xác minh, báo giá ngoại tuyến cho prompt, reservation bền trước khi thực thi và nhật ký usage. Nghiệm thu không gửi yêu cầu API tính phí; transport thật giữ endpoint HTTPS cố định, transport mô phỏng chỉ có trong kiểm thử Rust.

| Phân hệ | Điều kiện nghiệm thu |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Chính sách phiên bản hóa, quote và ledger lưu trong SQLite; transaction phân bổ nguyên tử giữa tiến trình, giữ dữ liệu khi restart và tương thích M7. |
| [ASF-AI](#private-session-reference-omitted) | OpenAI và OpenRouter giữ routing hiện có, API payload theo provider, giới hạn đầu ra, OpenRouter max_price, diễn giải usage và chi phí báo cáo. Hồi quy mô hình cục bộ. |
| [ASF-ENG](#private-session-reference-omitted) | Cổng cloud duy nhất: quote khớp prompt/model/policy, claim giữ khoản dự phòng trước transport, ghi nhận thành công/thất bại và chặn vượt hạn mức. |
| [ASF-SEC](#private-session-reference-omitted) | Network mặc định tắt, API key lấy qua cấu hình môi trường, endpoint cố định TLS/no redirect/no retry; quote dùng một lần, hết hạn, chống replay và quote sai prompt; ledger không chứa prompt hay key thô. |
| [ASF-QA](#private-session-reference-omitted) | Kiểm thử USD integer, token cap, mất kết nối, usage thiếu/vượt, cạnh tranh claim, chính sách đổi, restart; mock transport đi qua cùng claim/settlement. |
| [ASF-KM](#private-session-reference-omitted) | Lưu lịch sử policy, quote và reservation theo provider/model, ghi count/ước lượng/chi phí trả về, giữ dữ liệu khi đổi version policy. |
| [ASF-UI](#private-session-reference-omitted) | UI cấu hình cap USD/token và giá, hiển thị budget/history, offline quote, chặn live khi tắt network; kiểm tra restart và cả hai loại cap bằng dữ liệu ledger mô phỏng. |
| [ASF-REL](#private-session-reference-omitted) | Build desktop và NSIS 0.4.0, thử UI trong bản cài với workspace source-free, gỡ cài bảo toàn ledger, manifest SHA-256 và tài liệu. |

## Phạm vi chi phí

USD được lưu theo micro-dollar nguyên, làm tròn khoản dự phòng lên từng thành phần. Người dùng nhập giá trần USD/1M token, không dùng bảng giá cố định hoặc gọi API để tra giá. Estimate đầu vào dựa trên số byte UTF-8 cộng 128, đầu ra 512. Khoản dự phòng cộng dồn, không hoàn lại tự động khi lỗi hoặc thiếu usage; usage quan sát cao hơn sẽ được tính thêm và có thể khóa các yêu cầu tiếp theo. Hạn mức là gate dự phòng cục bộ theo workspace, không phải bảo đảm hóa đơn nhà cung cấp. Người dùng cần đặt giới hạn chi phí ở tài khoản provider và kiểm tra biểu giá hiện hành. Không gọi API trả phí trong nghiệm thu.

Nguồn chính thức: [OpenAI pricing](https://platform.openai.com/pricing/), [Chat Completions API](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create), [OpenRouter provider routing](https://openrouter.ai/docs/guides/routing/provider-selection), [OpenRouter pricing](https://openrouter.ai/pricing/).

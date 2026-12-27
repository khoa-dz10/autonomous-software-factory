# ASF-M9 — Phân tích yêu cầu, duyệt hợp đồng và phát triển theo kế hoạch

M9 kế thừa M8. Các phiên chuyên trách chưa ấn định tiêu chí M9 riêng, nên chọn hạng mục Engine phân tích yêu cầu và lập kế hoạch từ mục tiêu ngôn ngữ tự nhiên. Studio 0.5.0 dùng AI cục bộ đề xuất một hợp đồng CLI trong registry calculator, temperature, text hoặc CSV report có cấu hình. Đề xuất được ràng buộc JSON grammar, kiểm tra kiểu và trường; người dùng duyệt rõ ràng để khởi chạy lượt sinh mã. Yêu cầu ngoài phạm vi được ghi trạng thái unsupported và không chạy theo workflow duyệt.

| Phân hệ | Điều kiện nghiệm thu |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Plan trạng thái lưu trong SQLite, liên kết nguyên tử plan/run và phục hồi planning gián đoạn, tương thích dữ liệu M8. |
| [ASF-AI](#private-session-reference-omitted) | Qwen/llama.cpp cục bộ đề xuất đúng các hợp đồng đã có với JSON grammar; chọn unsupported cho mục tiêu ngoài phạm vi ở ca kiểm chứng. |
| [ASF-ENG](#private-session-reference-omitted) | Phân tích mục tiêu → đề xuất → duyệt → sinh/test/đóng gói theo hợp đồng đã lưu → phát hành. Không cho thay spec khi duyệt. |
| [ASF-SEC](#private-session-reference-omitted) | Chỉ chấp nhận schema cố định, các trường allowlist, chặn command/path, spec vượt giới hạn, quote sai kiểu và duyệt sai project/goal/replay. AppContainer hiện có giữ nguyên. |
| [ASF-QA](#private-session-reference-omitted) | Kiểm thử plan invalid, unsupported, interrupt, replay, stale goal, manifest tamper; kiểm chứng mô hình thật chọn contract và release CSV. |
| [ASF-KM](#private-session-reference-omitted) | Lưu model response, goal snapshot, contract, approved plan provenance và linked run; giữ lesson và budget M8. |
| [ASF-UI](#private-session-reference-omitted) | Analyze project requirements, hiển thị proposal, hợp đồng, nút duyệt, lịch sử khôi phục sau restart, unsupported không có nút duyệt; nghiệm thu build và publish từ bản cài. |
| [ASF-REL](#private-session-reference-omitted) | Manifest schema 3 gắn plan id và goal SHA-256, build desktop/NSIS 0.5.0, thử run/package độc lập và bảo toàn workspace khi uninstall. |

Phạm vi M9 là lựa chọn và triển khai tự động các hợp đồng CLI đã có, yêu cầu tùy ý cần thêm contract/engine. Mô hình có thể đề xuất sai và người dùng duyệt nội dung hiển thị trước chạy. Không dùng API cloud trả phí. Bản cài local alpha chưa ký số với phụ thuộc M7.

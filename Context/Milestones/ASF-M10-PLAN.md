# ASF-M10 — Chạy thử ứng dụng đã phát hành trong Studio

M10 kế thừa M9. Các phiên chuyên trách chưa ấn định tiêu chí M10 riêng. Chọn hạng mục sử dụng và kiểm thử chấp nhận của sản phẩm sau phát hành. Studio 0.6.0 cho phép chọn đúng phiên bản đã publish và nhập dữ liệu theo từng hợp đồng CLI, chạy một lần trong AppContainer, xem kết quả và lịch sử cục bộ. Gói đã publish và active pointer được bảo toàn.

| Phân hệ | Tiêu chí nghiệm thu |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Preview là operation lưu bền, sử dụng lock workspace, trạng thái terminal và phục hồi lease gián đoạn; tương thích DB M9. |
| [ASF-AI](#private-session-reference-omitted) | Chạy thử sản phẩm AI đã phát hành bằng dữ liệu mới mà không gọi lại model; hồi quy planner và sinh mã cục bộ. |
| [ASF-ENG](#private-session-reference-omitted) | Gắn preview với project, run ID, profile, digest gói và input digest; chạy calculator, temperature, text, CSV paste; phân biệt hoàn thành và lỗi ứng dụng. |
| [ASF-SEC](#private-session-reference-omitted) | Không nhận command, đường dẫn hoặc artifact tùy ý. Kiểm tra schema, giới hạn đầu vào, manifest accepted và hash trước staging; AppContainer, deadline, cleanup, chặn gói thay đổi. |
| [ASF-QA](#private-session-reference-omitted) | Ca dữ liệu khác bộ qualification cho cả bốn profile, exit lỗi, sai profile/project/run, archive tamper, lock và recovery. Kiểm chứng bản cài thật. |
| [ASF-KM](#private-session-reference-omitted) | Lưu lịch sử preview, SHA256 gói, SHA256 input, trạng thái, output/exit và evidence isolation; dữ liệu nhập thô tạm thời dọn sau chạy. |
| [ASF-UI](#private-session-reference-omitted) | Chọn phiên bản đã publish, form đúng profile, xem stdout/stderr/exit và lịch sử sau restart. CSV nhập nội dung thay vì đường dẫn. |
| [ASF-REL](#private-session-reference-omitted) | Build offline, NSIS 0.6.0, nghiệm thu workspace M9 từ bản cài, kiểm tra active pointer và dữ liệu khi uninstall, bàn giao evidence và hash. |

Phạm vi bốn CLI hiện có. Output được ghi thành lịch sử cục bộ, có thể chứa dữ liệu nhập. Không gọi API cloud trả phí. Bản cài local alpha debug chưa ký số.

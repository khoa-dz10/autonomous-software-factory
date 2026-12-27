# ASF-M6 — Hợp đồng yêu cầu theo phiên bản và thay đổi chức năng CSV

M6 kế thừa cơ chế đa module và phát hành có kiểm thử của M4–M5. Các phiên chuyên trách chưa đặt tiêu chí M6 riêng, nên mốc này tập trung chuyển yêu cầu có cấu trúc thành phiên bản ứng dụng khác chức năng. Người dùng chọn cột số CSV (1–32 ký tự ASCII, bắt đầu bằng chữ) và độ chính xác 0–4 chữ số thập phân. Hợp đồng được bảo toàn ở kế hoạch, lượt kiểm thử và manifest phát hành. Phiên bản M4/M5 mặc định `value`, 2 chữ số tiếp tục hoạt động theo bộ hợp đồng cũ.

| Phân hệ | Điều kiện nghiệm thu |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | ReportSpec xác thực tại IPC, lưu bền theo lượt sinh và phiên bản; tương thích DB và gói M4/M5. |
| [ASF-AI](#private-session-reference-omitted) | Prompt sinh presentation theo độ chính xác, Core cục bộ sinh mã thật và bộ kiểm thử xác nhận khác biệt chức năng. |
| [ASF-ENG](#private-session-reference-omitted) | CLI tin cậy chọn đúng cột, AI sinh hai module, kiểm thử và đóng gói theo contract. |
| [ASF-SEC](#private-session-reference-omitted) | Giới hạn kiểu, ký tự, độ dài và precision; AST đúng định dạng, kiểm chứng wrapper và manifest mỗi phiên bản, AppContainer. |
| [ASF-QA](#private-session-reference-omitted) | Kiểm thử dữ liệu cột giả, cột thiếu/trùng, precision, hợp đồng giả mạo và hồi quy M3–M5; gói cũ/mới tái kiểm thử theo hợp đồng của chính nó. |
| [ASF-KM](#private-session-reference-omitted) | Chia bài học presentation theo precision; analysis tái sử dụng kiến thức chung. Bằng chứng lưu theo version. |
| [ASF-UI](#private-session-reference-omitted) | Chọn cột và precision, thấy contract ở plan/run/release, phát hành phiên bản khác chức năng và quay lui từ desktop. |
| [ASF-REL](#private-session-reference-omitted) | Manifest contract, qualification evidence, gói độc lập M6 và gói M5; kiểm chứng cùng dữ liệu cho hai kết quả khác nhau; build Windows ngoại tuyến. |

M6 nghiệm thu profile CSV có hợp đồng cấu hình. Các phần bộ cài desktop, chi phí cloud và lập trình ứng dụng tùy ý còn ở phạm vi các mốc sau. Dùng mô hình có sẵn, workspace kiểm thử riêng ở F và không gọi API trả phí.

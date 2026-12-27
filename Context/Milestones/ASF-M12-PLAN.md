# ASF-M12 — Cổng kiểm thử chấp nhận khi phát hành

M12 kế thừa M11. Các phiên chuyên trách chưa ấn định tiêu chí M12 riêng. Chọn bước tích hợp bộ ca chấp nhận vào publish/activate. Studio 0.8.0 chụp danh sách ca đang bật dưới lock, qualification chuẩn, thực thi từng ca bằng worker nhúng/AppContainer trên đúng archive dự định phát hành. Chỉ chuyển active pointer khi qualification và tất cả ca bật đạt. Nếu chưa có ca bật, qualification chuẩn vẫn áp dụng. Retest khi retry, không tái sử dụng verdict cũ. Lịch sử lưu gate và case verdict theo release operation, cùng digest.

| Phân hệ | Tiêu chí |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Snapshot gate lưu bền trước qualification, record tiến độ từng ca, recovery nested sandbox/input, active pointer chỉ commit khi đạt. Tương thích schema M11. |
| [ASF-AI](#private-session-reference-omitted) | Dùng lại sản phẩm AI cục bộ thật; candidate mới từ model và hồi quy planner/engine. Gate chỉ thực thi test. |
| [ASF-ENG](#private-session-reference-omitted) | Gate đúng run/profile/project/sha, check cả publish và activate, expected exit/stdout/stderr, retry sau archive; no case vẫn qualification. |
| [ASF-SEC](#private-session-reference-omitted) | Validate artifact/manifest, recheck digest sau gate, scope input như M11, AppContainer/deadline, cleanup, lỗi hạ tầng block; không cho bỏ qua ca đang bật. |
| [ASF-QA](#private-session-reference-omitted) | Test failed publish, retry pass, failed activation/rollback, success, no cases, recovery, integrity/tamper; UI bản cài thật đủ bốn profile và hồi quy. |
| [ASF-KM](#private-session-reference-omitted) | Gate snapshot case id, input digest, expected, actual, verdict, isolation evidence, lưu release operation và gate file, history giữ M11. |
| [ASF-UI](#private-session-reference-omitted) | Hiển thị gate, số case đạt/tổng, lý do lỗi và previous head; publish/activate/retry từ UI, lịch sử sau restart. |
| [ASF-REL](#private-session-reference-omitted) | Build offline NSIS 0.8.0, QA installation với workspace copy M11, giữ cài đặt thực tế, snapshot uninstall, manifest/evidence. |

Phạm vi bốn CLI có sẵn, ca kiểm thử theo project/profile. Gate tự động thực thi các ca đang bật. Case archived không tham gia gate sau đó. Dữ liệu input thô đã lưu tại case theo M11; tệp input tạm của gate được dọn. Không gọi cloud trả phí. Bản cài Windows alpha debug chưa ký số.

# ASF-M11 — Bộ kiểm thử chấp nhận tái sử dụng

M11 kế thừa M10. Các phiên chuyên trách chưa quy định tiêu chí M11 riêng. Chọn bước QA sử dụng ca kiểm thử do người dùng định nghĩa và chạy lại trên một phiên bản đã phát hành. Studio 0.7.0 lưu ca theo project/profile, input có cấu trúc, expected exit/stdout/stderr, phiên bản tạo ca, bật/tắt ca. Bộ ca đang bật áp dụng cho profile của phiên bản đã chọn. Mỗi lượt chạy lưu snapshot case ID, link preview và verdict. Không thay đổi active pointer, không tự gọi AI.

| Phân hệ | Điều kiện nghiệm thu |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Schema case/suite/result, atomic link preview/result, lock chung, đánh dấu interrupted khi crash, cleanup và tương thích workspace M10. |
| [ASF-AI](#private-session-reference-omitted) | Chạy lại sản phẩm AI hiện có, đủ bốn profile, hồi quy planner và model cục bộ thật. |
| [ASF-ENG](#private-session-reference-omitted) | Case bất biến ngoài bật/tắt, origin run, suite đúng project/profile và release digest; so sánh exit/stdout/stderr; mismatch không dừng các case còn lại, lỗi hạ tầng dừng suite và ghi skipped. |
| [ASF-SEC](#private-session-reference-omitted) | Reuse typed input/preview integrity/AppContainer của M10. Giới hạn 10 case bật mỗi project/profile, 50 case lưu mỗi project, tên và expected output có giới hạn; không nhận path/command. |
| [ASF-QA](#private-session-reference-omitted) | Test pass, mismatch, expected nonzero, rerun, disable/restore, sai project/profile, archive tamper, interrupted, chạy cùng case trên version khác. Rust/frontend/bản cài thật. |
| [ASF-KM](#private-session-reference-omitted) | Lưu input và kỳ vọng theo yêu cầu người dùng, suite/preview evidence, history khôi phục; giữ M10 preview, release, M9 provenance và M8 ledger. |
| [ASF-UI](#private-session-reference-omitted) | Save acceptance case từ form profile, xem kỳ vọng, Archive/Restore, Run acceptance suite, verdict từng case và history sau restart. |
| [ASF-REL](#private-session-reference-omitted) | Build offline NSIS 0.7.0, workspace M10 nâng cấp từ bản cài, snapshot bảo toàn khi uninstall, manifest và evidence. |

So sánh chính xác exit/stdout/stderr sau chuẩn hóa CRLF và bỏ tối đa một newline cuối của mỗi chuỗi. Case lưu dữ liệu nhập và output kỳ vọng cục bộ, history lưu actual output. Phạm vi bốn CLI. Không ghi đè case, người dùng có thể archive và tạo case mới. Không gọi cloud trả phí. Bản cài Windows alpha debug chưa ký số.

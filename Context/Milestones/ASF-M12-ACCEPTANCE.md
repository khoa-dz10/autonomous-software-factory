# ASF-M12 — Biên bản nghiệm thu

M12 hoàn thành trên ASF Studio 0.8.0. Phạm vi do nhóm triển khai xác định từ tám vai trò và bộ ca chấp nhận M11. Khi publish hoặc activate, Studio chụp danh sách ca đang bật cho dự án và profile dưới cùng khóa workspace. Sau kiểm thử chuẩn, Studio chạy từng ca trên đúng gói ứng dụng trong AppContainer. Chỉ khi cả hai bước đạt thì phiên bản mới được kích hoạt. Với profile chưa có ca bật, Studio áp dụng kiểm thử chuẩn.

| Vai trò | Kết quả nghiệm thu |
|---|---|
| ASF-ARC | PASS. Snapshot ca, tiến độ và verdict lưu theo release operation. Kiểm chứng phục hồi khi gián đoạn và dọn dữ liệu tạm trong thư mục ca. |
| ASF-AI | PASS. Mô hình cục bộ sinh calculator run 6 trực tiếp từ bản cài QA. Hồi quy planner và engine bằng mô hình thật đạt. |
| ASF-ENG | PASS. Cả publish và activate chạy bộ ca mới trên đúng phiên bản. Kiểm tra exit, stdout và stderr theo quy tắc M11, gồm ca mong đợi exit 2. |
| ASF-SEC | PASS. Worker nhúng xác minh gói và manifest. Gate kiểm tra SHA-256, chạy trong AppContainer, giới hạn thời gian và dọn input tạm. Manifest bị sửa và lỗi hạ tầng chặn activation. |
| ASF-QA | PASS. Frontend đạt, 62/62 kiểm thử Rust mặc định và 7/7 kiểm thử fixture đạt. Nghiệm thu bản cài qua 9 lượt release trên 4 profile. |
| ASF-KM | PASS. SQLite lưu danh sách ca, SHA-256 đầu vào, kỳ vọng, kết quả thực tế và bằng chứng thực thi. Tệp acceptance-gate.json đối chiếu khớp SQLite. Dữ liệu M11 và ledger M8 được bảo toàn. |
| ASF-UI | PASS. Release history hiển thị số ca đạt, trạng thái từng ca, lý do sai và phiên bản Active. Kiểm chứng archive, thử lại, rollback và khôi phục lịch sử sau restart. |
| ASF-REL | PASS. Build offline và đóng NSIS 0.8.0. Bản QA cài và gỡ trong định danh riêng. Hash executable của bản QA trùng build dùng cho bộ cài phát hành. Snapshot workspace và bản Studio đang cài đối chiếu khớp. |

## Kiểm chứng trên bản cài QA

| Operation | Thao tác | Kết quả |
|---:|---|---|
| 6 | Activate CSV run 2 với ca sai kỳ vọng đang bật | Bị chặn, 2/3 ca đạt. Run 2 vẫn Active. |
| 7 | Thử lại CSV run 2 sau khi archive ca sai | Đạt, 2/2 ca. Ca thiếu cột amount đạt đúng kỳ vọng exit 2. |
| 8 | Publish calculator run 6 với ca sai kỳ vọng đang bật | Bị chặn, 1/2 ca đạt. Run 3 vẫn Active. |
| 9 | Publish lại calculator run 6 sau khi archive ca sai | Đạt, 1/1 ca. Run 6 trở thành Active. |
| 10 | Rollback calculator về run 3 | Đạt, 1/1 ca. |
| 11 | Kích hoạt lại calculator run 6 | Đạt, 1/1 ca. |
| 12 | Activate temperature run 4 | Đạt, 1/1 ca. |
| 13 | Activate text run 5 | Đạt, 1/1 ca. |
| 14 | Activate CSV run 1 chưa có ca bật | Kiểm thử chuẩn đạt. |

Tổng cộng 9 lượt release đúng kỳ vọng, gồm 7 lượt được chấp nhận và 2 lượt bị chặn. Trong 12 lần thực thi ca chấp nhận, 10 lần đạt và cả 2 lần cố ý sai được phát hiện. Proof đối chiếu từng verdict, gói AppContainer, SHA-256, input tạm, release head, SQLite và snapshot trước/sau uninstall. Không phát sinh phí API.

Máy đang có Studio 0.6.0 tại F:/Test/Autonomous Software Factory. Đã nghiệm thu bằng NSIS QA với định danh riêng và cùng executable 0.8.0. Bộ cài phát hành được đóng gói và kiểm SHA-256. Nghiệm thu cài/gỡ áp dụng cho bộ QA. Đăng ký, đường dẫn và hash bản 0.6.0 đối chiếu khớp trước và sau nghiệm thu. Alpha debug Windows chưa ký số.

| Tệp | SHA-256 |
|---|---|
| ASF-0.8.0-M12-setup.exe | d2ed13ddf0caacc82944474a305366f84603846132d27f3f4de0cfa63143de70 |
| studio.exe | 530a358969d09a9cf0ff04ee9e72d88b62e9b8f2e31e13197c5c6c229683b96f |
| ASF-0.8.0-M12-QA-setup.exe | b7c52f6b00e443753511c9bc14eb4f17a529f16f7a078bfbebb79e4264d9f38e |

Bộ cài, gói calculator mẫu, manifest, gate-proof.json và bằng chứng nằm tại F:/AppDevelopment/Releases/ASF-M12/ASF-0.8.0-alpha.

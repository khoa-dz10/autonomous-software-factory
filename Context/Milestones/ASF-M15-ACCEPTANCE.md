# ASF-M15 — Nghiệm thu lưu gói bàn giao

**M15 hoàn thành, đạt 8/8 tiêu chí theo vai trò.**

M15 kế thừa bước xác minh M14. Studio 0.11.0 thêm **Verify and save handoff**. Studio xác minh lại bốn tệp theo mã SHA-256 do người gửi cung cấp. Các byte đã xác minh được ghi vào Releases/asf-received, trong thư mục mang tên mã gói. Nhận cùng gói lần nữa sẽ kiểm lại bản lưu trước khi báo đã có.

| Vai trò | Bằng chứng |
|---|---|
| ASF-ARC | Khóa workspace bao quanh thao tác lưu. Dùng chung luồng ghi tệp và đổi tên thư mục với M13. Kiểm chứng sau restart. |
| ASF-AI | Tiếp nhận sáu bản bàn giao của các ứng dụng đã sinh ở các mốc trước. Kiểm tra và lưu thực hiện cục bộ. |
| ASF-ENG | Sáu thư mục khớp từng byte với nguồn. Các phiên bản độc lập theo mã gói. Bản đã lưu vẫn dùng được lệnh Verify handoff của M14. |
| ASF-SEC | Từ chối nguồn đổi nội dung và mã sai. Giữ nguyên tệp ở đích đã bị sửa. Lưu từ cùng snapshot byte vừa xác minh. |
| ASF-QA | Kiểm thử chuyên biệt, hồi quy Rust và nghiệm thu trên bản cài QA. Sáu lượt nhận thuộc bốn CLI, nhận lại run 6 sau restart, kiểm tra nguồn và đích bị sửa. |
| ASF-KM | Giữ nguyên archive, manifest, verification.json và README. SQLite và phiên bản ứng dụng đang hoạt động đối chiếu khớp M14. |
| ASF-UI | Verify handoff và Verify and save handoff có phản hồi riêng. UI hiển thị thư mục lưu, nhận trùng và lỗi xung đột. |
| ASF-REL | Build desktop và NSIS chuẩn. Cài/gỡ qua bộ QA định danh riêng có cùng executable. Xác minh bản Studio 0.6.0 trên máy được bảo toàn. |

QA dùng sáu gói đã xác minh từ M14, gồm CSV run 1 và 2, calculator run 3 và 6, temperature run 4 và text run 5. Bản cài QA lưu đủ 6/6 gói. Sau restart, thử lưu lại run 6 và xác nhận dùng lại đúng thư mục. Sau đó thử thay đổi README ở đích thử nghiệm, Studio báo xung đột và giữ nội dung thay đổi. Khôi phục README mẫu và chạy Verify handoff trên bản lưu đạt. Bản nguồn có README sửa bị từ chối với lỗi SHA-256. Snapshot database trước/sau gỡ cài trùng snapshot M14.

Studio chỉ nhận thư mục bàn giao cục bộ và yêu cầu mã từ nguồn tin cậy. Thư mục nhận lưu bên ngoài danh sách release của các dự án. Kiểm thử này thực hiện trên Windows bằng NSIS QA riêng. Bộ cài phát hành là alpha debug chưa ký số.

| Tệp | SHA-256 |
|---|---|
| ASF-0.11.0-M15-setup.exe | b1a7dd4a69a4c101679977ed49c31994a907991cef8eda938841e2e114e13b49 |
| studio.exe | eeb99481ef7fb0ad049f95fd13db34cbfd8d3c240f022531b2accb880559467f |
| ASF-0.11.0-M15-QA-setup.exe | 191f66d862d8dcf1edfc224192932c6b224350c37bd64e22ec0886d5dffd28c1 |

Frontend PASS. Rust 63/63 mặc định và 7/7 fixture đạt, tổng 70/70. Vòng đầu ca phục hồi M5 đôi lúc nhận nhầm tệp lease tạm .pending-* rồi cố đọc sau khi đã đổi tên. Đã sửa bộ lọc của ca kiểm thử chỉ nhận tệp .json hoàn chỉnh. Lần chạy riêng và toàn bộ hồi quy sau sửa đều đạt. Bản cài đã nghiệm thu dùng cùng mã runtime. Log vòng lỗi và vòng chạy lại đi kèm.

Fixture vòng đầu đạt 6/7. Ca real_qa_prompt dùng prompt M1 chưa cấm eval và model trả eval, vi phạm assertion về phép cộng trực tiếp. Prompt fixture được làm rõ theo hợp đồng calculator hiện hành, giữ nguyên assertion. Lượt fixture sau đạt 7/7. Các log ban đầu và prompt mới đi kèm evidence.

# ASF-M15 checkpoint — HOÀN THÀNH

Studio 0.11.0 local alpha, PASS 8/8 vai trò. Repo F:/AppDevelopment/Projects/Studio. Phạm vi xem ASF-M15-PLAN.md.

- Verify and save handoff xác minh lại nguồn và ghi đúng snapshot của bốn tệp vào Releases/asf-received/<SHA-256>. Ghi nguyên tử dưới khóa workspace. Nhận trùng xác minh bản lưu. Bản bị sửa không bị ghi đè.
- Frontend PASS. Targeted nhận gói PASS. Rust 63/63 mặc định + 7/7 fixture = 70/70. Vòng mặc định đầu lỗi recovery M5 do test nhận nhầm tệp lease tạm .pending-*. Sửa bộ lọc test, giữ log ban đầu. Targeted recovery và full retry PASS. Mã runtime không đổi sau nghiệm thu QA.
- QA workspace copy M14. Lưu 6 gói, 4 profile, từng byte trùng bản nguồn. Nguồn sai bị chặn, đích sửa được giữ, nhận trùng sau restart, Verify lại bản đã lưu. SQLite trùng M14 và bản Studio 0.6.0 hiện có được bảo toàn.
- Release F:/AppDevelopment/Releases/ASF-M15/ASF-0.11.0-alpha. Installer ASF-0.11.0-M15-setup.exe SHA-256 b1a7dd4a69a4c101679977ed49c31994a907991cef8eda938841e2e114e13b49. Bộ chuẩn alpha debug chưa ký số. QA dùng cùng executable ở định danh riêng.
- Mẫu bản nhận, SHA mẫu, manifest, receipt-proof và evidence trong release. Log, fixtures và scripts tại F:/AppDevelopment/Testing/ASF-M15. Không còn bước M15 đang chạy.
Fixture vòng đầu đạt 6/7. Ca real_qa_prompt dùng prompt M1 chưa cấm eval và model trả eval, vi phạm assertion về phép cộng trực tiếp. Prompt fixture được làm rõ theo hợp đồng calculator hiện hành, giữ nguyên assertion. Lượt fixture sau đạt 7/7. Các log ban đầu và prompt mới đi kèm evidence.

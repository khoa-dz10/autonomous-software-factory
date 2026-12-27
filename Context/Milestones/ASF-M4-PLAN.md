# ASF-M4 — Engine đa module và khôi phục sandbox bị gián đoạn

M4 kế thừa M3 và mở rộng từ profile một hàm đến ứng dụng báo cáo CSV gồm hai module sinh độc lập bằng AI cục bộ, giao diện dòng lệnh tin cậy và gói thực thi có manifest. M4 đồng thời kiểm chứng phục hồi AppContainer sau khi worker bị cưỡng bức dừng.

| Phân hệ | Điều kiện nghiệm thu M4 |
|---|---|
| [ASF-ARC](#private-session-reference-omitted) | Kế hoạch module và hợp đồng được lưu bền. Trạng thái theo module, lịch sử compatible M3, xử lý gián đoạn và khóa giữa phiên. |
| [ASF-AI](#private-session-reference-omitted) | Sinh thật từng module qua Core cục bộ và sửa module bị lỗi bằng bằng chứng kiểm thử. Giữ nguyên module đã qua kiểm thử. |
| [ASF-ENG](#private-session-reference-omitted) | Profile báo cáo CSV gồm analysis.py, presentation.py và CLI tin cậy. Tạo, kiểm thử, assemble và đóng gói nhiều tệp. |
| [ASF-SEC](#private-session-reference-omitted) | Mã sinh vẫn bị giới hạn AST. Dữ liệu CSV chỉ được đọc qua wrapper trong Windows AppContainer. Lease sandbox ghi bền trước khi tạo, thu hồi đúng AppContainer và staging sau khi worker bị cưỡng bức dừng. |
| [ASF-QA](#private-session-reference-omitted) | Kiểm thử từng module, tích hợp CSV, gói thực thi và rollback/repair theo module. Kiểm thử thực tế lỗi module và SHA-256 chứng minh module còn lại không đổi. |
| [ASF-KM](#private-session-reference-omitted) | Ghi bài học sửa lỗi theo module/profile và truy xuất đúng module khi sinh lại, bảo toàn kiến thức M3. |
| [ASF-UI](#private-session-reference-omitted) | Chạy báo cáo CSV từ Tauri, xem module, trạng thái, kế hoạch và bằng chứng, phục hồi lịch sử sau restart. |
| [ASF-REL](#private-session-reference-omitted) | Gói .pyz đa tệp, manifest hash từng tệp, kiểm thử độc lập trong sandbox, phát hành mẫu CSV và báo cáo, build desktop offline. |

M4 tập trung vào ứng dụng đa module có hợp đồng chức năng rõ ràng. Tự phát triển phần mềm tùy ý, chi phí cloud theo tiền và bộ cài Windows tổng quát vẫn chưa nằm trong nghiệm thu. Không dùng API trả phí hoặc tải thêm mô hình.

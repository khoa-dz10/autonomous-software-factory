# M42 — Kiểm thử cục bộ Studio 0.37.0-alpha

Mã nguồn 165d291ce92c82b9d06c8c6d77089c378accf1bc, nhánh asf-m42 và main. Bằng chứng tại Testing/ASF-M42/frontend-qa và Testing/ASF-M42/release-qa. [CI Windows và kiểm tra phụ thuộc](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52286573694).

- npm test và bảy kịch bản Edge M32–M42 đạt. Thử thay đổi số lượt trong lúc dự tính ở 420 px và 1100 px, hai ngôn ngữ, 1, 15, 16 và 100.000 lượt. Đã kiểm tra 0, số âm, số lẻ, để trống, vượt giới hạn, thử lại sau lỗi, sửa lời nhắc trong lúc chờ, đổi mô hình và lưu chính sách. Số IPC khi nhập số lượt giữ nguyên. Ảnh và log xem plan-layout.log và plan-*.png.
- Hai kiểm thử Rust mới đạt. So sánh hai trần theo số lượt nguyên, giới hạn đồng thời, làm tròn từng thành phần theo từng báo giá, thay chính sách, đặt chỗ, quyết toán cao hơn và kiểm tra đọc thuần túy.
- npm audit 0 lỗ hổng. Cargo Audit và Deny đạt với cảnh báo field-offset 0.3.7 bị rút. Kiểm thử lease retry trên Windows đạt. CI bảo mật đạt.
- Sáu workspace sao chép từ QA M41. Kiểm tra SHA-256 khớp nguồn, PRAGMA integrity_check và foreign_key_check đạt trên cả sáu và workspace mô hình riêng. Chặn cloud trong thử nghiệm cục bộ. Đã ghi mã băm mô hình và llama-cli.exe vào runtime-sha256.json.
- Rust mặc định đạt 75, lỗi 0, bỏ qua 7. Chạy bổ sung sáu ca AI cục bộ đạt 6/6 và ca ledger giả lập đạt 1/1. CI hai job đạt, đã tải và kiểm tra digest hai gói bằng chứng 18047601570 và 18045952473.
- NSIS chuẩn/QA cùng payload SHA-256 `ba0dd57d55604c0297b07526705e33852dfb0ee67790993f3efc91d3b682540b`; khác tên và định danh sản phẩm. Hai ngôn ngữ cài đặt đạt. Cài/gỡ QA riêng thành công; workspace thực và bản cài hiện hữu có SHA-256/snapshot không đổi.
- Sáu workspace M41 mở 12 lượt trên desktop cài QA, history/manual/chain/equal/filters/results, kiểm tra restart, cô lập dự án, SQLite đều đạt.
- Mô hình cục bộ phản hồi tiếng Anh/Việt. Native ước tính 643 token và 1.155 micro-USD, 15 lượt dùng 9.645 token và còn 355; 16 lượt thiếu 288 token. SQLite và số quote/reservation trước/sau ước tính giữ nguyên. Sau chủ động tạo quote ngoại tuyến số lượng (1,0). Lần đầu script UIA không tìm thấy AutomationId của đoạn văn; tree chứng minh nội dung đúng, sửa locator sang nhóm ai-plan-budget rồi chạy lại đạt. Không sửa mã nguồn.
- API trả phí và nâng cấp tại chỗ chưa kiểm thử.

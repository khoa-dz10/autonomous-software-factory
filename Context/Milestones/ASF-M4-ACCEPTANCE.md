# ASF-M4 — Biên bản nghiệm thu kỹ thuật

**M4 đạt 8/8 phân hệ trong phạm vi Engine đa module và phục hồi sandbox sau gián đoạn.**

M4 triển khai theo [kế hoạch tám phân hệ](ASF-M4-PLAN.md), kế thừa M3. Ứng dụng báo cáo CSV là ca nghiệm thu nhiều module, gồm `analysis.py` và `presentation.py` được sinh độc lập bằng Qwen2.5-Coder cục bộ, `report.py` đọc CSV qua giao diện CLI tin cậy và `csv-report.pyz` chứa ba tệp thực thi.

## Nghiệm thu theo phân hệ

| Phân hệ | Kết quả |
|---|---|
| ASF-ARC | PASS. Kế hoạch và trạng thái theo module lưu bền. Lịch sử M3 run 14 được đọc từ bản cơ sở dữ liệu M3 đã sao chép, SQLite integrity và foreign key đều đạt. |
| ASF-AI | PASS. Sinh cả hai module bằng mô hình thật. Kiểm thử sửa module analysis trên lỗi có chủ đích đạt 6/6, giữ nguyên SHA-256 của presentation qua hai lượt. |
| ASF-ENG | PASS. Điều phối lập kế hoạch, sinh mã, xác thực, chạy thử từng module, tích hợp CSV, sửa có chọn lọc và đóng gói nhiều tệp. |
| ASF-SEC | PASS. Xác thực AST, kiểm thử AppContainer không capability, ghi lease trước tạo profile và phục hồi sau khi worker đang có process sandbox bị cưỡng bức dừng. |
| ASF-QA | PASS. 47 kiểm thử Rust mặc định, 5 kiểm thử AI thực tế và kiểm thử lặp lại M4 trên mã cuối. 27/27 kiểm thử ứng dụng và 1/1 kiểm thử độc lập. |
| ASF-KM | PASS. Bài học analysis được lưu riêng theo profile/module ở run 19 và 23, được truy xuất khi sinh run 24. Bài học presentation ở lượt sinh cuối rỗng, xác nhận phân vùng kiến thức đúng. |
| ASF-UI | PASS. Tauri tạo dự án, chạy Build CSV report, hiển thị hai module đạt và khôi phục chính run 24 cùng kế hoạch sau restart. |
| ASF-REL | PASS. Build desktop offline. Gói .pyz có SHA-256 và manifest từng tệp, kiểm tra nội dung archive trùng các nguồn đã nghiệm thu, chạy độc lập đúng kết quả. |

## Kiểm thử thực tế

| Hạng mục | Đạt |
|---|---:|
| Module analysis | 6/6 |
| Module presentation | 4/4 |
| Tích hợp CLI đọc CSV | 8/8 |
| Gói .pyz | 9/9 |
| Dữ liệu độc lập ngoài bộ fixture | 1/1 |
| Từ chối mẫu AST bị cấm và lease giả mạo | 8/8 |
| Rust mặc định trên bản cuối | 47/47 |
| Rust yêu cầu mô hình thật | 5/5 |
| Kiểm thử lặp lại sửa module M4 sau chỉnh prompt | 1/1 |
| TypeScript build và kiểm tra JavaScript | PASS |

Lượt tạo dự án từ Tauri cuối cùng run 24 được chấp nhận ngay ở lần 1, thời gian Engine 43,957 giây. RAM lấy mẫu cây tiến trình đạt đỉnh 2,06 GiB qua 54 lần lấy mẫu. Gói thực thi được nghiệm thu trong AppContainer với 28 tiến trình đã xác minh token. Lượt chạy gói độc lập cũng xác minh token và dọn profile thành công.

Lượt UI 22 ban đầu thất bại do AI thêm dòng trắng vào phần trình bày, kể cả khi sửa tự động. Hợp đồng sinh mã được làm rõ về bốn ký tự xuống dòng và không có dòng trắng đầu/cuối. Ngữ cảnh sửa lỗi bổ sung stdout thực tế và mã thoát, bên cạnh đầu ra mong đợi. Các bằng chứng trước sửa được giữ trong `evidence/ui-initial`.

## Sửa lỗi theo module

Ca kiểm chứng cuối run 23 cung cấp chủ đích analysis sai công thức trung bình và presentation đúng. AI cục bộ sửa analysis bằng kết quả kiểm thử, từ 4/6 lên 6/6. Presentation đạt 4/4 ở cả hai lượt và có cùng SHA-256 `72d259391ba6b251f78a720922798b429e68875f774bb2179223f65dd2af2c07`. Engine thực hiện ba lần cung cấp mã gồm hai ứng viên ban đầu và một lần sửa analysis. Gói sau sửa đạt 9/9. Lượt UI 24 sau đó sử dụng bài học analysis và tự sinh cả hai module bằng mô hình thật.

## Phục hồi AppContainer

Kiểm thử `interrupted_active_sandbox_is_recovered` tạo AppContainer có process đang hoạt động và cưỡng bức dừng worker dưới Job Object. Lượt chạy chuyển sang `interrupted`, Engine phục hồi lease, xác nhận tiến trình đã kết thúc trước dọn, xoá profile và staging thuộc lượt thử. Khôi phục lặp lại an toàn. Trên lần kiểm thử cuối, PID thu hồi là 5320 và các trường `process_ended_before_cleanup`, `profile_cleanup`, `staging_cleanup` đều true. Lease giả mạo nhằm trỏ ra ngoài thư mục sandbox bị từ chối, tệp kiểm chứng bên ngoài còn nguyên. Bằng chứng nằm trong `evidence/rust-test-final.log` và `evidence/negative-tests.json`.

Tài liệu nền tảng Windows [DeleteAppContainerProfile](https://learn.microsoft.com/windows/win32/api/userenv/nf-userenv-deleteappcontainerprofile).

## Bàn giao

- Desktop executable `F:\AppDevelopment\Projects\Studio\src-tauri\target\debug\studio.exe`.
- SHA-256 desktop `f02854f5dd63b2f9ec37be46c584d4cd465e4553f0295aaeb2bd63c2cb23c31e`.
- Gói ứng dụng và mã nguồn kiểm chứng `F:\AppDevelopment\Releases\ASF-M4\workspace-13ba65e9-run-24`.
- SHA-256 gói `770cbf87e1906c6d156b66b300cdc21c703776832df2aab8d319f3a12f567ed0`.
- Manifest tệp nguồn trong `verification.json` và `independent-proof.json`.
- Dữ liệu thử độc lập `sample.csv`, kết quả `sample-report.txt`. Count 4, Total 200.00, Min -20.50, Max 120.50, Average 50.00.
- Chạy mẫu với `python csv-report.pyz sample.csv` (Python 3.12 trở lên).

## Phạm vi nghiệm thu

M4 chọn báo cáo CSV làm ứng dụng đa module có hợp đồng chức năng xác định và bổ sung thu hồi sandbox khi worker bị cưỡng bức dừng. Các mục tiêu ứng dụng tùy ý, định giá cloud theo tiền và bộ cài Windows hoàn chỉnh vẫn nằm ngoài phạm vi mốc này. Không phát sinh phí API. Dữ liệu chạy kiểm chứng nằm trong workspace riêng trên ổ F, cơ sở dữ liệu dự án gốc được giữ nguyên. Chưa tạo Git commit.

# ASF-M13 — Nghiệm thu gói bàn giao

**Hoàn thành M13, đạt 8/8 tiêu chí vai trò.**

M13 đưa lệnh **Export run** vào ASF Studio 0.9.0. Phạm vi được chọn từ tám vai trò kế thừa M12. Studio đối chiếu zipapp và manifest với phiên bản đã publish, rồi tạo thư mục trong release/asf-exports. Gói bàn giao gồm zipapp, manifest gốc, hướng dẫn và tóm tắt kiểm thử của lần publish. Tóm tắt chứa số ca và trạng thái, giữ dữ liệu ca kiểm thử trong workspace.

| Vai trò | Kết quả |
|---|---|
| ASF-ARC | Xuất bằng đổi tên thư mục đã ghi đủ tệp trên cùng volume, dưới khóa workspace. Xuất lại xác minh đầy đủ bốn tệp. |
| ASF-AI | Sáu ứng dụng đã sinh ở các mốc trước chạy độc lập bằng Python. Export không cần gọi mô hình. |
| ASF-ENG | Xuất đúng archive theo project, run ID và operation publish, gồm calculator run 3 đã inactive. |
| ASF-SEC | Kiểm tra hash và manifest trước khi xuất. Thử nghiệm từ chối project/run sai, manifest nguồn bị sửa và thư mục bàn giao đã sửa. |
| ASF-QA | Frontend, kiểm thử chuyên biệt và nghiệm thu sáu gói trên bốn CLI. Rust đạt 62/62 ca mặc định và 7/7 fixture, tổng 69/69. Toàn bộ log hồi quy đi kèm bộ phát hành. |
| ASF-KM | Manifest gốc giữ provenance. Tóm tắt Verification dùng bằng chứng publish. Run 6 hiển thị qualification 8 ca và acceptance gate 1/1. Các bản trước M12 giữ qualification tương ứng. |
| ASF-UI | Nút Export run xuất sáu phiên bản và hiển thị thư mục. Sau restart, xuất lại run 6 trả kết quả đã xác minh gói hiện có. |
| ASF-REL | NSIS 0.9.0 build offline. UI nghiệm thu với NSIS QA định danh riêng, cùng executable. Workspace đối chiếu trùng snapshot M12 và bản Studio 0.6.0 được bảo toàn. |

| Run | Ứng dụng | Kết quả chạy từ thư mục độc lập |
|---:|---|---|
| 1, 2 | CSV report | Hai giá trị 1.25 và 2.25 cho Total 3.500 và Average 1.750. |
| 3, 6 | Calculator CLI | 17 + 26 cho 43.0. |
| 4 | Temperature converter | 20°C cho 68.0°F. |
| 5 | Text utility | Đà Nẵng chuyển thành ĐÀ NẴNG. |

Cả sáu lượt chạy kết thúc với exit 0 và stderr rỗng. Snapshot SQLite trước/sau QA khớp hoàn toàn. Hash registry snapshot và executable của bản 0.6.0 trước/sau QA được đối chiếu. Nghiệm thu cài và gỡ áp dụng cho bộ QA. Bộ cài phát hành được build và xác minh SHA-256, là bản Windows alpha debug chưa ký số.

| Tệp | SHA-256 |
|---|---|
| ASF-0.9.0-M13-setup.exe | 4107fa0e4e2c89c3d599186c077feaa9d9f92cfa72a7379517e8318bdcce1521 |
| studio.exe | cb74192cf27b22da50fb219fb1354302942f3a05874aa51c226bebb1eb3c747e |
| ASF-0.9.0-M13-QA-setup.exe | d52d6043e47327b7b35594189b247c043fd817b43f8b9051eee4375a81052b76 |

# ASF-M3 — Biên bản nghiệm thu kỹ thuật

**M3 đạt 8/8 phân hệ trong phạm vi Engine đa profile CLI và AppContainer Windows.**

M3 được triển khai dựa trên [kế hoạch theo tám phiên chuyên trách](ASF-M3-PLAN.md), kế thừa kết quả M2 và sử dụng chung ASF Core. Phiên bản hiện tại mở rộng từ calculator sang chuyển đổi nhiệt độ và xử lý văn bản Unicode. Cả ba profile được chạy trực tiếp từ giao diện Tauri và phục hồi lịch sử sau restart.

## Nghiệm thu theo phân hệ

| Phân hệ | Kết quả |
|---|---|
| ASF-ARC | PASS. Registry ba profile, IPC thống nhất, SQLite integrity OK. Lịch sử M2 còn đọc được. Một lượt chạy bị dừng thực tế được nhận diện là interrupted. |
| ASF-AI | PASS. Qwen2.5-Coder chạy cục bộ, sinh mã cho cả ba profile và sửa lỗi thật. Nhiệt độ lấy mẫu mã 0,2 giúp giảm đầu ra không phù hợp. |
| ASF-ENG | PASS. Một Engine nhận hợp đồng profile, sinh mã, xác thực cấu trúc, kiểm thử, sửa hoặc sinh lại khi cần và đóng gói. |
| ASF-SEC | PASS. Mỗi tiến trình mã sinh được xác minh token AppContainer trước khi chạy, không capability mạng, có giới hạn tạo tiến trình con, timeout và Job Object. Các phép thử đọc/ghi tệp riêng và kết nối loopback bên ngoài bị từ chối. Runtime staging chỉ đọc. |
| ASF-QA | PASS. Kiểm thử chức năng của cả ba profile và kiểm thử sửa lỗi thật đạt, giữ bằng chứng thất bại và sản phẩm đã nghiệm thu trước đó. |
| ASF-KM | PASS. Bài học được lưu và lấy theo profile. Kiểm thử truy xuất chứng minh không trộn profile. Ba bài học sửa lỗi M3 lưu bền trong SQLite. |
| ASF-UI | PASS. Ba nút build profile chạy đúng loại ứng dụng. Cả ba lượt nghiệm thu cuối cùng được chấp nhận ngay lần sinh mã đầu tiên và khôi phục trạng thái sau restart. |
| ASF-REL | PASS. Build Windows ngoại tuyến, ba gói .pyz có SHA-256, kiểm thử trực tiếp trong AppContainer và kiểm thử độc lập đều đạt. |

## Chạy thật từ giao diện

| Profile | Mã nguồn | Gói | Engine runtime | RAM cây tiến trình lấy mẫu |
|---|---:|---:|---:|---:|
| calculator | 6/6 | 7/7 | 27.93 giây | 2.05 GiB |
| temperature | 6/6 | 7/7 | 12.29 giây | 2.06 GiB |
| text | 6/6 | 7/7 | 10.92 giây | 2.06 GiB |

Tổng 18/18 kiểm thử chức năng, 21/21 kiểm thử gói, 3/3 kiểm thử độc lập. Kiểm thử độc lập sử dụng thêm các phép tính 21 × 4 = 84, 104°F = 40°C và phép đổi hoa Unicode.

## AI tự sửa lỗi thật

| Profile | Trước sửa | Sau sửa | Gói sau sửa |
|---|---:|---:|---:|
| calculator | 5/6 | 6/6 | 7/7 |
| temperature | 3/6 | 6/6 | 7/7 |
| text | 4/6 | 6/6 | 7/7 |

Rust đạt 45/45 kiểm thử mặc định và 4/4 kiểm thử mô hình thật chạy riêng, tổng 49/49. TypeScript và JavaScript đều PASS. Không phát sinh phí API và sử dụng mô hình đã có sẵn.

## Bảo mật

- Mỗi lượt UI cuối cùng kiểm chứng 14 tiến trình AppContainer. Tổng 42 tiến trình qua ba lượt chạy.
- Token được kiểm tra trước khi resume. Không có capability mạng, tạo tiến trình con bị hạn chế và các handle kế thừa được liệt kê cụ thể.
- Phiên thử nghiệm chứng minh tệp thử nghiệm riêng ngoài sandbox không thể đọc/ghi. Loopback có đối chứng kết nối thành công từ host và bị chặn trong sandbox. Runtime staging đọc được và ghi bị từ chối.
- Bảy mẫu mã ngoài phạm vi bao gồm eval, import mạng, truy cập tệp, vòng lặp, thuộc tính và fence mơ hồ bị từ chối trước thực thi.
- Profile tạm và staging được dọn sau các lượt chạy hoàn tất đã kiểm chứng. Worker không fallback sang thực thi ngoài AppContainer.

Tài liệu nền tảng Windows [Launch an AppContainer](https://learn.microsoft.com/windows/win32/secauthz/implementing-an-appcontainer) và [AppContainer isolation](https://learn.microsoft.com/en-us/windows/win32/secauthz/appcontainer-isolation).

## Sản phẩm bàn giao

- Ứng dụng Windows `F:\AppDevelopment\Projects\Studio\src-tauri\target\debug\studio.exe`.
- SHA-256 ứng dụng `153c096fa92a3ba3f8bc375dfd9a1ded5e394a6408936646653ad59bf5cfc775`.
- Gói Calculator, Temperature và Text utility cùng manifest ở `F:\AppDevelopment\Releases\ASF-M3\workspace-48c420cf`.
- Bằng chứng đầy đủ, mã AI và kết quả trước/sau sửa trong `F:\AppDevelopment\Releases\ASF-M3\workspace-48c420cf\evidence`.

## Phạm vi

M3 nghiệm thu ba profile CLI có hợp đồng kiểm thử xác định, thực thi AppContainer và điều phối tích hợp trên Windows. Khả năng tự tạo ứng dụng tùy ý, cơ chế định giá API cloud theo tiền, gói cài đặt Windows hoàn chỉnh và dọn AppContainer sau khi cưỡng bức dừng worker trong lúc sandbox hoạt động chưa được nghiệm thu ở mốc này. Các gói CLI cần Python 3.12 trở lên. Dữ liệu kiểm thử nằm trong workspace riêng trên ổ F. Chưa tạo Git commit.

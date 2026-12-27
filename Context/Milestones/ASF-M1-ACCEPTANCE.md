# ASF-M1 — Biên bản nghiệm thu kỹ thuật

**Kết quả 8/8 phân hệ đạt mục tiêu M1 (100%).**

Mốc M1 được nghiệm thu trong phạm vi chu trình phát triển ứng dụng máy tính CLI mẫu. Công việc được tiếp tục trực tiếp tại kho mã nguồn hiện có ở `F:\AppDevelopment\Projects\Studio`, từ trạng thái 5/8 phân hệ đã được nghiệm thu trong phiên điều phối trước.

## Kết quả theo phân hệ

| Phân hệ | Kết quả nghiệm thu |
|---|---|
| ASF-ARC | PASS. Kiểm thử cấu trúc dự án, đường dẫn chuẩn, cách ly đường dẫn và SQLite. |
| ASF-AI | PASS. Qwen2.5-Coder 1.5B chạy cục bộ và sinh mã thực tế qua ASF Core. |
| ASF-ENG | PASS. Một lệnh tạo mã, kiểm tra AST, chạy 6/6 kiểm thử và đóng gói. |
| ASF-QA | PASS. Tái hiện lỗi 5/6, AI sinh bản sửa mới và kiểm thử độc lập đạt 6/6. |
| ASF-UI | PASS. Nghiệm thu Runtime 13/13 ở phiên trước. Build hiện tại khởi chạy với tiêu đề ASF, WebView2 hoạt động, SQLite nguyên vẹn và trạng thái dự án vẫn là 1 sau restart. |
| ASF-SEC | PASS trong phạm vi M1. Kiểm tra khóa API không truyền xuống tiến trình con, chặn cloud mặc định, giới hạn bộ đệm, đường dẫn và cây tiến trình. Mã mẫu nguy hiểm bị từ chối 5/5. |
| ASF-KM | PASS. Lưu bằng chứng sửa lỗi vào SQLite, mở lại và đưa bài học vào prompt của lần sinh mã mới. |
| ASF-REL | PASS. Build Windows thành công. Đóng gói zipapp mẫu, kiểm thử trực tiếp gói 6/6 và xác nhận độc lập 12 × 8 = 96. |

## Kiểm thử và tài nguyên

- Rust 43/43 kiểm thử thông thường đạt. Kiểm thử mô hình cục bộ được chạy riêng và đạt 1/1. Tổng 44/44, không lỗi.
- TypeScript và kiểm tra cú pháp JavaScript đạt. Build Rust ngoại tuyến sử dụng Cargo lock và một luồng build.
- Thời gian một lượt E2E có đóng gói và kiểm thử gói khoảng 26.80 giây.
- RAM working set toàn cây tiến trình cao nhất lấy mẫu 1.68 GiB qua 245 mẫu.
- Working set đỉnh của engine 1.65 GiB.
- Bộ nhớ cam kết đỉnh của Job Object suy luận 858.03 MiB. Hạn mức bộ nhớ cam kết của job suy luận 3 GiB, runner kiểm thử 4 GiB. Kiểm thử thực tế xác nhận tiến trình kết thúc khi đóng job.
- Chi phí API 0 USD. Cloud bị vô hiệu hóa mặc định và mô hình có sẵn được sử dụng.

## Sản phẩm và hồ sơ

- Sản phẩm mẫu `F:\AppDevelopment\Releases\ASF-M1\run-gucrgpyo\calculator.pyz`.
- SHA-256 gói sản phẩm `7afc19f860f20f3f18fb2db946b1dbf95146396438e5cdf49532615408c28676`.
- Executable ASF Windows (debug build) `F:\AppDevelopment\Projects\Studio\src-tauri\target\debug\studio.exe`.
- SHA-256 executable `3e42d69de1cefc36de638173e6469e5ceb54363898b865dd2caf2e1d7467688f`.
- Kho kiến thức `F:\AppDevelopment\Knowledge\asf-m1.sqlite3`.
- Toàn bộ nhật ký, prompt, mã AI, kết quả QA và bằng chứng nghiệm thu được lưu tại `F:\AppDevelopment\Releases\ASF-M1\run-gucrgpyo`.

## Phạm vi nghiệm thu

M1 chứng minh chu trình kỹ thuật trên bài toán calculator CLI có phạm vi hạn chế. Việc thực thi mã tùy ý cần sandbox tổng quát cấp hệ điều hành. Giới hạn chi phí API theo tiền và tích hợp luồng E2E vào giao diện desktop chưa được nghiệm thu. Gói mẫu cần Python 3.12 trở lên. Những giới hạn này được ghi nhận để giữ đúng phạm vi mốc M1.

Mã nguồn và các bằng chứng trước đó vẫn nằm trong kho dự án hiện có. Chưa tạo Git commit cho thay đổi của phiên này.

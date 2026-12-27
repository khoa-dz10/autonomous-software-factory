# ASF-M2 — Biên bản nghiệm thu kỹ thuật

**Kết quả M2 đạt 8/8 phân hệ trong phạm vi tích hợp Engine calculator CLI.**

Căn cứ nhiệm vụ ENG-M2 và các vai trò đã phân công trong dự án, [kế hoạch M2](ASF-M2-PLAN.md) được triển khai trực tiếp trên mã nguồn hiện có. Engine chính thức đã được nối vào Tauri và sử dụng chung ASF Core với M1.

## Nghiệm thu theo phân hệ

| Phân hệ | Kết quả thực tế |
|---|---|
| ASF-ARC | PASS. SQLite ghi trạng thái Engine theo dự án. Kiểm thử xác nhận khóa giữa phiên chạy, phát hiện gián đoạn và khôi phục trạng thái. |
| ASF-AI | PASS. Mô hình Qwen2.5-Coder cục bộ sinh mã và sửa lỗi qua ASF Core. Bộ trích xuất nhận đúng một khối Python duy nhất giữa phần giải thích. |
| ASF-SEC | PASS trong phạm vi profile calculator. AST từ chối mã ngoài phạm vi. Tiến trình worker dùng Job Object 512 MiB, môi trường allowlist, timeout và kiểm tra đường dẫn. |
| ASF-ENG | PASS. Tạo mã, kiểm thử, xử lý một lần sửa hoặc sinh lại, đóng gói và ghi chứng cứ trong một lượt chạy từ Tauri. |
| ASF-QA | PASS. Lỗi cộng có kiểm soát được kiểm thử 5/6 trước sửa. AI thật tạo bản sửa và đạt 6/6 sau sửa, gói sản phẩm đạt 7/7. Bản thất bại và bằng chứng được giữ lại. |
| ASF-KM | PASS. Bài học M1 được sử dụng. Bài học từ lượt sửa thành công số 4 được lưu SQLite và đưa vào prompt của lượt UI số 5. Integrity check OK. |
| ASF-UI | PASS. Tạo dự án từ giao diện Windows thật, chạy Engine từ nút Build calculator, theo dõi kết quả và mở lại sau restart. |
| ASF-REL | PASS. Windows build ngoại tuyến thành công, gói .pyz kiểm thử 7/7 và phép tính độc lập 12 × 8 = 96. |

## Bằng chứng định lượng

- Rust 44/44 bài kiểm thử mặc định đạt và hai kiểm thử AI thật chạy riêng đạt 2/2. Tổng 46/46, không có lỗi.
- TypeScript và JavaScript PASS. Cargo test và Cargo build chạy offline với lockfile, mỗi lần một job.
- UI lượt cuối có 2 lần sinh hoặc sửa mã. Thời gian Engine 20.28 giây.
- RAM working set đỉnh lấy mẫu toàn cây UI và Engine khoảng 2.06 GiB qua 27 mẫu.
- Bản sửa thật qua Engine mất 11.37 giây, từ 5/6 tới 6/6.
- Gói thử nghiệm được kiểm chứng độc lập 7/7 và có SHA-256 xác nhận.
- Phí API phát sinh 0 USD. Sử dụng mô hình cục bộ có sẵn.

## Hiện vật

- Ứng dụng Windows `F:\AppDevelopment\Projects\Studio\src-tauri\target\debug\studio.exe`.
- SHA-256 ứng dụng Windows `02ce0eb7e7d236e15e218ffb6bee894164a445f2884094cfec031cd2ddc7e270`.
- Sản phẩm M2 `F:\AppDevelopment\Releases\ASF-M2\workspace-a119a0f1-run-5\calculator.pyz`.
- SHA-256 gói mẫu `3541a8f15ebd2d15bd62e3f724a1ee7b0ee7376a1ee625384e1e536cd09f6df4`.
- Thư mục bằng chứng `F:\AppDevelopment\Releases\ASF-M2\workspace-a119a0f1-run-5` và `F:\AppDevelopment\Testing\ASF-M2`.

## Phạm vi và trạng thái mã nguồn

M2 nghiệm thu profile calculator CLI chính thức và luồng giao diện tích hợp. Sandbox tổng quát cấp hệ điều hành để chạy mã tùy ý, profile đa dạng và giới hạn tiền API cloud chưa nằm trong phạm vi được nghiệm thu. Quy trình đã chặn các lần đầu ra không phù hợp và giữ lịch sử thất bại. Sản phẩm mẫu cần Python 3.12 trở lên. Kiểm thử desktop dùng workspace độc lập, mô hình được liên kết cứng trên ổ F. Chưa tạo Git commit.

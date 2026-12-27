# M30 — Nghiệm thu chọn ca đối chiếu

Studio 0.25.0, bản phát triển Windows trên nhánh asf-m30, xuất phát từ 27a2e21. Dữ liệu kiểm tra ở Testing/ASF-M30. Bản desktop được biên dịch bằng cargo build --locked --manifest-path src-tauri/Cargo.toml -j 1. SHA-256 của studio.exe là bca0fc3493dd46d109bb8d92c244478a46ba000a39f517b7b5d9fd6aac6db8fa.

## Kiểm tra trên ứng dụng Windows
Dùng pilot.ps1 với UI Automation, hai lần mở độc lập cho mỗi bản sao M29. Đối chiếu pilot-result.json với SQLite bằng verify-pilot.py.

| Dữ liệu | Thao tác và kết quả |
|---|---|
| chain | Mở ca 19 tại 18. Chọn trực tiếp 15, rồi 17. Đi lùi tới 16, 15, thu gọn và mở lại ở 15. Đi tới 16, 17, 18. Kết quả khớp stdout, stderr, mã thoát 0/2, ký tự đ và cuối chuỗi. Đổi dự án xóa bảng so sánh cũ. |
| equal | Từ 20 chọn thẳng 15. Hai ca trùng kỳ vọng. Later tới 16 hiện chênh lệch, Earlier về 15 hiện lại kết quả trùng. |
| history | Đối chiếu 12 với 15 và xem nguồn operation 19. Ca cũ thiếu liên kết và dự án khác không có nút so sánh sai. |
| manual | Đối chiếu 15 với 16. Ca sửa tay có một tiền nhiệm nên giao diện chỉ hiển thị kết quả. |

Cả bốn tệp SQLite khớp SHA-256 trước và sau với bộ dữ liệu gốc, integrity_check trả ok và foreign_key_check trả 0 hàng. Đã đối chiếu liên kết revision và đầu ra với SQLite chỉ đọc.

## Kiểm tra lỗi và hồi quy
- Edge với IPC mô phỏng trong browser.py. Mở 19, kiểm tra thứ tự 18/17/16/15 và loại ca 14 ngoài chuỗi. Mô phỏng lỗi khi chọn 15, xác nhận khóa thao tác trong lúc tải rồi trả về 18. Thử lại thành công, Later đồng bộ về 16. Đổi dự án khi đang chờ 17 và xác nhận kết quả cũ không xuất hiện.
- npm.cmd test đạt (TypeScript và kiểm tra cú pháp JavaScript). git diff --check đạt.
- cargo test --locked --manifest-path src-tauri/Cargo.toml -j 1 -- --test-threads=1 đạt 72 ca, 0 lỗi, 7 ca bỏ qua (329.97 giây). Ca Rust kiểm tra tiền nhiệm đã ghi nhận, ca ngoài chuỗi, chiều ngược và dự án khác đạt. Các ca bỏ qua cần workspace hoặc mô hình riêng.

Phạm vi nghiệm thu là bản phát triển Windows cục bộ. Bản công bố gần nhất là M29. CI từ xa, bộ cài M30, suy luận bằng model thật và cloud trực tiếp nằm ngoài đợt kiểm tra này.

## Nghiệm thu phát hành Windows x64
Đạt tiêu chí M30 cho Studio 0.25.0-alpha. Source và CI cùng commit 18e7ac94c13c2e97a0579e753901e82f946094fb. Nhánh asf-m30. Tag asf-m30-v0.25.0. Bản NSIS và chương trình chưa ký số.

- Cục bộ chạy npm.cmd test, cargo test --locked --manifest-path src-tauri/Cargo.toml -j 1 -- --test-threads=1 (72 đạt, 0 lỗi, 7 bỏ qua trong 321.29 giây). Sáu ca cần model cục bộ và một ca cần workspace mô phỏng M8. Edge với IPC mô phỏng đạt kiểm tra lỗi, thử lại và đổi dự án.
- [GitHub Actions](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52093061344) đạt cả hai job. Windows đạt frontend, Rust 72/0/7 và desktop build. Cargo Audit, Cargo Deny advisories và npm audit đạt. Artifact Windows 17969523547, security 17968459569.
- Chẩn đoán ngoài điều kiện chặn CI gồm Rustfmt, Clippy (6 cảnh báo, 7 khi tính cả test), Ruff (13 lỗi), Bandit (9 mức thấp, 0 trung bình hoặc cao). M30 không đổi scripts Python hay workflow so với M29.
- npx.cmd tauri build --bundles nsis tạo ASF-0.25.0-M30-setup.exe. SHA-256 bộ cài 9364a5adf199e106862e42ee7c0e953d9311a08df571aa0706556828c77f6517. Bản QA có tên và định danh riêng. Kiểm tra CRC32 của cả hai gói, giải nén và xác nhận cùng studio.exe, SHA-256 b1e9dd382d79388cc13bcbb712f5a295c9f9a36a0d38b89d5d4d27f6eee985dc. Bản đã cài khớp đúng giá trị này.
- Lượt QA ban đầu dùng tùy chọn bỏ qua bản vá loại bundle. Tệp thực thi có dấu UNK khác dấu NSS trong gói chuẩn. Đã bật lại bước vá ở gói QA. Hai lần chạy gặp sự cố timing của UI Automation khi thu gọn bảng và mở nhanh danh sách. Đã sửa công cụ kiểm tra để chờ trạng thái UI tối đa 4 giây cho thao tác ẩn và 12 giây cho lựa chọn. Mã ứng dụng giữ nguyên.
- Chạy lại toàn bộ trên bản cài QA có chương trình trùng từng byte với gói chuẩn. Cả 8 lần mở qua bốn workspace đạt các tình huống trong bảng trên. Mỗi lần kiểm tra chọn trực tiếp xác nhận cặp đầu ra trên giao diện. Bốn DB khớp SHA-256 của M29, integrity_check và foreign_key_check đạt. Kiểm tra ca 19 chọn 15 rồi 17 và ca 20 chọn 15. QA đã gỡ, bản người dùng 0.13.0 có thông tin đăng ký, mã băm chương trình và trình gỡ giống trước.
- Bằng chứng tại Testing/ASF-M30/release-qa gồm ci-summary.json, nsis-payload.json, installed-hash.txt, qa-bundle-proof.json, pilot-result.json, verification.log. Hai thư mục attempt-* giữ log thử nghiệm chưa đạt. Chỉ bộ cài chuẩn và mã băm dành cho [GitHub Release](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m30-v0.25.0).

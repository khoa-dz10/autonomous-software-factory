# M31 — Nghiệm thu vùng thay đổi trong Acceptance cases

**Đạt tiêu chí phát triển cục bộ Windows x64, Studio 0.26.0.** Đối chiếu ASF-M31-PLAN.md. Nhánh asf-m31, nền 393579835c23a19d2c7cf870710ec94823b07ecd (tag M30). Mã đang ở working tree. Hồ sơ QA nằm ngoài Git tại Testing/ASF-M31. SHA-256 chương trình desktop debug đã chạy là a05280d28dfdbd7cb4f4317ae4b685696779ba936cf3454e1c7f95d06bd443f0.

## Kiểm tra và kết quả

| Kiểm tra | Kết quả thực đo |
|---|---|
| npm.cmd test | TypeScript, tạo dist và kiểm tra cú pháp JS đạt. |
| cargo test --locked --manifest-path src-tauri/Cargo.toml -j 1 -- --test-threads=1 | Rust 72 đạt, 0 lỗi, 7 bỏ qua, mất 342.97 giây. Gồm xác minh tổ tiên và cô lập dự án. Sáu ca dùng mô hình riêng và một ca M8 cần môi trường biệt lập. |
| cargo build --locked --manifest-path src-tauri/Cargo.toml -j 1 | Build desktop debug đạt. Chạy studio.exe với --workspace tuyệt đối và cloud tắt. |
| Edge, IPC mô phỏng | 16 cặp chuỗi. Kiểm tra nội dung và vùng tô bằng DOM, ký tự tiếng Việt, emoji, dấu tổ hợp, xuống dòng cuối, chèn/xóa, chuỗi lặp, nhiều thay đổi, ký tự giống HTML, 16 KiB, chuyển chế độ bằng phím, stdout/stderr độc lập. Số lời gọi so sánh khi bật tắt bằng 0. Thử riêng lỗi, retry, trả lời trễ sau đổi dự án, ca trùng và chỉ khác mã thoát đều đạt. |
| Tauri trên Windows, UI Automation | Tám lượt mở, hai lần mỗi workspace. Kết quả cả hai lượt giống nhau. Kiểm tra giữ nguyên dữ liệu và cách ly dự án đạt. Đối chiếu 8 cặp luồng khác nhau ở hai chế độ với SQLite bằng script Python độc lập. |

## Hồi quy thực tế trên bốn bản sao M30

- history: 12 và 15, giá trị 1 thành 0 ở dòng 2 cột 16. Mở lại kết quả nguồn, ca cũ thiếu liên kết, chuyển dự án.
- manual: 15 và 16, giá trị 0 thành 2, ca sửa tay và một tiền nhiệm.
- chain: giữ ca 19, chọn thẳng 15 và 17, kiểm tra Earlier/Later, đóng/mở, mã thoát 0 thành 2, Unicode ở stderr, vùng rỗng, đồng thời stdout và stderr. Chuyển dự án loại cặp cũ.
- equal: 20 với 15 trùng kỳ vọng, chuyển sang 16 có khác biệt, quay về 15. Không hiển thị nút vùng trên luồng giống nhau.

Dữ liệu lấy từ Testing/ASF-M30/release-qa, đối chiếu baseline.json. Bốn SQLite giữ nguyên SHA-256 trước và sau so với bản gốc, integrity_check trả ok, foreign_key_check trả 0 hàng. Truy vấn đối chứng chỉ đọc đối chiếu cả liên kết revision. Cả bốn lần khởi động lại khớp dữ liệu đã kiểm tra.

## Bằng chứng và giới hạn

Chạy range-browser.py bằng môi trường Tools/asf-qa-venv từ repo. Xem edge.log, amount-full.png, amount-range.png, whitespace-full.png và whitespace-range.png. Đây là ảnh của frontend dùng dữ liệu mô phỏng. Bằng chứng Tauri thực nằm trong pilot.ps1, pilot-result.json, pilot.log, verify-pilot.py và verification.log. evidence.json lưu mã băm và metadata.

Lượt QA đầu chỉ tìm InvokePattern, trong khi WebView2 cung cấp TogglePattern cho nút aria-pressed. Một lần khác công cụ cố đóng danh sách đã tự đóng sau chọn. Đã cập nhật pilot để đợi cặp mới và danh sách thật sự thu gọn rồi chạy lại cả tám lượt. Trình đọc UIA nối các nút văn bản bằng LF. Bộ kiểm chứng so chính xác từng đoạn và dấu phân cách do trình đọc thêm, đồng thời đối chiếu riêng văn bản gọn. Khôi phục toàn văn được kiểm tra trên desktop và DOM. Xem các log attempt-*.

Đợt này giới hạn ở ứng dụng cục bộ. Chưa chạy CI từ xa, bộ cài M31, mô hình thật hoặc cloud trực tiếp. M30 là mốc đã công bố.

## Nghiệm thu phát hành trên Windows x64

Studio 0.26.0-alpha đủ điều kiện công bố. Nguồn 6575eeca4f87f317ab74a61d4705a4db340878eb trên asf-m31 và main. [Kết quả CI 52097799439](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52097799439) đạt cả hai job trên đúng commit. [Bản alpha asf-m31-v0.26.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m31-v0.26.0) gồm thêm bàn giao sau kiểm thử. Phạm vi là ứng dụng Studio.

### Hồi quy và CI
- Rà soát 15 tệp M31 gồm 5 tệp giao diện và phiên bản, 10 tệp ngữ cảnh. git diff --check đạt. Năm thư mục thử M1 và hai nhật ký có trước được giữ riêng.
- npm.cmd test và Edge qua range-browser.py đạt trên commit phát hành. 16 cặp dữ liệu mô phỏng IPC, chính xác từng ký tự, đổi qua lại, điều khiển độc lập, HTML dưới dạng văn bản, 16 KiB, mã thoát, lỗi và chuyển dự án. Ảnh amount-full.png và whitespace-range.png là dữ liệu mẫu.
- cargo test --locked --manifest-path src-tauri/Cargo.toml -j 1 -- --test-threads=1 đạt 72 ca, 0 lỗi, bỏ qua 7 trong 314.50 giây. Sáu ca cần mô hình tại máy và một ca cần workspace M8 riêng.
- Windows CI đạt frontend, Rust mặc định và desktop build. Cargo Audit, Cargo Deny advisories và npm audit đạt. Artifact Windows 17971979088 và security 17971820616. Xem ci-summary.json tại thư mục kiểm thử.
- Ngoài điều kiện chặn CI, Ruff báo 13 lỗi, Bandit 9 mức thấp và 0 mức vừa hoặc cao. Scripts và workflow trùng M30. Clippy ghi nhận 6 cảnh báo ở bản ứng dụng và 7 khi tính cả test. Rustfmt vẫn ở chế độ chẩn đoán.

### Cài đặt và bảo toàn dữ liệu
- npx.cmd tauri build --bundles nsis tạo bộ cài ASF-0.26.0-M31-setup.exe. Trạng thái Authenticode NotSigned. SHA-256 ef8e86ffe6ba1bd40cb4b0f7aff445c4ad3c937d5a175bbc18a5a763449fa706.
- Tách định danh sản phẩm QA khỏi bản dùng hằng ngày. CRC32 của mỗi gói hợp lệ. So sánh kịch bản NSIS cho thấy chỉ PRODUCTNAME và BUNDLEID khác nhau, 663 dòng khác trùng khớp. Gói QA có SHA-256 663faba8bbdd7cf7c2e2461077d64b5a8f5cd8bb8293b1a399455e6077ed4171. Chương trình studio.exe giải nén từ cả hai gói và tệp sau cài QA trùng nhau, SHA-256 bf6a2f01dd10c80a7e2d1374814e0a37794f8fed9f9b9c3a65b5c165e831e183. Kiểm tra phiên bản 0.26.0 qua tệp và registry. Chạy UI trên gói QA cài độc lập.
- Mở history, manual, chain và equal qua hai lần khởi động trên mỗi bản sao. Thao tác chọn ca cũ, Earlier/Later, thu gọn và khôi phục độc lập cho hai luồng. Kiểm tra Unicode, thay đổi rỗng một phía, mã thoát, ca thủ công, trường hợp giống nhau, gốc và chuyển dự án. Đối chiếu 8 cặp dữ liệu đầu ra ở cả hai chế độ với SQLite chỉ đọc. Bốn workspace trùng SHA-256 baseline M31 trước và sau, integrity_check OK, foreign_key_check 0 hàng, quan hệ revision giữ nguyên.
- QA gỡ thành công. Đối chiếu phiên bản, đăng ký, SHA-256 studio.exe và uninstaller của bản dùng hằng ngày trùng trước cài. SQLite của workspace gốc giữ nguyên mã băm. Bộ cài NSIS alpha chưa ký số. Suy luận mô hình thật, cloud trực tiếp và nâng cấp trực tiếp bản hiện có nằm ngoài phạm vi lần này.
- Xem Testing/ASF-M31/release-qa, gồm rust.log, installer-build.log, qa-bundle-proof.json, nsis-payload.json, pilot-result.json, verification.log và ci-summary.json. Bản lưu tại Releases/ASF-M31/ASF-0.26.0-alpha. GitHub Release có bộ cài chuẩn và SHA256SUMS.txt. Chỉ mã và tài liệu đã rà soát nằm trong cây Git.

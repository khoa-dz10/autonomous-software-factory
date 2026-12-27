# Autonomous Software Factory (ASF)

ASF là ứng dụng Windows để tạo dự án phần mềm nhỏ, kiểm thử kết quả và quản lý bản phát hành. Ứng dụng Studio cung cấp sẵn các mẫu như máy tính dòng lệnh, bộ đổi đơn vị nhiệt độ, tiện ích xử lý văn bản và báo cáo CSV.

## Cài đặt trên Windows

Tải [bản thử nghiệm M30 cho Windows x64](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m30-v0.25.0) và kiểm tra SHA-256 theo SHA256SUMS.txt. Bộ cài 0.25.0-alpha chưa ký số. Cần có Microsoft Edge WebView2 Runtime và Python 3.12 trở lên.

Để tự tạo bộ cài từ mã nguồn, hãy cài các công cụ sau.

- Git và Node.js kèm npm.
- Rust với toolchain MSVC và Visual Studio Build Tools có thành phần **Desktop development with C++**.
- Microsoft Edge WebView2 Runtime và Python 3.12 trở lên.

Mở PowerShell và chạy:

```powershell
git clone https://github.com/khoa-dz10/autonomous-software-factory.git
cd autonomous-software-factory
npm.cmd ci
npx.cmd tauri build --bundles nsis
```

Sau khi build thành công, chạy tệp `*-setup.exe` trong thư mục `src-tauri/target/release/bundle/nsis/`. Bộ cài cài ứng dụng cho tài khoản Windows hiện tại. Mở **Autonomous Software Factory** từ menu Start.

## Bắt đầu sử dụng

1. Mở một thư mục làm việc của Studio hoặc tạo thư mục mới. Nếu không có cấu hình khác, Studio có thể tạo thư mục làm việc trong vùng dữ liệu ứng dụng của người dùng. Dùng biến môi trường `STUDIO_WORKSPACE_ROOT` trước khi mở Studio nếu muốn chỉ định đường dẫn.
2. Tạo hoặc chọn dự án. Trong **Automatic development**, chọn tác vụ phù hợp, ví dụ **Build Calculator CLI**.
3. Xem kết quả kiểm thử. Với lần build đạt yêu cầu, dùng **Add acceptance case for run** để lưu đầu vào và kết quả mong đợi cho các lần phát hành sau.
4. Xem **Release history** để kiểm tra lý do một lần phát hành thất bại. Chọn **View results for case** để xem dòng, cột và ký tự đầu tiên bị lệch ở mỗi đầu ra. Studio cũng hiển thị mã thoát và toàn bộ kết quả kỳ vọng và thực tế của lần chạy đó.
5. Nếu ca còn bật, chọn **Revise expectations for case … from this result** để mở kỳ vọng cũ. **Use actual results as draft** chép mã thoát và hai đầu ra đã ghi vào bản nháp. Kiểm tra lại theo yêu cầu của dự án trước khi chọn **Save revised case**. **Cancel** bỏ bản nháp và giữ nguyên ca cũ.
6. Sau khi lưu, xem **Acceptance cases** để biết ca gốc và lần phát hành đã tham chiếu. **View source results for case** mở kết quả cũ. Dòng **Matches recorded results** cho biết kỳ vọng mới khớp cả mã thoát, đầu ra chuẩn và đầu ra lỗi trong bản ghi đó. Khi sửa từ danh sách ca, Studio chỉ ghi ca gốc. Các ca đã lưu trước M27 giữ nguyên dữ liệu cũ.
7. Chọn **Compare expectations for case** trên ca đã sửa để xem kỳ vọng trước và sau. Studio nêu mã thoát nếu có thay đổi, đánh dấu dòng và cột của ký tự đầu tiên khác nhau, rồi hiển thị nội dung cũ và mới của từng đầu ra đã sửa.

8. Nếu ca đã qua nhiều lần sửa, **Earlier** và **Later** cho phép chọn phiên bản cũ để đối chiếu. Ca đang xem luôn ở phía **After**. Mỗi lần đổi mốc, Studio tính lại chênh lệch trực tiếp giữa hai ca đã chọn.

Các tính năng AI chạy cục bộ cần mô hình tương thích và llama.cpp được cung cấp riêng trong thư mục `Models` và `Tools/llama.cpp` của thư mục làm việc.

## Chia sẻ và kiểm tra bản phát hành

- Trong **Published versions**, chọn **Export run** để xuất gói chạy Python, manifest, kết quả xác minh và lệnh chạy mẫu.
- Gửi thư mục xuất kèm mã SHA-256 qua kênh đáng tin cậy. Bên nhận dùng **Verify a received handoff** để kiểm tra gói ngay trong Studio.
- Studio có thể lưu, lưu trữ hoặc khôi phục gói đã nhận. Dùng **Set baseline** và **Compare with baseline** để so sánh hai gói, rồi chọn **Export comparison report** nếu cần lưu kết quả.

## Kiểm tra mã nguồn

Chạy từ thư mục gốc của repo:

```powershell
npm.cmd ci
npm.cmd test
cargo test --locked --manifest-path src-tauri/Cargo.toml
```

`npm.cmd test` biên dịch giao diện và kiểm tra cú pháp JavaScript. Các tác vụ chạy trong Windows AppContainer cần được kiểm thử trên Windows.

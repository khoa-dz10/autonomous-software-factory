[Tiếng Việt](README.md) · [English](README.en.md)

# Prompt Studio

**AI tiếp quản dự án** cần đọc [AGENTS.md](AGENTS.md) và [phạm vi đã khóa](Context/FEATURE_REGISTRY.md) trước khi sửa. Prompt Studio tập trung tạo prompt, kế hoạch, ngữ cảnh và tiêu chí đánh giá cho AI bên ngoài. Prompt Studio 0.41.0 mở thẳng trang Soạn prompt. Nhập ý tưởng, chọn Tạo prompt để sao chép, sau đó dùng Đánh giá và Hồ sơ. Các bảng chức năng trước đây nằm trong Công cụ. Phần dưới mô tả các khả năng lịch sử của Studio.

## Kiểm tra bài đăng ngắn và mảng JSON trong Prompt Studio

Nhập một trong hai yêu cầu sau ở **Soạn prompt** và nhấn Ctrl+Enter. Dán phản hồi của AI vào **Đánh giá** để xem từng tiêu chí, so sánh bản gốc với đề xuất và tự quyết định nghiệm thu.

- Viết bài đăng giới thiệu sổ tay bìa tím dành cho sinh viên. Tối đa 16 từ. Kết thúc bằng một câu hỏi. Không thêm giá hoặc khuyến mãi.
- Chỉ xuất mảng JSON. Giữ nguyên thứ tự các số: 31, 9, 9, 0. Không dùng Markdown.

Prompt Studio có thể dựng lại câu hỏi từ sản phẩm và đối tượng hoặc khôi phục thứ tự, kiểu và giá trị lặp của mảng phẳng khi yêu cầu đủ rõ. [Xem kết quả kiểm thử](Context/Milestones/ASF-SHORT-OUTPUT-001-LOCAL-QA.md).

## Bắt đầu sử dụng Prompt Studio

1. Nhập ý tưởng trong **Soạn prompt**, trả lời câu hỏi làm rõ nếu có.
2. Xem và sao chép prompt sang AI bạn chọn.
3. Dán phản hồi trong **Đánh giá**, xem tiêu chí và đề xuất.
4. Chọn kết quả đạt hoặc cần sửa để tạo prompt tiếp tục. Lưu hồ sơ để tiếp tục phiên sau.

Các công cụ lịch sử nằm trong **Công cụ**.

## Kế hoạch và ngữ cảnh (Update 2)

- Mở **Kế hoạch**, nhập tên và tạo dự án từ bản nháp hiện tại. Chọn dự án để tự động lưu và tiếp tục phiên gần nhất.
- Nhập tóm tắt, quyết định đã xác nhận, việc tiếp theo; thêm từng bước hoặc gợi ý khung kế hoạch. Mỗi bước có đầu ra, tiêu chí, trạng thái và bằng chứng.
- Chọn **Soạn prompt cho bước này** để chuyển sang nhiệm vụ đã chọn; bản nháp hiện tại được lưu thành mốc trước khi chuyển. Lưu mốc thủ công và khôi phục từ danh sách, hoặc xuất JSON dự án để sao lưu/chuyển máy.
- Bấm dấu **?** cạnh ô nhập liệu để đọc cách nhập, ví dụ và trường hợp có thể để trống. Thay đổi ngôn ngữ giao diện để đọc hướng dẫn tương ứng.

Dữ liệu được lưu trên thiết bị bằng WebView local storage, giới hạn dung lượng phụ thuộc môi trường. Bản ghi v1 và bản nháp lưu cũ vẫn sử dụng được. Xuất dự án để bảo quản lâu dài.

## Ứng viên Update 3 · 0.42.4

Trong **Kế hoạch**, ghim bước đã đạt để đưa toàn văn bằng chứng vào prompt. Chọn **Chỉ đưa các bước đã ghim vào lịch sử trong prompt** để bỏ qua lịch sử hoàn thành chưa ghim. Khi chưa có bước ghim, tùy chọn này bỏ toàn bộ lịch sử đã hoàn thành.

Ghi một trạng thái trên mỗi dòng trong phần quyết định đã xác nhận hoặc bằng chứng của bước đã đạt. Ví dụ, ghi `GUI: chưa kiểm thử` và `Xem trước: đạt` ở hai dòng riêng, kèm mã biên bản trên dòng kế tiếp. Dán phản hồi gốc vào **Đánh giá**. Nếu AI báo đã kiểm thử trái với hồ sơ, Studio chặn nghiệm thu và gợi ý sửa. Đối chiếu nguồn trước khi duyệt.

Bản 0.42.4 hướng dẫn từng bước từ dán yêu cầu, sao chép sang AI, nhận kết quả đến tạo prompt sửa. Có thể ghi nhận xét rồi tạo prompt sửa trực tiếp. Bảng đối chiếu có mã nguồn được hướng dẫn giữ nguyên trạng thái và tài liệu tương ứng. [Báo cáo ứng viên 0.42.4](Context/Milestones/PROMPT-STUDIO-0424-ACCEPTANCE.md). Mục tải xuống bên dưới dành cho bản thử nghiệm công khai trước đó.

## Cài đặt trên Windows x64

Tải bộ cài Prompt Studio 0.41.0 và tệp SHA-256 vào cùng thư mục. Với bản ASF 0.39.0, cài Prompt Studio, mở và kiểm tra dự án/hồ sơ hiện có trước khi gỡ bộ cài cũ. Giữ dữ liệu ứng dụng khi gỡ.

- [Prompt Studio 0.41.0](https://github.com/khoa-dz10/prompt-studio/releases/tag/prompt-studio-v0.41.0)
- [Prompt-Studio-0.41.0-setup.exe](https://github.com/khoa-dz10/prompt-studio/releases/download/prompt-studio-v0.41.0/Prompt-Studio-0.41.0-setup.exe)
- [SHA256SUMS.txt](https://github.com/khoa-dz10/prompt-studio/releases/download/prompt-studio-v0.41.0/SHA256SUMS.txt)

Trong PowerShell tại thư mục đó, chạy:

```powershell
Get-FileHash .\Prompt-Studio-0.41.0-setup.exe -Algorithm SHA256
Get-Content .\SHA256SUMS.txt
```

Đối chiếu đủ 64 ký tự. Khi khớp, mở bộ cài và cài cho tài khoản Windows hiện tại. Bộ cài alpha chưa ký số. Máy cần Microsoft Edge WebView2 Runtime và Python 3.12 trở lên.

Từ M39 (0.34.0-alpha), bộ cài cho chọn **Tiếng Việt** hoặc **English**. Trình gỡ cài đặt dùng lại lựa chọn này. Trong Studio, chọn **Ngôn ngữ** ở đầu cửa sổ. Studio mặc định dùng tiếng Việt khi mở lần đầu và ghi nhớ lựa chọn riêng sau khi mở lại.

### Tự tạo bộ cài

Để tự tạo bộ cài từ mã nguồn, hãy cài các công cụ sau.

- Git và Node.js kèm npm.
- Rust với toolchain MSVC và Visual Studio Build Tools có thành phần **Desktop development with C++**.
- Microsoft Edge WebView2 Runtime và Python 3.12 trở lên.

Mở PowerShell và chạy:

```powershell
git clone https://github.com/khoa-dz10/prompt-studio.git
cd prompt-studio
npm.cmd ci
npx.cmd tauri build --bundles nsis
```

Sau khi build thành công, chạy tệp `*-setup.exe` trong thư mục `src-tauri/target/release/bundle/nsis/`. Bộ cài cài ứng dụng cho tài khoản Windows hiện tại. Mở **Prompt Studio** từ menu Start.

## Dùng AI theo ngôn ngữ bạn chọn

1. Trong **AI cục bộ**, chọn **Quy trình** hoặc dùng **Chuẩn bị tác vụ AI** sau khi tải quy trình của dự án. Studio thêm hướng dẫn của bước đã chọn trước lời nhắc. **Xem skill gốc** mở nội dung gốc của kỹ năng.
2. Kiểm tra dự án được chọn. Chọn **Xóa lựa chọn** để bỏ thông tin dự án khỏi lời nhắc. Khi bạn đổi ngôn ngữ, gợi ý của Studio được dịch cho đến khi bạn tự sửa. Studio giữ nguyên phần bạn đã nhập.
3. Ở **Ngôn ngữ trả lời**, giữ **Theo lời nhắc** hoặc chọn **Tiếng Việt** hay **English**. Hai lựa chọn cụ thể thêm một câu yêu cầu vào cuối lời nhắc. Mô hình quyết định cách trả lời. Studio hiển thị nguyên văn phản hồi.
4. Trong M40 (0.35.0-alpha), chọn **Xem trước tác vụ AI** để kiểm tra lời nhắc tổng hợp, số byte UTF-8 và tuyến đề xuất. Nếu thay đổi tác vụ, hãy xem trước lại. Bản xem trước chỉ đọc dữ liệu định tuyến.
5. Từ M41 (0.36.0-alpha), chọn **Ước tính chi phí cloud** để đọc dự kiến token/USD và số dư theo chính sách đã lưu. Bước này không tạo báo giá.
6. Từ M42, trong **Dự tính nhiều lượt chạy**, nhập số lượt từ 1 đến 100000 để xem tổng chi phí, giới hạn token hoặc USD và phần còn thiếu. Số lượt tối đa bao gồm lượt đang xem. Dự tính dùng cùng lời nhắc, mô hình, đơn giá đã lưu và giới hạn đầu ra. Thay đổi số lượt chỉ tính lại trên máy. **Chạy tác vụ** vẫn chạy một lượt.
7. Chọn **Chạy tác vụ**. Studio đề xuất đám mây cho tác vụ phức tạp, lời nhắc trên 3.000 byte UTF-8 hoặc bước thiết kế, lập kế hoạch, rà soát và xác minh. Để xem chi phí dự kiến, cấu hình ngân sách rồi chọn **Tạo báo giá ngoại tuyến**. Để yêu cầu gửi, bạn cần chọn thêm **Gửi yêu cầu API sau khi xác nhận** và đồng ý trong hộp thoại có nội dung đầy đủ. Chọn **Hủy** để dừng ở báo giá.

**Chi tiết hạch toán cloud (M43).** Chọn một khoản trong lịch sử hạch toán gần đây để xem tạm giữ, hạch toán, token báo cáo và chi phí nhà cung cấp nếu đã ghi nhận. Chọn **Làm mới hạch toán cloud** để tải lại số liệu.

**Thử tại máy.** Chọn quy trình **Chung**, bỏ đánh dấu **Tác vụ phức tạp** và nhập `Nêu hai cách kiểm tra phép chia cho 0.` Chọn **English** làm ngôn ngữ trả lời. Xem tuyến đề xuất và đầu ra. Mô hình cục bộ cần các tệp riêng trong workspace:

- `Models/qwen2.5-coder-1.5b-instruct-q4_k_m.gguf`
- `Tools/llama.cpp/llama-cli.exe`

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

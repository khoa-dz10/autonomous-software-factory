# ASF-M7 — Biên bản nghiệm thu kỹ thuật

**M7 đạt 8/8 phân hệ trong phạm vi Windows installer local alpha và workspace vận hành độc lập.**

Theo [kế hoạch M7](ASF-M7-PLAN.md), Studio có bản cài Windows 0.3.0, tách workspace khỏi executable đã cài và nhúng toàn bộ worker xác minh vào binary. Bộ cài 0.2.0 được tạo từ đúng executable M6 đã nghiệm thu để kiểm chứng nâng cấp và quay lui. Hai bộ cài thực tế dùng NSIS theo người dùng hiện hành và WebView2 trên máy đã có sẵn. Cấu hình tham chiếu [Tauri Windows Installer](https://v2.tauri.app/distribute/windows-installer/) và [Tauri Configuration](https://v2.tauri.app/reference/config/).

## Nghiệm thu tám phân hệ

| Phân hệ | Kết quả |
|---|---|
| ASF-ARC | PASS. Workspace được chọn qua tham số, biến môi trường, thư mục mặc định hoặc fallback. Khởi tạo workspace rỗng, tiếp tục khởi tạo gián đoạn và từ chối thư mục không thuộc phạm vi. |
| ASF-AI | PASS. Studio đã cài nhận local Qwen và llama runtime, tự sinh báo cáo CSV amount/3 trong workspace mới không chứa repo. 5/5 kiểm thử AI hồi quy đạt. |
| ASF-ENG | PASS. Worker Python tin cậy nhúng trong binary, stage theo lượt và xác minh đúng byte. Run 1 mới và phát hành ghi `worker_origin=embedded`, hợp đồng M6 còn hoạt động. |
| ASF-SEC | PASS. Kiểm thử worker giả trong workspace bị bỏ qua, containment và SHA-256 được xác minh, AppContainer đạt kiểm thử độc lập và tái nghiệm thu. |
| ASF-QA | PASS. 54/54 kiểm thử Rust mặc định, 5/5 kiểm thử AI thật, TypeScript/JavaScript đạt. Thực hiện cài, nâng cấp, quay lui, cài lại và gỡ cài thành công. |
| ASF-KM | PASS. Snapshot dữ liệu logic SQLite và SHA-256 từng gói đã phát hành ở workspace cũ/mới trùng qua chu trình cài lại, quay lui, gỡ cài. |
| ASF-UI | PASS. Giao diện bản cài 0.3.0 hiển thị workspace, phiên bản, Python và tình trạng model; tạo dự án, build và publish CSV từ workspace mới. Source self-test được vô hiệu hóa khi thiếu nguồn phát triển. |
| ASF-REL | PASS. Hai bộ cài NSIS x64 đã chạy thật, hash executable cài đúng ở mọi bước, gỡ cài và dọn đăng ký thử nghiệm. Có manifest, hướng dẫn và mẫu sản phẩm độc lập. |

## Chu trình cài đặt thực tế trên ổ F

| Thao tác | Phiên bản | Kết quả |
|---|---|---|
| Cài bộ cài baseline | 0.2.0 M6 | PASS, giao diện đọc run 30 Active |
| Nâng cấp | 0.3.0 M7 | PASS, SHA-256 binary và registry đúng, đọc lịch sử M6 |
| Khởi tạo workspace mới | 0.3.0 | PASS, không có thư mục mã nguồn hay scripts trong Studio |
| Sinh mã và phát hành | 0.3.0 | PASS, run 1 amount/3, accepted ở lần 1 |
| Quay lui binary | 0.2.0 | PASS, đọc dữ liệu M6 từ workspace cũ |
| Nâng cấp lại | 0.3.0 | PASS, mở lại đúng run 1 Active của workspace mới |
| Gỡ cài | 0.3.0 | PASS, executable thử nghiệm và đăng ký Uninstall bị xóa, snapshot workspace giữ nguyên |

Bước kiểm tra giao diện sau nâng cấp ban đầu dừng vì UI Automation không trả AutomationId cho dòng workspace. Văn bản workspace thực tế vẫn hiện đúng; phần đọc kiểm thử được sửa sang tra cứu văn bản hiển thị rồi tiếp tục trên chính bản 0.3.0 đã cài. Bằng chứng trước/sau điều chỉnh có trong `evidence/installer-acceptance-initial.log`, `evidence/uia-tree-initial.txt` và `evidence/installer-acceptance.log`. Không có đăng ký ASF trước kiểm thử; sau khi gỡ thử, khóa đăng ký Uninstall và khóa product do thử nghiệm tạo đã được dọn riêng. Các thư mục dữ liệu kiểm thử ở ngoài thư mục cài đặt.

## Nghiệm thu sản phẩm sinh bởi Studio đã cài

Run 1 của `M7InstalledReport` dùng cột amount, precision 3. AI cục bộ tạo hai module đạt 10/10 kiểm thử module, 10/10 tích hợp và 11/11 kiểm thử package. Phát hành đạt 12/12 kiểm thử trước khi kích hoạt. Run được sinh trong 51,700 giây, RAM cây tiến trình lấy mẫu khoảng 2,05 GiB qua 60 lần lấy mẫu.

Gói sao chép bàn giao chạy độc lập trong AppContainer trên tệp `sample.csv` cho Count 3, Total 3.457, Min -0.123, Max 2.346, Average 1.152. Profile được thu hồi sau khi chạy. Gói có SHA-256 `c6a14d6e4d7a3ea96049ac11ea77ea4c6c2ab873ca8d93ee43b263104c8510f9`.

## Bàn giao và SHA-256

| Tệp | SHA-256 |
|---|---|
| ASF-0.3.0-M7-setup.exe | `f5000bda13b316cb17b0dab9924e4633b1cb476d473d9ddf6d93455a892888a8` |
| ASF-0.2.0-M6-setup.exe | `3c1e5bae5d71e66a541fcfcf5aaaa55d9d6d5059fe655f8e6d4c4179186f575a` |
| Desktop studio.exe 0.3.0 | `22cdd242b5c02bcbc79f2d723e488c2c4b13abc13a64158f6fdc86cbb133a3b5` |

- Thư mục bàn giao `F:\AppDevelopment\Releases\ASF-M7\ASF-0.3.0-alpha`.
- `release-manifest.json`, `independent-proof.json`, `installed-sample`, `README.txt` và `evidence` đi kèm.
- Desktop bản phát triển `F:\AppDevelopment\Projects\Studio\src-tauri\target\debug\studio.exe`.

## Phạm vi

Bản cài M7 là alpha cục bộ, đóng gói binary debug đã kiểm thử và chưa ký số. Yêu cầu WebView2, Python 3.12+ và model/llama runtime có sẵn hoặc được đưa vào workspace. Model không được nhúng để hạn chế dung lượng. Cơ chế cập nhật tự động qua mạng và bản ký số chính thức thuộc mốc sau. Mọi thao tác cài đặt và sinh mã nghiệm thu sử dụng thư mục test riêng trên ổ F. Không dùng API trả phí. Chưa tạo Git commit.

# ASF-M11 — Biên bản nghiệm thu kỹ thuật

**M11 hoàn thành, PASS 8/8 phân hệ theo ASF-M11-PLAN.md. Studio 0.7.0 local alpha.**

M11 triển khai từ nhiệm vụ của tám phiên chuyên trách và chức năng preview M10. Người dùng có thể lưu ca kiểm thử chấp nhận (input, expected exit/stdout/stderr), chạy lại bộ ca đang bật trên một phiên bản đã publish, archive/restore ca và xem verdict từng ca. Kết quả của bộ ca không thay đổi release head.

## Nghiệm thu theo phân hệ

| Phân hệ | Kết quả |
|---|---|
| ASF-ARC | PASS. SQLite schema cases/suites/results; tạo snapshot các ca trước chạy. Reservation preview và liên kết result trong cùng transaction. Lock chung Engine, recovery phân biệt interrupted, cleanup lease của M10. Integrity/foreign key check đạt. |
| ASF-AI | PASS. 7/7 fixture hồi quy (6 AI cục bộ thật, 1 ledger mock). Bộ ca M11 chạy lại bốn CLI được AI tạo trong M9/M10, không sinh mã hay gọi AI lần nữa. |
| ASF-ENG | PASS. Case có origin run, project/profile, input cấu trúc và kỳ vọng bất biến ngoài bật/tắt. Suite gắn đúng run/hash. So sánh exit/stdout/stderr, tiếp tục khi mismatch, lỗi hạ tầng ghi error và bỏ qua ca tiếp theo. Kiểm chứng hai phiên bản calculator khác nhau. |
| ASF-SEC | PASS. Reuse validation profile, artifact/manifest integrity, embedded worker, AppContainer probes, deadline và cleanup của M10. Chặn sai project/profile, unpublished, tamper, giới hạn 10 case bật mỗi profile. Input không nhận đường dẫn tùy ý hay command. |
| ASF-QA | PASS. Frontend, 61/61 Rust mặc định, 7/7 fixture, tổng 68/68. Test M11 chuyên biệt PASS. Bản cài QA chạy 5 suite, 8 verdict gồm 7 PASS và 1 mismatch cố ý được phát hiện. |
| ASF-KM | PASS. Lưu case input/kỳ vọng, trạng thái enabled, suite result, preview ID và hash. Khôi phục sau restart, giữ nguyên 7 preview M10, M9 plan/provenance, M7 release head và M8 ledger. |
| ASF-UI | PASS. Save acceptance case trên form profile, run suite từ published version, archive/restore, history; nghiệm thu đủ bốn profile và hai lần restart. |
| ASF-REL | PASS. Build offline, NSIS 0.7.0 chính thức; QA installer riêng dùng đúng executable, nghiệm thu cài/gỡ thành công. Snapshot workspace và snapshot bản Studio 0.6.0 hiện có không thay đổi. Hash và gói bằng chứng đã bàn giao. |

## Kiểm thử chức năng thực tế

| Suite | Run / project | Kết quả |
|---:|---|---|
| 1 | 2 / M9LocalReport | 2/3 PASS, trạng thái failed do ca kỳ vọng cố ý sai stdout. |
| 2 | 2 / M9LocalReport | 2/2 PASS sau archive ca 3 và restart; ca lỗi CSV thiếu amount được mong đợi là PASS vì exit 2 và stderr đúng. |
| 3 | 3 / M10Calculator | 1/1 PASS, 12 + 7 = 19.0. |
| 4 | 4 / M10Temperature | 1/1 PASS, 20°C = 68.0°F. |
| 5 | 5 / M10Text | 1/1 PASS, Đà Nẵng thành ĐÀ NẴNG. |

Có 6 case lưu cục bộ, 5 case đang bật và case 3 archived. Restore rồi archive lại case 3 đã được kiểm chứng qua UI. Bộ ca thứ 1 được lưu với verdict failed khi bộ ca thứ 2 chạy thành công. Các case 1, 2 chạy lại trên cùng hash đúng phiên bản run 2; hai lần case kỳ vọng exit 2 đều PASS. Sau restart, UI đọc lại case và cả hai bộ ca của M9LocalReport. Preview bổ sung 8 lượt, tổng 15 lượt kể cả 7 preview M10.

Test Rust M11 tạo hai gói calculator độc lập. Bộ ca gắn origin run 1 được chạy trên run 1 (2/3 PASS) và run 2 (1/3 PASS vì stderr lỗi chia 0 đã đổi). Khi archive hai ca không còn phù hợp, run 2 đạt 1/1 PASS. Ca tamper trả error, ca tiếp theo skipped, không có preview ID. Ca interruption ghi interrupted ở suite/result/preview. Preview cũ và active pointer của phiên bản khác được bảo toàn. Giới hạn lưu trữ kiểm chứng bằng ca bật thứ 11 bị chặn.

Proof đối chiếu input SHA-256 dựa trên JSON đã lưu, release SHA-256, actual stdout/stderr/exit, isolation evidence và input file cleanup của từng preview. Tất cả AppContainer token được xác minh, capabilities 0, chặn private read/write, loopback, child process, và profile cleanup đạt. SQLite integrity và foreign key check đạt, snapshot workspace trước/sau uninstall trùng SHA-256. Các bảng projects, engine_runs, engine_plans, release, cloud ledger từ M10 không đổi. Không gọi API cloud trả phí.

## Nghiệm thu bản cài và bảo toàn cài đặt người dùng

Trên máy hiện đã có Studio 0.6.0 tại F:/Test/Autonomous Software Factory. Để bảo toàn cài đặt đó, đóng thêm NSIS QA với tên sản phẩm và định danh riêng (Autonomous Software Factory M11 QA, local.appdevelopment.studio.m11qa) từ cùng file studio.exe 0.7.0. Bundler dùng no-binary-patching; hash binary trước/sau đóng QA bằng nhau. Bản QA đã cài ở thư mục thử nghiệm riêng, executable thực tế trùng hash build, dùng workspace M10 sao chép và gỡ thành công. Standard installer 0.7.0 được build/hash xác minh, chưa được chạy ghi đè bản 0.6.0 đang có. Snapshot registry, đường dẫn, hash studio.exe và uninstaller của bản 0.6.0 trước/sau QA giống nhau.

## Bàn giao

Thư mục F:/AppDevelopment/Releases/ASF-M11/ASF-0.7.0-alpha chứa bộ cài chính thức, release-manifest, acceptance-proof, sample-cases và evidence.

| Tệp | SHA-256 |
|---|---|
| ASF-0.7.0-M11-setup.exe | ec15f1e4a047c883d3f1d6f5c5451bfa247fa959f762906756c5e52b9b3fd14e |
| studio.exe | 91227f24fc6fdf9c546eca00ee2f3828fb10c144f8f64f0947a79edf348057c8 |
| ASF-0.7.0-M11-QA-setup.exe (Testing/ASF-M11) | 9838b58e870ff1f8c0385baf936e527b54d74b244856165bf00b24b601e03027 |

So sánh exact sau chuẩn hóa CRLF và bỏ tối đa một newline cuối mỗi chuỗi. Input và kỳ vọng ca được lưu cục bộ khi người dùng bấm Save, history lưu actual output. Tối đa 10 ca đang bật/profile và 50 ca lưu/project. M11 hỗ trợ bốn hợp đồng CLI hiện có. Bộ cài Windows local alpha debug, Authenticode NotSigned. WebView2, Python 3.12+ và model/runtime cấu hình theo workspace. Chưa tạo Git commit.

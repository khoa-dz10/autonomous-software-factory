# ASF-M9 — Biên bản nghiệm thu kỹ thuật

**M9 hoàn thành, PASS 8/8 phân hệ theo ASF-M9-PLAN.md. Studio 0.5.0 local alpha.**

Tiêu chí M9 được xây dựng từ nhiệm vụ của tám phiên chuyên trách và phần Engine kế thừa M8. Phạm vi milestone là phân tích mục tiêu ngôn ngữ tự nhiên, đề xuất hợp đồng ứng dụng, duyệt, sinh mã, kiểm thử và phát hành. Registry hiện hỗ trợ calculator, temperature, text và CSV report với cột và số chữ số thập phân tùy chỉnh.

## Nghiệm thu theo phân hệ

| Phân hệ | Kết quả |
|---|---|
| ASF-ARC | PASS. SQLite lưu trạng thái plan và goal snapshot, phục hồi lần phân tích gián đoạn, ghi liên kết plan và run trong cùng transaction. Integrity check và foreign key check đạt trên workspace nâng cấp từ M8. |
| ASF-AI | PASS. Qwen/llama.cpp cục bộ, JSON grammar và validation. Mô hình thật chọn đúng calculator, temperature, text, CSV amount/3; yêu cầu cửa hàng trực tuyến trả unsupported. |
| ASF-ENG | PASS. Plan 1 của M9LocalReport được duyệt sau restart, sinh run 2, vượt 31/31 case của các module, tích hợp và gói. Release run 2 đạt 12/12 case và được kích hoạt. |
| ASF-SEC | PASS. Validation chặn trường dư, kiểu và giá trị sai, replay, goal/project sai và kế hoạch invalid/unsupported. Kiểm chứng chống sửa provenance manifest. Gói chạy trong AppContainer. |
| ASF-QA | PASS. 59/59 Rust mặc định và 7/7 test fixture (6 dùng AI cục bộ thật, 1 cloud ledger mock). Frontend PASS, installer UI PASS và gói phát hành chạy độc lập PASS. |
| ASF-KM | PASS. Lưu goal, model output, contract, approved plan và linked run. Sau restart/uninstall vẫn giữ lịch sử, ledger M8 có 1290 token và 2894 micro-USD mock, release M7 run 1 Active. |
| ASF-UI | PASS. Analyze, xem hợp đồng, khởi động lại, duyệt và phát hành từ desktop đã cài. Trước duyệt có 0 run. Plan 2 unsupported không có nút duyệt và không sinh run. |
| ASF-REL | PASS. Build offline và NSIS 0.5.0; manifest schema 3 xác minh plan ID, goal SHA-256 và spec. Hash executable đã cài trùng bản build. Uninstall bảo toàn snapshot dữ liệu. |

## Kiểm chứng bằng mô hình và bản cài thật

- Kiểm tra model thực tế đạt 5/5 mục tiêu đại diện cho bốn hợp đồng và một yêu cầu unsupported.
- Cài Studio lên thư mục thử nghiệm trên F, mở bản sao workspace M8. Tạo dự án M9LocalReport với mục tiêu tiếng Việt, yêu cầu báo cáo CSV cột amount và 3 chữ số thập phân. Mô hình đề xuất đúng spec, lưu plan 1.
- Snapshot trước duyệt và sau restart đều có 0 run. Duyệt plan 1 tạo duy nhất run 2, trạng thái accepted. Pipeline thực thi AI cục bộ trong 35,458 giây. RSS đỉnh của cây tiến trình lấy mẫu trong lần nghiệm thu là 2210017280 byte (khoảng 2,06 GiB).
- Publish run 2, giao diện xác nhận Active và SHA-256 verified. Manifest schema 3 lưu approved_plan gồm plan_id 1, profile csv-report, spec amount/3 và goal_sha256.
- Dự án M9UnsupportedWeb nhận plan 2 trạng thái unsupported và không sinh run. Khởi động lại xác nhận lịch sử liên kết và budget M8 còn nguyên.
- Gỡ bản cài thử. Registry thử nghiệm và executable đã dọn, snapshot trước/sau có cùng SHA-256.

Gói csv-report.pyz được kiểm tra độc lập bằng sample.csv có hai cột value và amount để xác minh chọn đúng cột. AppContainer chạy thành công, exit 0, stderr rỗng và thu dọn profile thành công. Kết quả đúng:

    Count: 3
    Total: 3.457
    Min: -0.123
    Max: 2.346
    Average: 1.152

## Bàn giao

Thư mục F:/AppDevelopment/Releases/ASF-M9/ASF-0.5.0-alpha chứa bộ cài, manifest, approved-sample, independent-proof.json và evidence.

| Tệp | SHA-256 |
|---|---|
| ASF-0.5.0-M9-setup.exe | 2ce2242b187bcb9c293d88826b82395c753f525512b0b48d2d966d6f4d0f72ae |
| studio.exe | 899c175558b9d874bfb743ab915a58509689a7b00eed9755409f86793df32be8 |
| csv-report.pyz | 23e5fe79ff38451eac681fb5b7b538f885e845c6ed0ea770301191ead9081363 |

Bản cài Windows local alpha debug, Authenticode NotSigned. WebView2, Python 3.12+ và model/runtime cục bộ được cấu hình theo workspace. Chưa tạo Git commit. Không gọi API cloud trả phí trong nghiệm thu. Phạm vi M9 giới hạn ở bốn hợp đồng CLI đã có và bước người dùng duyệt đề xuất. Các loại ứng dụng khác cần mở rộng registry và engine trong mốc sau.

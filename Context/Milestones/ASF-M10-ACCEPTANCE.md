# ASF-M10 — Biên bản nghiệm thu kỹ thuật

**M10 hoàn thành, PASS 8/8 phân hệ theo ASF-M10-PLAN.md. Studio 0.6.0 local alpha.**

Từ nhiệm vụ của tám phiên chuyên trách và luồng phát triển M9, M10 bổ sung bước chạy thử phiên bản ứng dụng đã phát hành bằng dữ liệu người dùng nhập ngay trong Studio. Preview sử dụng các gói calculator, temperature, text và CSV đã được publish, không cần sinh mã lại.

## Nghiệm thu theo phân hệ

| Phân hệ | Kết quả |
|---|---|
| ASF-ARC | PASS. engine_previews lưu project, run ID, profile, package/input SHA-256, status và evidence. Lock dùng chung với Engine, release. Recovery dọn lease và input của operation gián đoạn, pending cleanup chặn chạy sandbox tiếp theo. SQLite integrity/foreign key check đạt. |
| ASF-AI | PASS. Preview sử dụng đúng sản phẩm AI đã phát hành. 7/7 test fixture hồi quy, gồm 6 test AI cục bộ thật và 1 cloud ledger mock. Ba ứng dụng calculator, temperature và text mới được sinh bằng model thật từ bản cài. |
| ASF-ENG | PASS. Preview của cả bốn profile đạt kết quả độc lập với dữ liệu qualification. Phiên bản chưa publish, sai project/profile và lock đang giữ bị từ chối. Trạng thái completed, application_error, failed và interrupted được kiểm chứng. |
| ASF-SEC | PASS. Schema input cố định, số hữu hạn, phép toán/chế độ allowlist, text 2 KiB và CSV 64 KiB, không nhận đường dẫn hay command. Archive và manifest được đối chiếu với accepted run trước staging, kiểm tra lại thành viên, mã và wrapper bằng worker nhúng. Gói hoặc manifest bị sửa bị chặn trước sandbox. AppContainer không cấp network capability, có token probe, child-process restriction, deadline 5 giây và cleanup. |
| ASF-QA | PASS. Frontend, 60/60 Rust mặc định, 7/7 fixture = 67/67. Targeted M10 PASS riêng. UI thực tế 5 preview thành công và 2 lỗi ứng dụng đúng kỳ vọng sau khi hiệu chỉnh fixture. |
| ASF-KM | PASS. Lịch sử preview chứa output, exit, input digest, package digest và isolation evidence. Request JSON và CSV tạm được dọn; lịch sử khôi phục sau restart. M9 plan, release và M8 ledger được bảo toàn, không thay đổi head khi preview. |
| ASF-UI | PASS. Preview run, form nhập liệu theo profile, Run in AppContainer, output/exit và lịch sử. Nghiệm thu trên desktop đã cài cho đủ bốn hợp đồng, gồm hai phiên bản từ M7/M9. |
| ASF-REL | PASS. Build offline, NSIS 0.6.0, hash executable đã cài trùng build. Release proof đối chiếu toàn bộ bảy preview, archive, SQLite và snapshot trước/sau uninstall. Bộ cài, manifest và bằng chứng đã bàn giao. |

## Kiểm thử bản cài Windows thực tế

| Preview | Run / project | Dữ liệu | Kết quả |
|---:|---|---|---|
| 1 | 2 / M9LocalReport | amount: 4.125, -0.375, có cột value decoy | completed, exit 0, Total 3.750, Average 1.875 |
| 2 | 2 / M9LocalReport | CSV thiếu cột amount | application_error, exit 2, CSV needs one amount column |
| 3 | 1 / M7InstalledReport | CSV dùng value thay amount | application_error, exit 2, CSV needs one amount column |
| 4 | 1 / M7InstalledReport | amount: 3.75, 1.50 | completed, exit 0, Total 5.250, Average 2.625 |
| 5 | 3 / M10Calculator | 17.5 + (-2.25) | completed, exit 0, 15.25 |
| 6 | 4 / M10Temperature | 15°C | completed, exit 0, 59.0°F |
| 7 | 5 / M10Text | Đà Nẵng, upper | completed, exit 0, ĐÀ NẴNG |

Bản M9 chứa manifest schema 3 gắn plan 1 với run 2. Bản M7 chứa manifest schema 2 và spec amount/3. Ca thử M7 ban đầu nhập value theo giả định sai về fixture, ứng dụng trả lỗi chính xác. Đã đối chiếu manifest, điều chỉnh dữ liệu thử thành amount và tiếp tục trên cùng bản cài, giữ lại cả evidence lỗi ban đầu. Không sửa source sau bộ test đầy đủ.

Sau restart, UI hiển thị hai preview của M9 và mở lại output của preview 1. Release head M7 run 1, M9 run 2 và ba run mới vẫn Active đúng profile. Ledger M8 còn 1290 token và 2894 micro-USD mô phỏng. Không có giao dịch cloud tính phí.

Mỗi preview kiểm chứng đúng hash archive khi stage, AppContainer token, capabilities 0, private read/write denied, loopback denied, child process denied và profile cleanup. Input digest được tính lại từ dữ liệu thử để đối chiếu. Workspace sau uninstall có snapshot SHA-256 trùng snapshot trước uninstall. Đăng ký và executable cài thử đã được dọn.

RSS đỉnh lấy mẫu của cây tiến trình trong lần nghiệm thu tiếp tục là 2256777216 byte (khoảng 2,10 GiB), bao gồm ba lần sinh mã bằng AI.

## Bàn giao

Thư mục F:/AppDevelopment/Releases/ASF-M10/ASF-0.6.0-alpha gồm bộ cài, release-manifest, preview-proof, năm gói mẫu đã chạy thành công và evidence.

| Tệp | SHA-256 |
|---|---|
| ASF-0.6.0-M10-setup.exe | 03ee32112ff5cf37281f5efb569989fc2e6d8d9ffba3c15ef423aef30ddac303 |
| studio.exe | 3c19e16cbfe1434cea9c43d69340828d92376da8f36162b4749406dc13b353bf |

Output preview được lưu trong workspace và có thể chứa dữ liệu nhập. Studio sử dụng dữ liệu CSV dán trực tiếp với giới hạn 64 KiB. Bốn CLI hiện có là phạm vi M10. Bản cài Windows alpha debug, Authenticode NotSigned; WebView2, Python 3.12+ và model/runtime theo workspace. Chưa tạo Git commit.

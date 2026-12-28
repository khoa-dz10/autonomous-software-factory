# M43 — Kiểm thử cục bộ Studio 0.38.0-alpha

Nguồn `b834ce1a2fbb2b642e880af113f68a5ff908fbcd`, nhánh asf-m43 đã push. [CI M43](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52292282197) đạt 2/2 job trên đúng nguồn.

- npm test đạt. Playwright Edge: hai test dynamic locale và sáu kịch bản hồi quy đạt; gồm lịch sử trống, null/0, status, Unicode/HTML literal, giữ lựa chọn, chuyển locale, lỗi/thử lại, kết quả làm mới cũ, số nguyên micro-USD chính xác và vượt miền biểu diễn. Chọn mục hoặc đổi locale không gọi IPC. Không tạo quote hoặc gọi model/cloud qua chức năng xem.
- Rust mặc định 75 đạt, 0 lỗi, 7 bỏ qua (backend M43 không thay đổi). npm audit 0 lỗ hổng, Cargo Audit đạt với cảnh báo field-offset 0.3.7 bị rút.
- Windows Tauri binary 0.38.0 chạy trên bản sao fixture mock ledger M42, hai bản ghi succeeded và transport_failed, Việt/Anh, refresh giữ lựa chọn. SHA-256 SQLite trước/sau khớp `6599ed3acc45f8d24b753b820f81bd5061ee90eb04532dee946ab1426140b260`. Xem Testing/ASF-M43/history-native-proof.json.
- Bộ cài local NSIS chưa ký số đã build từ nguồn trên. SHA-256 `c36968a5ca60cc14d0557d90d4bf6656fc527a63a9a8fe2c4ff0c1b9c3b18cd4`. Bản cài cục bộ ở Releases/ASF-M43/ASF-0.38.0-alpha-local. Native QA dùng đúng binary có SHA-256 `979e7be3535762edbd88be62992bd5055f9054d413c871e07b6d248d633a3dd8`.
- NSIS chuẩn và QA cùng payload SHA-256 `9ff0f71772de7794c56d0bcabce3a8de6dc58ed3a422f458d785299ca1295350`, khác định danh và tên sản phẩm. Cài/gỡ QA riêng, hộp thoại Việt/Anh, 12 lượt mở sáu workspace lịch sử và dữ liệu hạch toán cũ đạt. SHA-256 dữ liệu, bản cài hiện hữu và bản ghi cũ giữ nguyên. Ứng dụng đóng gói mang marker NSIS; binary chưa đóng gói có mã băm khác, payload chuẩn/QA và binary đã cài trùng nhau.
- Mô hình cục bộ trả lời Việt/Anh. Hồi quy M42: 643 token/1.155 micro-USD, đủ 15 lượt, 16 lượt thiếu 288 token. Dự tính SQLite không đổi và quote ngoại tuyến (1,0). Không gửi cloud.
- CI đã kiểm tra digest hai gói 18050731155, 18047434483. Rust 75/0/7 tại máy và CI. Ruff 15 chẩn đoán, Bandit 9 Low/0 Medium/High, Clippy 6 ứng dụng/7 test; cảnh báo field-offset 0.3.7 đã bị rút. API cloud trả phí và nâng cấp tại chỗ chưa thử.

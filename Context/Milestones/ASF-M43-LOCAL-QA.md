# M43 — Kiểm thử cục bộ Studio 0.38.0-alpha

Nguồn `b834ce1a2fbb2b642e880af113f68a5ff908fbcd`, nhánh asf-m43 đã push. [CI M43](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52292282197) đang chạy trên đúng nguồn. Bản công khai hiện hành là M42 0.37.0-alpha.

- npm test đạt. Playwright Edge: hai test dynamic locale và sáu kịch bản hồi quy đạt; gồm lịch sử trống, null/0, status, Unicode/HTML literal, giữ lựa chọn, chuyển locale, lỗi/thử lại, kết quả làm mới cũ, số nguyên micro-USD chính xác và vượt miền biểu diễn. Chọn mục hoặc đổi locale không gọi IPC. Không tạo quote hoặc gọi model/cloud qua chức năng xem.
- Rust mặc định 75 đạt, 0 lỗi, 7 bỏ qua (backend M43 không thay đổi). npm audit 0 lỗ hổng, Cargo Audit đạt với cảnh báo field-offset 0.3.7 bị rút.
- Windows Tauri binary 0.38.0 chạy trên bản sao fixture mock ledger M42, hai bản ghi succeeded và transport_failed, Việt/Anh, refresh giữ lựa chọn. SHA-256 SQLite trước/sau khớp `6599ed3acc45f8d24b753b820f81bd5061ee90eb04532dee946ab1426140b260`. Xem Testing/ASF-M43/history-native-proof.json.
- Bộ cài local NSIS chưa ký số đã build từ nguồn trên. SHA-256 `c36968a5ca60cc14d0557d90d4bf6656fc527a63a9a8fe2c4ff0c1b9c3b18cd4`. Bản cài cục bộ ở Releases/ASF-M43/ASF-0.38.0-alpha-local. Native QA dùng đúng binary có SHA-256 `979e7be3535762edbd88be62992bd5055f9054d413c871e07b6d248d633a3dd8`.
- Chờ kết thúc CI và nghiệm thu đầy đủ installer QA trước khi coi M43 đã phát hành. Chưa thử API cloud trả phí và nâng cấp tại chỗ.

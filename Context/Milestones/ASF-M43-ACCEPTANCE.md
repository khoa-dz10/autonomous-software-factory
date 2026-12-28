# M43 — Nghiệm thu Studio 0.38.0-alpha

Studio 0.38.0-alpha Windows x64. [GitHub Release asf-m43-v0.38.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m43-v0.38.0). Nguồn và tag `b834ce1a2fbb2b642e880af113f68a5ff908fbcd`. [CI 52292282197](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52292282197) đạt 2/2 job. Bộ cài NSIS chưa ký số. SHA-256 `c36968a5ca60cc14d0557d90d4bf6656fc527a63a9a8fe2c4ff0c1b9c3b18cd4`. Đã tải lại bộ cài và SHA256SUMS.txt công khai, mã băm khớp.

Trong **Lịch sử hạch toán cloud**, chọn một khoản gần đây để xem thời điểm, trạng thái, token/USD đã tạm giữ, đã hạch toán và số liệu nhà cung cấp nếu đã ghi nhận. Làm mới giữ định danh còn tồn tại; chọn và chuyển ngôn ngữ chỉ xử lý UI.

## Bằng chứng

- Rust 75/0/7, npm test, tám kịch bản Edge, CI hai job đạt; đã kiểm tra digest bằng chứng.
- Hai bộ cài NSIS có CRC hợp lệ và payload khớp, QA riêng cài/gỡ, sáu workspace 12 lượt, model VI/EN và ledger hai trạng thái đạt. SQLite giữ nguyên.
- Hồi quy ước tính và dự tính M42, quote ngoại tuyến đạt. Xem ASF-M43-LOCAL-QA.md. API cloud trả phí và nâng cấp tại chỗ chưa thử.

Bản phát hành ở Releases/ASF-M43/ASF-0.38.0-alpha. Xem release-manifest.json và evidence/publication.json.

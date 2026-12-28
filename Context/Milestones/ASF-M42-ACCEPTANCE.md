# M42 — Nghiệm thu Studio 0.37.0-alpha

Studio 0.37.0-alpha Windows x64. [GitHub Release asf-m42-v0.37.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m42-v0.37.0). Nguồn và tag `165d291ce92c82b9d06c8c6d77089c378accf1bc`. [CI 52286573694](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52286573694) đạt 2/2 job. Bộ cài NSIS chưa ký số. SHA-256 `d546255b1188e502d985c4cce01d4dad5535e1249ed88d5ea6eb4a9c986ce00f`. Đã tải lại bộ cài và SHA256SUMS.txt qua hai đường dẫn công khai và đối chiếu mã băm.

Trong **Ước tính chi phí cloud**, Studio hiển thị số lượt có thể chi trả, số lượt thêm và giới hạn token/USD. Dự tính 1–100000 lượt cho cùng prompt, mô hình, giá và giới hạn đầu ra. Chạy tác vụ vẫn thực hiện một lượt và kiểm tra lại ngân sách.

## Bằng chứng

- Rust 75/0/7 tại máy và CI; 6/6 ca mô hình bổ sung, 1/1 ledger giả lập. npm test, Edge M32–M42, audit và lease retry đạt.
- NSIS hai ngôn ngữ, cài/gỡ QA riêng, 12 lượt mở trên sáu workspace, hai phản hồi AI cục bộ; SQLite trước/sau và quote ngoại tuyến khớp. Xem ASF-M42-LOCAL-QA.md.
- CI có 13 chẩn đoán Ruff, 9 Bandit Low, 0 Medium/High, 6 cảnh báo Clippy ứng dụng, 7 khi kiểm thử; field-offset 0.3.7 đã bị rút.
- Cloud API trả phí và nâng cấp tại chỗ chưa kiểm thử; bộ cài chưa ký số.

Bản phát hành ở Releases/ASF-M42/ASF-0.37.0-alpha. Xem release-manifest.json và evidence/publication.json.

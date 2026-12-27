# M32 — Checkpoint

- Branch asf-m32, Studio 0.27.0, cơ sở asf-m31-v0.26.0.
- Acceptance cases hỗ trợ full, changed range, surrounding context và tọa độ dòng:cột bắt đầu, kết thúc loại trừ mỗi phía. Ngữ cảnh tối đa 80 Unicode scalar chung mỗi bên; toàn bộ vùng đổi được giữ lại.
- Bổ sung retry atomic replace lease sandbox có giới hạn 500 ms sau khi tái hiện lỗi Windows. Lỗi kéo dài vẫn được trả về; cơ chế AppContainer, Job Object, schema và IPC không đổi.
- Đã hoàn thành nghiệm thu cục bộ, Edge 17 cặp, Rust 72/0/7, native UI 8 lượt mở trên 4 workspace, SQLite và dependency gates đạt.
- Hành động tiếp theo cho phát hành: kiểm tra commit nguồn, CI Windows/security, build NSIS, QA định danh tách biệt, đối chiếu bộ cài chuẩn, bảo toàn bản hiện hữu và cập nhật bằng chứng. M31 vẫn là bản công bố.
- Xem ASF-M32-PLAN.md, ASF-M32-ACCEPTANCE.md và Testing/ASF-M32.

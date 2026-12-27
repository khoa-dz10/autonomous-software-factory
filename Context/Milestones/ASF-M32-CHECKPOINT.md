# M32 — Checkpoint

- Branch asf-m32, Studio 0.27.0, cơ sở asf-m31-v0.26.0.
- Acceptance cases hỗ trợ full, changed range, surrounding context và tọa độ dòng:cột bắt đầu, kết thúc loại trừ mỗi phía. Ngữ cảnh tối đa 80 Unicode scalar chung mỗi bên; toàn bộ vùng đổi được giữ lại.
- Bổ sung retry atomic replace lease sandbox có giới hạn 500 ms sau khi tái hiện lỗi Windows. Lỗi kéo dài vẫn được trả về; cơ chế AppContainer, Job Object, schema và IPC không đổi.
- Đã hoàn thành nghiệm thu cục bộ, Edge 17 cặp, Rust 72/0/7, native UI 8 lượt mở trên 4 workspace, SQLite và dependency gates đạt.
- Đã hoàn thành CI Windows/security, build NSIS, QA định danh tách biệt, đối chiếu bộ cài chuẩn, bảo toàn bản hiện hữu và workspace. [GitHub Release asf-m32-v0.27.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m32-v0.27.0).
- Mã nguồn và tag: 53cc4a8e31452e60cf32d3f0b2739c25105bfa09. [CI 52103345963](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52103345963) đạt 2/2 job. Bộ cài SHA-256 cc20f914813b1d000c5de1ffc08abff818834656b279c8bd72c713ac0f073851, alpha chưa ký số. Đã tải và xác minh công khai hai tài sản.
- M33 chưa xác lập. Xem hồ sơ phát hành M32 trước khi tiếp tục.
- Xem ASF-M32-PLAN.md, ASF-M32-ACCEPTANCE.md và Testing/ASF-M32.

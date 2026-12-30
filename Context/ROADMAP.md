# Lộ trình

## Prompt Studio 0.42.3

Đã sửa hai lỗi đếm và đo lại 26 bài hồ sơ cùng ba bài ngắn. Chờ đo người dùng, phiếu chấm độc lập và kết quả PR trước khi phát hành chính thức. [0.42.3](Milestones/PROMPT-STUDIO-0423-ACCEPTANCE.md).

## Prompt Studio 0.42.2

Đã đo token và lỗi bàn giao. Chờ dữ liệu người dùng theo cặp, phiếu chấm độc lập và xác nhận bản phát hành. [0.42.2](Milestones/PROMPT-STUDIO-0422-ACCEPTANCE.md).

## Prompt Studio 0.42.1 · Update 3

[Kết quả thử nghiệm 0.42.1](Milestones/PROMPT-STUDIO-0421-ACCEPTANCE.md) ghi nhận 13/18 nhiệm vụ đạt, giữ đúng ba trạng thái chưa kiểm thử. Đang chờ dữ liệu người dùng trên ứng viên và đánh giá độc lập. Chưa tạo bản phát hành chính thức.


## Prompt Studio 0.41.0

Update 2 implements project planning, long-term context, session recovery and bilingual field help. Next: independent real-world outcome and user-effort evaluation.


## Update 1 — Prompt Studio 0.40.0

Tích hợp sáu mốc đã có, kiểm tra bản Windows và phát hành sau khi nghiệm thu. Tiếp theo: quản lý ngữ cảnh dài hạn, đánh giá độc lập và mức tiết kiệm công sức.


## Định hướng từ 2026-12-28

Hiến pháp tại `Context/PRODUCT_CONSTITUTION.md` là nguồn mục tiêu chính thức. M1–M43 là lịch sử. Đã khóa mở rộng M44 về hạch toán cloud cùng các hướng ngoài mục tiêu theo `Context/FEATURE_REGISTRY.md`. Ưu tiên kiểm chứng chất lượng thành phẩm và bàn giao ngữ cảnh.

1. **P0 — Quản trị**. Kiểm tra hiến pháp, hướng phát triển, hồ sơ nhiệm vụ và đường dẫn đóng băng. Kiểm tra quy tắc đang áp dụng tại GitHub trước khi kết luận về quyền hợp nhất.
2. **P1 — Giới hạn phạm vi**. Áp dụng danh mục được phép cho từng nhiệm vụ theo SESSION_PROTOCOL.md. Bảo toàn mã và dữ liệu lịch sử.
3. **P1 — Luồng cốt lõi**. Ưu tiên làm rõ ý tưởng, brief có cấu trúc, tạo và kiểm định prompt theo AI đích, sao chép/xuất, tiếp nhận kết quả và tạo prompt tiếp tục. Bắt đầu với luồng thủ công không cần API trả phí.
4. **P2 — Đo hiệu quả**. Thử trên nhiều lĩnh vực với cùng đầu vào và tiêu chí so sánh. Đo mức đầy đủ, số lần sửa, công sức và tổng token/chi phí trên kết quả được chấp nhận. Chỉ mở rộng khi có bằng chứng.

## Lịch sử M1–M43

- M1–M4: E2E calculator, tích hợp Engine, nhiều profile, CSV đa module và sandbox.
- M5–M9: version/rollback, hợp đồng CSV, installer/workspace, ngân sách cloud, planner.
- M10–M12: preview, reusable acceptance cases, release gate.
- M13–M20: export, verify, save/list/archive/restore handoff, compare, export và catalog báo cáo.
- M21: pilot CSV trên 0.16.0, phát hiện gate lần publish đầu thiếu case.
- M22–M28: case trước publish, sửa kỳ vọng, đọc failure, first difference, draft, provenance, so sánh hai phiên bản liền nhau.
- M29: so sánh dọc chuỗi tổ tiên, navigation Earlier/Later, Unicode, case archived/manual và cô lập dự án. Đọc plan và kiểm thử hiện tại trước khi kết luận.
- M30: chọn trực tiếp ca tiền nhiệm để đối chiếu kỳ vọng. Phạm vi và tiêu chí trong Milestones/ASF-M30-PLAN.md.

M29 nghiệm thu đầy đủ ngày 2026-12-27: local QA, hai job CI đạt, vá SQLite; tag asf-m29-v0.24.0.

M30 nghiệm thu Windows 0.25.0-alpha, chọn ca đối chiếu trực tiếp, CI và QA bộ cài đạt. Tag asf-m30-v0.25.0.

M31: Studio 0.26.0-alpha, tô vùng thay đổi kỳ vọng và xem gọn ký tự ẩn. Nghiệm thu Windows, CI và bộ cài đạt. Tag asf-m31-v0.26.0.

M32: Studio 0.27.0, vị trí vùng thay đổi, xem ngữ cảnh giới hạn và ổn định ghi lease sandbox. Nghiệm thu cục bộ, CI và QA bộ cài Windows đạt; công bố tag asf-m32-v0.27.0. Xem Milestones/ASF-M32-ACCEPTANCE.md.

M33: Studio 0.28.0, tìm theo tên/ID và lọc trạng thái/profile Acceptance cases. QA cục bộ, CI và bộ cài Windows đạt; công bố tag asf-m33-v0.28.0. Xem Milestones/ASF-M33-ACCEPTANCE.md.

M34: Studio 0.29.0, kết quả suite mới nhất cho từng ca và bộ lọc theo kết quả. QA cục bộ, CI và bộ cài Windows đạt; công bố tag asf-m34-v0.29.0. Xem Milestones/ASF-M34-ACCEPTANCE.md.

M35: Studio 0.30.0, mở trực tiếp chi tiết kết quả suite của ca. QA cục bộ, CI và bộ cài Windows đạt; công bố tag asf-m35-v0.30.0. Xem Milestones/ASF-M35-ACCEPTANCE.md.

M36: Studio 0.31.0, lịch sử suite theo ca và điều hướng kết quả. QA cục bộ, CI và bộ cài Windows đạt; công bố tag asf-m36-v0.31.0. Xem Milestones/ASF-M36-ACCEPTANCE.md.

M37: Studio 0.32.0-alpha, giao diện Việt/Anh đã phát hành. Xem Milestones/ASF-M37-ACCEPTANCE.md.

M38: Studio 0.33.0-alpha, thông báo động và lỗi song ngữ. Đã công bố asf-m38-v0.33.0. Xem Milestones/ASF-M38-ACCEPTANCE.md.

M39: Studio 0.34.0-alpha, tài liệu, bộ cài và tương tác AI tiếng Việt/English. CI, native QA, local model và công bố tag asf-m39-v0.34.0 đạt. Xem Milestones/ASF-M39-ACCEPTANCE.md.

M40: Studio 0.35.0-alpha, xem trước prompt tổng hợp và định tuyến, chốt snapshot lượt chạy AI. Native QA, local model, CI và công bố tag asf-m40-v0.35.0 đạt. Xem Milestones/ASF-M40-ACCEPTANCE.md.

M41: Studio 0.36.0-alpha, ước tính chi phí theo chính sách workspace trước báo giá. Native QA, đối chiếu SQLite, CI và phát hành asf-m41-v0.36.0 đạt. Xem Milestones/ASF-M41-ACCEPTANCE.md.

M42: Studio 0.37.0-alpha, dự tính số lượt AI theo ngân sách token/USD. QA cục bộ, Windows, CI và bộ cài đạt; công bố asf-m42-v0.37.0. Xem Milestones/ASF-M42-ACCEPTANCE.md.

M43: Studio 0.38.0-alpha, xem chi tiết và làm mới lịch sử hạch toán cloud. QA Windows, AI cục bộ, CI và bộ cài đạt; công bố asf-m43-v0.38.0. Xem Milestones/ASF-M43-ACCEPTANCE.md.

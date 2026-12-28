# M41 — Nghiệm thu Studio 0.36.0-alpha

Studio 0.36.0-alpha Windows x64. [GitHub Release asf-m41-v0.36.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m41-v0.36.0). Nguồn và tag `dbe0f984718de9188be0f974ae404c9c13b1086e`. [CI 52209888107](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52209888107) đạt 2/2 job. Bộ cài NSIS chưa ký số. SHA-256 `90bb981ea0d6e00f6199d1cdf3bc6d78125a293eae685572e3ef60cc22037e82`. Đã tải lại bộ cài và SHA256SUMS.txt qua hai đường dẫn công khai và kiểm tra mã băm.

Chọn **Ước tính chi phí cloud** sau khi nhập lời nhắc để xem tổng token dự kiến, chi phí USD và số dư dự kiến theo chính sách đã lưu cho đúng nhà cung cấp và mô hình. Khi sửa tác vụ hoặc lưu chính sách, Studio xóa kết quả cũ. Tuyến cục bộ có thông báo riêng. Ước tính chỉ đọc SQLite. Khi chạy, Studio kiểm tra lại ngân sách và yêu cầu xác nhận trước khi gửi.

## Bằng chứng

- Xem ASF-M41-LOCAL-QA.md về thử nghiệm tại máy. Bản cài QA, hai lượt kiểm tra ước tính cục bộ, hai phản hồi AI, 12 lần mở trên sáu workspace và đối chiếu báo giá ngoại tuyến đều đạt. Kiểm tra ước tính và báo giá cùng cho 643 token, 0,001155 USD theo chính sách thử. Số dư được tính tại thời điểm đọc.
- CI nguồn trên main và Rust cục bộ cùng đạt 73 ca, 0 lỗi, 7 bỏ qua. Hai gói bằng chứng 18015998086, 18014314812 được kiểm tra digest và nội dung. Windows build, kiểm tra phụ thuộc và Python đạt các điều kiện CI.
- Chẩn đoán bổ sung gồm 14 mục Ruff (UP012 ở test-dynamic-locale.py:396 liên quan đến đối số UTF-8 mặc định), 9 mục Bandit thấp, 0 vừa/cao, 6 cảnh báo Clippy ứng dụng và 7 khi kiểm thử. Cargo cảnh báo field-offset 0.3.7 đã bị rút.
- Kiểm thử cloud dùng báo giá ngoại tuyến và IPC giả lập. API trả phí và nâng cấp tại chỗ chưa được kiểm thử. Bộ cài alpha chưa ký số.

Bản phát hành ở Releases/ASF-M41/ASF-0.36.0-alpha. Xem release-manifest.json, evidence/publication.json và evidence/ci-evidence-ok.json.

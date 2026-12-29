# ASF-CONTINUATION-001 — QA cục bộ

Mục tiêu CORE: giữ đúng nội dung prompt khi nhận kết quả AI ngoài, sửa kết quả theo phản hồi hoặc đề xuất nhiệm vụ tiếp theo theo tiêu chí đã nghiệm thu. Hồ sơ: `Context/Tasks/ASF-CONTINUATION-001.json`. Nguồn nền `origin/main` 9c835b8ea41a8a0ec5d0afad3a9b3afa03adefaf. Thay đổi cục bộ trên nhánh `asf-continuation-001`. Studio 0.39.0.

| Tiêu chí | Kết quả cục bộ |
|---|---|
| Prompt tiếp tục mang nguyên văn prompt dựng từ brief hiện tại | PASS, giải mã JSON và so sánh chuỗi, cả brief thủ công và mẫu giữ chỗ từ ý tưởng |
| Sửa kết quả và bước tiếp có chỉ dẫn riêng | PASS, tiếng Việt và English trong JS; kiểm tra phán quyết trên Edge và Windows |
| Giữ bằng chứng, tiêu chí, quyền đã xác nhận | PASS, checklist và dữ liệu nhiều dòng; checklist lỗi thời được thay bằng checklist chờ đánh giá khi sửa |
| Chặn tiếp tục khi brief chưa rõ hoặc chưa có kết quả, phán quyết, bằng chứng | PASS, kiểm thử JS và Workbench |
| Tương thích hồ sơ v1, lưu/nạp và tải lại | PASS, kiểm thử JS, Edge và WebView2 với profile riêng |

## Kiểm tra đã chạy

- `npm test`: PASS, build TypeScript, locale, workflow và tương tác mô phỏng, ca hồi quy mới cho prompt gốc và đánh giá.
- `scripts/test-dynamic-locale.py` với Edge headless: 3/3 PASS, gồm ca end-to-end mới, 11.159 giây.
- `python scripts/verify_constitution.py`: PASS; 5 kiểm thử constitution và 8 kiểm thử session start PASS; kiểm tra phạm vi cây làm việc bằng validate_changes và alignment_gate PASS.
- `npm exec tauri build -- --no-bundle`: PASS, release profile, build 2m38s. SHA-256 binary `580cd8b7720cb10229daaea70adddff8245ef525f36b0c99708b7088c0b98e6b`.
- Native WebView2 (`http://tauri.localhost`): PASS, luồng giữ chỗ tuyển sinh, sửa kết quả, lưu và nạp sau reload, cập nhật kết quả, chấm tiêu chí và đề xuất bước tiếp. Workspace và profile riêng, script và ảnh ở Testing/ASF-CONTINUATION-001.
- Rust default regression (`cargo test --locked --manifest-path src-tauri/Cargo.toml -j 1 -- --test-threads=1`): 75 PASS, 0 FAIL, 7 ignored, 377.38 giây.

## Giới hạn bằng chứng

Prompt gốc được dựng lại theo hồ sơ hiện hành và quy tắc phiên bản đang chạy. Hồ sơ v1 chưa lưu bản lịch sử bất biến của từng prompt đã gửi; các bản dựng cũ có thể khác. Các kiểm thử mô phỏng đánh giá của người dùng, chưa đo chất lượng phản hồi từ mô hình ngoài, chi phí hoặc hiệu quả so với prompt thông thường. Bản thực thi đã build cục bộ; CI GitHub, bộ cài, nâng cấp và phát hành chưa thực hiện trong mốc này. API trả phí: 0 lượt.

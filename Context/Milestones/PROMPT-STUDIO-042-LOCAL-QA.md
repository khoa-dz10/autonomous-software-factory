# Update 3 — Kết quả thử nghiệm ngữ cảnh

**Kết quả vòng đầu trước tối ưu.** Xem [đợt kiểm chứng tiếp theo](PROMPT-STUDIO-042-FIELD-QA.md) để đối chiếu ứng viên hiện tại.

## Đối chiếu hiến pháp

Hướng P2 đo mức chấp nhận, rework, token/cost, công sức và kết quả đa phiên phù hợp CORE; bổ sung ghim bằng chứng thuộc CORE context/prompt. Checksum Hiến pháp PASS. Không gọi API trả phí (0 lượt).

## Kết quả cục bộ

| Chỉ số | Ordinary | Studio 0.41 (không ghim) | Studio ứng viên 0.42 (ghim) |
|---|---:|---:|---:|
| Dữ kiện bước đầu có trong prompt | 3/3 | 0/3 | 3/3 |
| Đạt ngay | 2/3 | 0/3 | 2/3 |
| Đạt sau tối đa một lần sửa | 2/3 | 0/3 | 2/3 |
| Lượt sửa | 1 | 3 | 1 |
| Tổng token ước lượng | 1059 | 2626 | 1769 |
| Token/kết quả đạt | 529.5 | Không xác định | 884.5 |

Ordinary được lặp lại ở lần chạy ứng viên và cho cùng số liệu token và phán quyết. Mỗi hồ sơ giữ nguyên bằng chứng bước đầu sau 12 vòng tuần tự JSON serialize/parse, tổng cộng 36 vòng cho mỗi lần thử. Khi không ghim, projectContext chỉ đưa vào năm bước đã đạt gần nhất. Tính năng ghim giữ nguyên toàn văn bằng chứng đã chọn, tối đa 5 mục. Bước mất trạng thái đạt không chuyển bằng chứng ghim vào prompt. Kết quả tiếng Việt chưa đạt trong cả hai nhánh và cả hai lần chạy. Studio ghim giúp giữ dữ kiện nhưng số token trên kết quả đạt vẫn cao hơn ordinary; chưa có bằng chứng ưu thế tổng thể.

Các file thô được lưu ngoài repo tại `Testing/Prompt-Studio-042-context-eval` và `Testing/Prompt-Studio-042-pinned-eval`. `share/review.json` chứa phiếu đánh giá bỏ tên nhánh, chưa được điền. Không đo công sức thực tế từ thời gian chạy máy. Xem `PROMPT-STUDIO-042-EVALUATION-PLAN.md` để tiến hành thử nghiệm thực tế có đối chứng.

## Kiểm tra kỹ thuật

- `npm test` PASS; module benchmark unit 7/7; governance unit 13/13; checksum constitution và kiểm tra scope cây làm việc PASS.
- Edge 6/6 PASS, gồm pin bằng chứng trên 500 ký tự, nạp lại, checkpoint, nhập và cô lập dự án. Kiểm thử final renderer khớp byte prompt đã dùng để inference ở cả hai lần chạy; kiểm tra pin không trùng, giới hạn 5 và dữ liệu sai kiểu.
- Windows Tauri 0.42.0 release build PASS. Lần đóng gói NSIS đầu báo file bị khóa; chạy lại `npm exec tauri bundle -- --bundles nsis` thành công. Builder báo metadata bundle đã được patch; bộ cài chưa ký số, SHA-256 `55652b98d265d3b8ddf83976be49cd0657919902512ff270e139a765ad709c0f`. Binary SHA-256 `9331173ea4325bf1e8cfe3ba90a6024e079d202826be176e0439a3f260f6ab55`.
- Native WebView2 profile riêng: pin, kế hoạch, hai dự án, checkpoint, import, khôi phục sau reload và đóng/mở process, hướng dẫn tiếng Việt/Anh PASS.
- Phiếu `share/review.html` đã kiểm tra xuất JSON sáu mẫu bằng dữ liệu thử form. Chưa có phán quyết người chấm thực tế.
- Rust default regression on candidate: 75 passed, 0 failed, 7 ignored (specialized fixtures/model); 319.09 seconds. Initial test compile was stopped to reuse prior QA target cache, then full suite completed.
- Installed evaluation candidate 0.42.0 at the local evaluation directory with NSIS exit 0, installed executable SHA-256 matches the tested binary. Actual before/after profile: 2 SQLite projects, 2 WebView local storage records, same workspace; every original storage record hash preserved; SQLite integrity OK and logical dump hash identical. Native installed restart and long-evidence pin test PASS using isolated profile and workspace.
- Backup 0.41.0 executable, installer, registry manifest, SQLite backup and WebView Local Storage in `Testing/Prompt-Studio-042-candidate/backup`. Candidate installer, SHA256SUMS and raw QA evidence are in the same candidate folder.
- Local installation is for evaluation. Independent reviewer response, actual human effort and comparable real-world outcomes remain pending. No PR or publication for this candidate.

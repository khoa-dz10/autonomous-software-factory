# M31 — Đọc nhanh vùng thay đổi của kỳ vọng

## Nhu cầu và phạm vi
M30 giữ cố định ca hiện tại và cho chọn trực tiếp tiền nhiệm. Với tối đa 16 KiB mỗi luồng, vị trí sai đầu tiên cùng hai khối văn bản đầy đủ chưa cho biết thay đổi kết thúc ở đâu. Studio 0.26.0 thêm vùng đối chiếu trong Acceptance cases. Rust vẫn quyết định ca hợp lệ và luồng nào khác. Giao diện dùng dữ liệu đã tải, chỉ đọc và giữ dữ liệu đã chuẩn hóa đúng một lần. Phạm vi Windows cục bộ trên asf-m31 từ tag asf-m30-v0.25.0.

## Tiêu chí nghiệm thu
1. Mỗi stdout/stderr khác nhau có một vùng từ điểm khác đầu tiên đến trước hậu tố chung dài nhất còn lại. Ưu tiên tiền tố, tránh chồng lấn. Giữ nguyên phần giữa nếu có nhiều sửa đổi. Đếm theo Unicode scalar như Rust.
2. Mặc định hiển thị đầy đủ, tô vùng cũ/mới, chỉ rõ phía không có ký tự bằng độ dài 0. Có nút xem riêng vùng với ký tự điều khiển và khoảng trắng nhận biết được. Quay lại khôi phục chính xác nội dung. Độc lập từng luồng. Nội dung giống nhau hoặc chỉ khác mã thoát dùng giao diện M30.
3. Thử chèn, xóa, thay, ký tự đ, emoji, tab, dấu cách, xuống dòng cuối, chuỗi rỗng, ký tự HTML, nhiều điểm khác và đầu ra sát 16 KiB. Đối chiếu cặp gần/xa, ca sửa tay và lưu trữ, thao tác trực tiếp, Earlier/Later, lỗi IPC, đổi dự án. Lỗi giữ cặp đang xem, đổi cặp thành công trở về chế độ đầy đủ.
4. npm test, Rust mặc định, build desktop. Kiểm tra giao diện Windows qua hai lượt mở trên bốn bản sao history/manual/chain/equal. So với SQLite chỉ đọc, giữ nguyên SHA-256, integrity_check và foreign_key_check. Ghi riêng mô phỏng IPC, các ca bỏ qua và bằng chứng cho từng môi trường.
5. Cập nhật hồ sơ, bàn giao và xác minh snapshot. Bộ cài, CI từ xa, tag và công bố là bước phát hành riêng.

## Điều kiện phát hành M31

Theo yêu cầu tiếp tục phát hành, kiểm tra mã đã push trên asf-m31 và main. Chạy lại npm test, Rust mặc định và Edge trên mã đó, xác minh hai job GitHub Actions. Build NSIS release cho Windows x64 và kiểm tra phiên bản, chữ ký, CRC và SHA-256. Dùng gói QA tên và định danh tách biệt có chương trình trùng từng byte với bộ cài chuẩn. Thử cài, mở hai lần từng workspace trong bốn workspace, kiểm tra hai chế độ và đối chiếu lại SQLite. Gỡ QA và đối chiếu bản cài có sẵn. Ghi bằng chứng, tag và manifest. Bản công bố theo kênh alpha M30, có ghi chú về chữ ký số.

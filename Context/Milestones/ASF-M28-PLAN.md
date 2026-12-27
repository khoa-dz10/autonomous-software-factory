# M28 — So sánh kỳ vọng giữa hai phiên bản của ca kiểm thử

M27 ghi nguồn gốc của ca đã sửa. M28 giúp người dùng xác định giá trị cũ và mới trong từng trường đã đổi. So sánh đúng cặp ca được liên kết bằng dữ liệu M27, kể cả ca lưu trữ, ca sửa bằng tay và ca sửa dựa trên lần phát hành. Hiển thị mã thoát nếu có thay đổi, dòng và cột của ký tự đầu tiên lệch cùng nội dung từng đầu ra thay đổi. Hai kỳ vọng đã lưu đều được chuẩn hóa lúc lưu nên so sánh trực tiếp, kể cả khi kết thúc bằng dòng trống có chủ đích.

Nghiệm thu trên bản cài QA riêng với hai bản sao workspace M27. Kiểm tra cặp 12 và 15, cặp thủ công 15 và 16 trên workspace khác, ca cũ thiếu liên kết, thu gọn và mở lại, khởi động lại, và đối chiếu tệp SQLite. Giữ chức năng mở kết quả phát hành đã có. Chạy bộ hồi quy mặc định, đóng gói Studio 0.23.0-alpha rồi lưu bằng chứng và tag cục bộ.

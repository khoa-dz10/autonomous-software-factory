# M21 — Pilot CSV đối soát chi phí

Chạy trên Studio 0.16.0 với dữ liệu tổng hợp tách riêng. Dùng một cột amount có chi phí và hoàn tiền, cùng cột amount_usd để kiểm tra chọn cột. Hệ thống lập kế hoạch, người dùng duyệt, Engine tạo và kiểm thử, publish lần đầu, nhập ca chấp nhận và kích hoạt lại qua gate, xuất gói và xác minh. Dùng Decimal trong Python làm số đối chiếu độc lập. Đo thời gian theo giai đoạn, số lần tạo lại, bước thủ công và khả năng gắn ca kiểm thử trước lần publish đầu tiên.

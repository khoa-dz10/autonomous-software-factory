# ASF-M17 — Nghiệm thu lưu trữ gói đã nhận

**M17 hoàn thành, đạt tiêu chí nghiệm thu của cả 8 vai trò.**

Studio 0.13.0 bổ sung Archive và Restore cho danh mục M16. Phạm vi được chọn từ tám vai trò. Gói được chuyển giữa Releases/asf-received và Releases/asf-archived theo SHA-256, dưới khóa workspace. Danh mục phản ánh vị trí lưu thực tế và kiểm tra được cả gói đã lưu trữ.

| Vai trò | Kiểm chứng |
|---|---|
| ASF-ARC | Rename nguyên thư mục giữa hai kho, trạng thái duy trì qua restart. Dữ liệu nhận M16 mở trực tiếp. |
| ASF-AI | Sáu gói thuộc bốn CLI đã tạo ở các mốc trước. Thao tác quản lý cục bộ. |
| ASF-ENG | Archive rồi Restore thành công trên giao diện. Nhận trùng trong thời gian archived trả hướng dẫn Restore. |
| ASF-SEC | SHA-256 phải đúng định dạng để chọn thư mục. Khi đích trùng, hai bên được giữ nguyên qua kiểm thử. |
| ASF-QA | Frontend, kiểm thử chuyên biệt và 70/70 kiểm thử Rust đạt. QA bản cài xác nhận restart, xung đột, restore và Verify handoff. |
| ASF-KM | Sáu gói cuối cùng giữ đủ bốn tệp và hash, từng byte khớp baseline M16. SQLite snapshot trước/sau khớp baseline. |
| ASF-UI | Chuyển đổi giữa Received handoffs và Archived handoffs, với Archive hoặc Restore theo danh mục. |
| ASF-REL | NSIS 0.13.0 build offline. Bộ QA định danh riêng dùng cùng executable cài/gỡ thành công. Bản 0.6.0 đối chiếu khớp. |

Trên workspace QA có sáu gói, đưa calculator run 6 vào lưu trữ để còn năm gói nhận. Khởi động lại vẫn thấy một gói lưu trữ. Thử nhận lại bị chặn. Tạo đích thử đã có tệp rồi bấm Restore và xác nhận cả gói nguồn lẫn tệp ở đích còn nguyên. Sau khi gỡ đích thử, khôi phục và xác minh gói nhận đạt. Danh mục kết thúc ở sáu gói nguyên vẹn, kho lưu trữ trống.

Bộ cài Windows alpha debug chưa ký số. Nghiệm thu cài/gỡ thực hiện với bộ QA riêng. Bộ cài phát hành đã đối chiếu SHA-256.

| Tệp | SHA-256 |
|---|---|
| ASF-0.13.0-M17-setup.exe | 48737d34845ad7be8356ed27a04ad4eb5ff5163163defd7a9763c4835b4b3aea |
| studio.exe | 880f99949dbeb1c27755f3817ec005de65e86b424e060a1311581b50f7938ac3 |
| ASF-0.13.0-M17-QA-setup.exe | 9b844816e62a2ffa730d71e6554becdcb6e70ab81e94f3e53bfd46196d35ade9 |

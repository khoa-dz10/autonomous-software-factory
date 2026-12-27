# Bàn giao sau M31

Studio 0.26.0-alpha cho Windows x64 đã đạt tiêu chí phát hành M31. Trong Acceptance cases, mở Compare expectations và chọn ca cũ. Mỗi luồng khác nhau có một vùng tô giữa tiền tố và hậu tố chung. Show changed range cho xem khoảng trắng, tab, xuống dòng và vùng rỗng. Show full output khôi phục nguyên văn. Luồng giống nhau hoặc chỉ khác mã thoát giữ giao diện M30.

- Source 6575eeca4f87f317ab74a61d4705a4db340878eb. [CI 52097799439](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52097799439) đạt cả hai job. Rust cục bộ và CI 72 đạt, 0 lỗi, 7 bỏ qua. Đọc Context/Milestones/ASF-M31-PLAN.md và Context/Milestones/ASF-M31-ACCEPTANCE.md trước phiên tiếp theo.
- [GitHub Release asf-m31-v0.26.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m31-v0.26.0). Bộ cài Windows x64 NSIS alpha chưa ký số. SHA-256 ef8e86ffe6ba1bd40cb4b0f7aff445c4ad3c937d5a175bbc18a5a763449fa706. Đối chiếu tệp thực thi qua bộ cài chuẩn, QA, và thư mục sau cài đạt. 8 lượt mở trên 4 workspace đạt, 8 cặp luồng khớp dữ liệu. 4 tệp SQLite và cơ sở dữ liệu gốc giữ nguyên SHA-256. Gỡ QA và kiểm tra lại bản cài hiện hữu đạt.
- Mã nguồn phát hành là 6575eec. Tag có thêm tài liệu và bàn giao. Bản cục bộ ở Releases/ASF-M31/ASF-0.26.0-alpha, biên bản và log ở Testing/ASF-M31/release-qa. Bằng chứng cục bộ nằm ngoài Git.

Phiên sau chạy onboard và đối chiếu tag với hồ sơ công bố. M32 chưa xác định. Giữ riêng năm thư mục M1 và hai nhật ký cũ. Chưa có bằng chứng từ bảy ca cần môi trường riêng, cloud trực tiếp hay ký số.

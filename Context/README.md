# Hướng dẫn sử dụng hệ thống ngữ cảnh
1. Clone repo và mở thư mục repo trong AI mới. Đọc AGENTS.md và Context/PUBLISHED_STATE.md.
2. Chạy python scripts/context_sync.py onboard. Trạng thái hiện tại được sinh từ Git và dữ liệu của checkout; kế hoạch, checkpoint, nghiệm thu dùng Documentation/ nếu có, nếu không đọc Context/Milestones/.
3. Đọc source và bằng chứng liên quan. Không suy đoán rằng các phần M29 chưa commit trên máy phát triển đã được đưa lên repo.
4. Cuối phiên chạy finish với summary/next/verification thực tế. Nhật ký Sessions/*.json độc lập; finish sao chép tài liệu milestone đã có từ workspace, bỏ liên kết hội thoại riêng và đường dẫn hồ sơ cá nhân.
5. Chạy verify; khi cần làm mới snapshot dùng refresh; khi cần sao chép tài liệu dùng sync-docs. CURRENT_STATE.md/json là snapshot cục bộ được Git bỏ qua, không gây thay đổi tracked khi clone mới.
6. Trên Windows, có thể chạy PowerShell scripts/install_context_refresh.ps1 để đăng ký tác vụ cập nhật ngữ cảnh mỗi 5 phút và khi đăng nhập. Tác vụ hiện có trên máy phát triển.
7. Commit và push tài liệu, nhật ký đã rà soát khi được phép. Không tự động push; workspace, mô hình, installer và QA thô cần được chuyển riêng qua kênh được phép.
AI có thể bị tắt trước khi ghi bàn giao; tác vụ định kỳ vẫn cập nhật những thay đổi có thể quan sát, không thể ghi ý định hoặc kết quả kiểm thử chưa lưu.

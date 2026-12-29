# Quy trình phiên làm việc ASF

ASF là tên sản phẩm và repository hiện dùng. Giữ cách viết AFS trong câu lệnh quy ước đã trao đổi để người dùng tiếp tục sử dụng được.

## Bắt đầu và tiếp tục

`AFS START`, `AFS CONTINUE` và `Tiếp tục ASF` là quy ước giao việc cho AI. Chúng không tự chạy lệnh hệ điều hành. AI đọc `AGENTS.md`, chạy `python scripts/context_sync.py bootstrap` từ thư mục repo, rồi đối chiếu yêu cầu người dùng. Bootstrap xác minh hiến pháp, kiểm tra hồ sơ nhiệm vụ ứng viên nếu có, in trạng thái Git và tóm tắt phiên gần nhất; không tự sửa dữ liệu hoặc cấp quyền thực thi. Dùng `--task <file>` khi cần xem hồ sơ cụ thể. Nếu nhiệm vụ đã xong, mâu thuẫn hay chưa được duyệt, không tự bắt đầu. Chỉ tải mã nguồn, kế hoạch và bằng chứng liên quan.

Trước khi sửa, tạo hoặc chọn hồ sơ nhiệm vụ JSON đã được người dùng giao. Ví dụ cấu trúc dưới đây dùng cho nhiệm vụ mới, cần thay nội dung theo yêu cầu thực tế.

Hồ sơ công việc hiện tại nằm tại `Context/active-task.json`. AI cập nhật hồ sơ theo yêu cầu mới và giữ kết quả thực tế trong nhật ký phiên.

```json
{
  "id": "TASK-001",
  "classification": "CORE",
  "workstreams": ["prompt", "evaluation"],
  "mission_benefit": "Giúp người dùng kiểm tra prompt trước khi chuyển giao",
  "scope": "Chỉ kiểm tra prompt và hiển thị kết quả",
  "acceptance": "Có kiểm thử cho prompt hợp lệ và thiếu tiêu chí nghiệm thu"
}
```

Chạy `python scripts/context_sync.py start --task <duong-dan-json>`. Lệnh kiểm tra checksum và cấu trúc nhiệm vụ, sau đó hiển thị ngữ cảnh ngắn. AI phải đối chiếu ý nghĩa, quyền hạn và phạm vi với yêu cầu thực tế trước khi sửa. Kết quả qua gate không chứng minh nhiệm vụ đúng mục tiêu. CORE và ENABLER chỉ đủ điều kiện xem xét. OPTIONAL cần chủ dự án duyệt riêng trước khi thực hiện, OUT_OF_SCOPE dừng. Nếu được duyệt, ghi quyết định và phạm vi trước khi đánh giá lại phân loại, không đổi nhãn chỉ để vượt gate.

## Khóa hướng phát triển

Áp dụng cho cả bootstrap, start và alignment_gate.py. Liệt kê mọi hướng công việc trong mảng workstreams. CORE cho phép brief, research, planning, prompt, context, evaluation, benchmark. ENABLER cho phép alignment, accessibility, security, cost-control, ai-adapter và bắt buộc khai báo supports là một hướng CORE cụ thể. Ghi lợi ích trực tiếp và cách kiểm chứng. Tách hồ sơ khi có nhiều phân loại.

Đối chiếu Context/FEATURE_REGISTRY.md trước khi triển khai. Dừng toàn bộ nhiệm vụ trộn hướng đã khóa. Chỉ chủ dự án được mở lại bằng quyết định rõ ràng về phạm vi và tiêu chí. Các hồ sơ lịch sử thiếu workstreams chỉ để tra cứu. Bộ lọc từ khóa có thể chặn cả mô tả ví dụ hoặc bỏ sót cách diễn đạt khác. Đối chiếu công việc thực tế với mục tiêu trước khi sửa, không đổi nhãn hoặc lược bỏ phần bị khóa để qua cổng.

## GitHub main

Mỗi pull request thêm đúng một file Context/Tasks/<id>.json theo mẫu ở trên. Dùng tên trùng id, chỉ gồm chữ cái tiếng Anh, số, dấu gạch ngang và gạch dưới. Chạy start với chính file đó. Giữ hồ sơ công khai ngắn gọn, loại thông tin cá nhân và dữ liệu cục bộ. Dùng nhánh riêng từ main mới nhất. Sau khi commit và cập nhật origin/main, chạy `python scripts/check_scope.py origin/main`.

Check ASF constitution integrity chạy kiểm thử, kiểm tra hồ sơ mới và đối chiếu đường dẫn đóng băng trong scripts/check_scope.py theo phiên bản main. Các file dùng chung cần được đối chiếu nội dung khi duyệt. Nếu có xung đột, dừng và báo chủ dự án. Không tự vô hiệu hóa kiểm tra.

## AI tiếp quản

Codex và Antigravity: mở đúng thư mục Studio để nhận AGENTS.md. Claude Code và Gemini CLI: dùng adapter nếu được hỗ trợ; mọi AI chỉ có quyền đọc file/terminal khi công cụ đã được cấp quyền. ChatGPT qua Remote Desktop Commander: yêu cầu đọc AGENTS.md và chạy bootstrap một lần trong mỗi chat mới; nếu không có kết nối, dừng. Không có prompt nào tự chạy khi chat không có quyền truy cập repo. Kiểm tra runtime riêng trước khi tuyên bố tự động tiếp quản.

## Kiểm toán và kết thúc

`AFS AUDIT` yêu cầu rà soát độc lập theo hiến pháp, diff, tiêu chí nghiệm thu và bằng chứng. Phân biệt kết quả đã chạy với giả định. Không sửa mã khi người dùng chỉ yêu cầu kiểm toán.

`AFS CLOSE` yêu cầu ghi kết quả và bước tiếp theo bằng `python scripts/context_sync.py finish --summary "..." --next "..." --verification "..."`, sau đó chạy `python scripts/context_sync.py verify`. Nếu kiểm thử chưa chạy, ghi rõ. Bàn giao không đồng nghĩa phát hành.

Chỉ chủ dự án quyết định thay đổi hiến pháp hoặc cơ chế bảo vệ. Checksum và CI cục bộ không ngăn được người có quyền sửa cả tài liệu lẫn mã kiểm tra. Bảo vệ nhánh và phê duyệt độc lập cần được xác minh trên GitHub. Không tự commit, push hoặc thay đổi quyền.

export type Locale = 'vi' | 'en';
const storageKey = 'asf.studio.locale';

// The English source phrases are stable catalog keys. Keep identifiers and user data
// outside the catalog; translate only UI-owned text.
const vietnamese: Record<string, string> = {
  'Language': 'Ngôn ngữ',
  'LOCAL WORKSPACE': 'KHÔNG GIAN LÀM VIỆC CỤC BỘ',
  'Create project': 'Tạo dự án',
  'Project name (ASCII)': 'Tên dự án (ASCII)',
  'Goal': 'Mục tiêu',
  'Create scaffold': 'Tạo bộ khung',
  'Projects': 'Dự án',
  'Discovery': 'Khảo sát',
  'Requirements': 'Yêu cầu',
  'UI UX': 'Giao diện và trải nghiệm',
  'Architecture': 'Kiến trúc',
  'Implementation': 'Triển khai',
  'Testing': 'Kiểm thử',
  'Release': 'Phát hành',
  'Design': 'Thiết kế',
  'Plan': 'Lập kế hoạch',
  'Implement': 'Triển khai',
  'Test': 'Kiểm thử',
  'Review': 'Rà soát',
  'Verify': 'Xác minh',
  'Done': 'Hoàn tất',
  'Unknown': 'Không xác định',
  'Status: {status}': 'Trạng thái: {status}',
  'Open project': 'Mở dự án',
  'Use project context': 'Dùng ngữ cảnh dự án',
  'Created: {name}': 'Đã tạo: {name}',
  'Connection error': 'Lỗi kết nối',
  'Studio runtime': 'Môi trường chạy Studio',
  'Checking installation…': 'Đang kiểm tra cài đặt…',
  'Version {version} · Embedded workers · Python {python}': 'Phiên bản {version} · Worker tích hợp · Python {python}',
  'Workspace {name}': 'Không gian làm việc {name}',
  'ready': 'sẵn sàng',
  'missing': 'thiếu',
  'found': 'đã tìm thấy',
  'configured': 'đã cấu hình',
  'enabled': 'đã bật',
  'disabled': 'đã tắt',
  'None': 'Chưa chọn',
  'Local AI': 'AI cục bộ',
  'Checking engine...': 'Đang kiểm tra engine…',
  'Project:': 'Dự án:',
  'Selected project': 'Dự án đang chọn',
  'Clear': 'Xóa lựa chọn',
  'Workflow': 'Quy trình',
  'General': 'Chung',
  'View original skill': 'Xem skill gốc',
  'Original skill source': 'Nội dung skill gốc',
  'Complexity': 'Độ phức tạp',
  'Complex task': 'Tác vụ phức tạp',
  'Cloud budget': 'Ngân sách cloud',
  'Provider': 'Nhà cung cấp',
  'OpenAI': 'OpenAI',
  'OpenRouter': 'OpenRouter',
  'Checking configuration...': 'Đang kiểm tra cấu hình…',
  'Model identifier': 'Mã định danh mô hình',
  'provider/model': 'provider/model',
  'Workspace token cap': 'Giới hạn token của workspace',
  'Workspace USD cap': 'Giới hạn USD của workspace',
  'Input USD per million tokens': 'Giá đầu vào (USD/triệu token)',
  'Output USD per million tokens': 'Giá đầu ra (USD/triệu token)',
  'Use verified model rates. Reservations are local estimates and provider billing may differ.': 'Sử dụng bảng giá mô hình đã xác minh. Khoản dự trù được ước tính cục bộ và có thể khác hóa đơn của nhà cung cấp.',
  'Save budget policy': 'Lưu chính sách ngân sách',
  'Cloud accounting history': 'Lịch sử hạch toán cloud',
  'Create offline quote': 'Tạo báo giá ngoại tuyến',
  'Request live API after confirmation': 'Gửi yêu cầu API sau khi xác nhận',
  'Prompt': 'Lời nhắc',
  'Run task': 'Chạy tác vụ',
  'Cancel': 'Hủy',
  'API key: {key} | Network: {network}': 'Khóa API: {key} | Mạng: {network}',
  'Model: {model} | Engine: {engine} | Skills: {skills}': 'Mô hình: {model} | Engine: {engine} | Skill: {skills}',
  'Workflow Executor': 'Thực thi quy trình',
  'Project name': 'Tên dự án',
  'Load workflow': 'Tải quy trình',
  'Workflow stage': 'Giai đoạn quy trình',
  'Evidence (user supplied)': 'Bằng chứng (do người dùng cung cấp)',
  'Approve current step': 'Phê duyệt bước hiện tại',
  'Advance workflow': 'Chuyển bước tiếp theo',
  'Prepare AI task': 'Chuẩn bị tác vụ AI',
  'Unverified AI drafts': 'Bản nháp AI chưa xác minh',
  'Draft content': 'Nội dung bản nháp',
  'Save draft': 'Lưu bản nháp',
  'Refresh drafts': 'Làm mới bản nháp',
  'ASF self-test': 'Tự kiểm thử ASF',
  'Runs only the ASF Rust test suite. Not evidence for other projects.': 'Chỉ chạy bộ kiểm thử Rust của ASF. Bằng chứng áp dụng cho ASF.',
  'Approve offline self-test': 'Phê duyệt tự kiểm thử ngoại tuyến',
  'Run ASF tests': 'Chạy kiểm thử ASF',
  'Self-test result': 'Kết quả tự kiểm thử',
  'ASF test history': 'Lịch sử kiểm thử ASF',
  'Refresh test history': 'Làm mới lịch sử kiểm thử',
  'Automatic development': 'Phát triển tự động',
  'Local AI · AppContainer · Functional tests · Verified package': 'AI cục bộ · AppContainer · Kiểm thử chức năng · Gói đã xác minh',
  'Engine project name': 'Tên dự án cho engine',
  'Requirements plan': 'Kế hoạch yêu cầu',
  'Analyze project requirements': 'Phân tích yêu cầu dự án',
  'Requirements plans': 'Các kế hoạch yêu cầu',
  'Manual build': 'Xây dựng thủ công',
  'CSV numeric column': 'Cột số trong CSV',
  'CSV decimal places': 'Số chữ số thập phân CSV',
  'Refresh engine history': 'Làm mới lịch sử engine',
  'Module plan and status': 'Kế hoạch và trạng thái module',
  'Engine run evidence': 'Bằng chứng lần chạy engine',
  'Published versions': 'Các phiên bản đã phát hành',
  'Publishing and activating a version runs qualification and all enabled acceptance cases for its profile before changing the active version.': 'Khi phát hành hoặc kích hoạt phiên bản, hệ thống chạy xác minh và toàn bộ ca nghiệm thu đang bật của profile trước khi thay đổi phiên bản đang hoạt động.',
  'Exported handoff SHA-256': 'SHA-256 của gói bàn giao đã xuất',
  'Verify a received handoff': 'Xác minh gói bàn giao đã nhận',
  'Local handoff folder': 'Thư mục bàn giao cục bộ',
  'Handoff SHA-256 from the sender': 'SHA-256 gói bàn giao từ người gửi',
  'Verify handoff': 'Xác minh gói bàn giao',
  'Verify and save handoff': 'Xác minh và lưu gói bàn giao',
  'Received handoffs': 'Gói bàn giao đã nhận',
  'Integrity is checked against the saved folder SHA-256. Confirm the code with the sender to establish its source.': 'Tính toàn vẹn được kiểm tra theo SHA-256 thư mục đã lưu. Xác nhận mã với người gửi để xác lập nguồn.',
  'Refresh received handoffs': 'Làm mới các gói bàn giao đã nhận',
  'Show archived handoffs': 'Hiện gói bàn giao đã lưu trữ',
  'Choose a baseline handoff to compare.': 'Chọn gói bàn giao làm mốc so sánh.',
  'Clear baseline': 'Xóa mốc so sánh',
  'Handoff comparison': 'So sánh gói bàn giao',
  'Export comparison report': 'Xuất báo cáo so sánh',
  'Saved comparison reports': 'Các báo cáo so sánh đã lưu',
  'Refresh comparison reports': 'Làm mới báo cáo so sánh',
  'Saved comparison report': 'Báo cáo so sánh đã lưu',
  'Release history': 'Lịch sử phát hành',
  'Run input and acceptance cases': 'Đầu vào chạy và ca nghiệm thu',
  'Run in AppContainer': 'Chạy trong AppContainer',
  'Save an acceptance case': 'Lưu một ca nghiệm thu',
  'Input and expected output are stored in this workspace and are checked when publishing or activating a version of this profile.': 'Dữ liệu đầu vào và kỳ vọng được lưu trong workspace này, sau đó được kiểm tra khi phát hành hoặc kích hoạt phiên bản của profile.',
  'Case name': 'Tên ca',
  'Expected exit code': 'Mã thoát kỳ vọng',
  'Expected standard output': 'Đầu ra chuẩn kỳ vọng',
  'Expected error output': 'Đầu ra lỗi kỳ vọng',
  'Save acceptance case': 'Lưu ca nghiệm thu',
  'Preview history': 'Lịch sử chạy thử',
  'Preview output': 'Đầu ra chạy thử',
  'Acceptance cases': 'Ca nghiệm thu',
  'Filter acceptance cases': 'Lọc ca nghiệm thu',
  'Find by case name or ID': 'Tìm theo tên hoặc ID ca',
  'Name or #12': 'Tên hoặc #12',
  'Status': 'Trạng thái',
  'All statuses': 'Mọi trạng thái',
  'Enabled': 'Đang bật',
  'Archived': 'Đã lưu trữ',
  'Profile': 'Cấu hình',
  'All profiles': 'Mọi cấu hình',
  'Suite result': 'Kết quả bộ kiểm thử',
  'All results': 'Mọi kết quả',
  'Passed': 'Đạt',
  'Failed': 'Thất bại',
  'Error': 'Lỗi',
  'Interrupted': 'Bị gián đoạn',
  'Skipped': 'Bỏ qua',
  'Pending': 'Đang chờ',
  'No recorded result': 'Chưa có kết quả',
  'Clear filters': 'Xóa bộ lọc',
  'Use actual results as draft': 'Dùng kết quả thực tế làm bản nháp',
  'Check the recorded results against your requirements before saving.': 'Kiểm tra kết quả đã ghi nhận với yêu cầu trước khi lưu.',
  'Saving activates a new case with the same input and archives this case.': 'Khi lưu, ca mới có cùng đầu vào sẽ được bật và ca hiện tại được lưu trữ.',
  'Save revised case': 'Lưu ca đã sửa',
  'Acceptance suite history': 'Lịch sử bộ kiểm thử nghiệm thu',
  'Showing {visible} of {total} cases': 'Đang hiển thị {visible}/{total} ca',
  'No cases match these filters.': 'Không có ca phù hợp với bộ lọc.',
  'No saved acceptance cases': 'Chưa có ca nghiệm thu đã lưu',
  'Case {id} · {name} · {profile} · {state} · Origin run {run}': 'Ca {id} · {name} · {profile} · {state} · Lần chạy gốc {run}',
  'Input and expectations': 'Đầu vào và kỳ vọng',
  'Archive case {id}': 'Lưu trữ ca {id}',
  'Restore case {id}': 'Khôi phục ca {id}',
  'Revise expectations for case {id}': 'Sửa kỳ vọng của ca {id}',
  'Revise expectations for case {id} · {name}': 'Sửa kỳ vọng của ca {id} · {name}',
  'Latest suite result · {status} · Suite {suite} · Run {run}': 'Kết quả bộ kiểm thử gần nhất · {status} · Bộ {suite} · Lần chạy {run}',
  'No suite result recorded': 'Chưa ghi nhận kết quả bộ kiểm thử',
  ' · Preview {id}': ' · Chạy thử {id}',
  'Revised from case {id}': 'Được sửa từ ca {id}',
  ' · Manual revision': ' · Sửa thủ công',
  ' · Release operation {id} · {comparison}': ' · Thao tác phát hành {id} · {comparison}',
  'Recorded results incomplete': 'Kết quả ghi nhận chưa đầy đủ',
  'Matches recorded results': 'Khớp kết quả đã ghi nhận',
  'Differs from recorded results': 'Khác kết quả đã ghi nhận',
  'Case results': 'Kết quả các ca',
  'No acceptance suite runs': 'Chưa có lần chạy bộ kiểm thử nghiệm thu',
  'Suite {suite} · Run {run} · {status}': 'Bộ {suite} · Lần chạy {run} · {status}',
  'Suite {suite} · Run {run} · Case {id} · {status}': 'Bộ {suite} · Lần chạy {run} · Ca {id} · {status}',
  'View suite {suite} result for case {id}': 'Xem kết quả bộ {suite} của ca {id}',
  'Hide suite {suite} result for case {id}': 'Ẩn kết quả bộ {suite} của ca {id}',
  'Browse suite history': 'Duyệt lịch sử bộ kiểm thử',
  'Refresh suite history': 'Làm mới lịch sử bộ kiểm thử',
  'Recorded suites for case {id}': 'Các bộ kiểm thử đã ghi nhận của ca {id}',
  'Select recorded suite': 'Chọn bộ kiểm thử đã ghi nhận',
  '{count} recorded suite result · newest first': '{count} kết quả bộ kiểm thử · mới nhất trước',
  '{count} recorded suite results · newest first': '{count} kết quả bộ kiểm thử · mới nhất trước',
  'Earlier · Suite {id}': 'Trước đó · Bộ {id}',
  'Later · Suite {id}': 'Sau đó · Bộ {id}',
  'Loading suite result…': 'Đang tải kết quả bộ kiểm thử…',
  'Loading suite {id}…': 'Đang tải bộ {id}…',
  'Loading suite history…': 'Đang tải lịch sử bộ kiểm thử…',
  'Suite result identity changed. Refresh acceptance history.': 'Định danh kết quả bộ kiểm thử đã thay đổi. Hãy làm mới lịch sử nghiệm thu.',
  'Suite history identity changed. Refresh acceptance history.': 'Định danh lịch sử bộ kiểm thử đã thay đổi. Hãy làm mới lịch sử nghiệm thu.',
  'Exit code mismatch · Expected {expected} · Actual {actual}': 'Mã thoát không khớp · Kỳ vọng {expected} · Thực tế {actual}',
  'Expected': 'Kỳ vọng',
  'Actual': 'Thực tế',
  'Exit code {value}': 'Mã thoát {value}',
  'not recorded': 'chưa ghi nhận',
  'Standard output': 'Đầu ra chuẩn',
  'Error output': 'Đầu ra lỗi',
  '{stream} first difference': 'Khác biệt đầu tiên của {stream}',
  '{stream} · Line {line}, column {column} · Expected {expected} · Actual {actual}': '{stream} · Dòng {line}, cột {column} · Kỳ vọng {expected} · Thực tế {actual}',
  'Actual standard output': 'Đầu ra chuẩn thực tế',
  'Actual error output': 'Đầu ra lỗi thực tế',
  'Not recorded': 'Chưa ghi nhận',
  '(empty)': '(rỗng)',
  'end of output': 'cuối đầu ra',
  'space': 'dấu cách',
  'Compare expectations for case {id}': 'So sánh kỳ vọng của ca {id}',
  'Hide expectations for case {id}': 'Ẩn kỳ vọng của ca {id}',
  'Previous case {before} · Revised case {after}': 'Ca trước {before} · Ca đã sửa {after}',
  'Compare case {id} with ': 'So sánh ca {id} với ',
  'Case {id}': 'Ca {id}',
  'Earlier · Case {id}': 'Trước đó · Ca {id}',
  'Later · Case {id}': 'Sau đó · Ca {id}',
  'Loading comparison…': 'Đang tải đối chiếu…',
  'Both cases have the same expectations.': 'Hai ca có cùng kỳ vọng.',
  'Show full output': 'Hiện toàn bộ đầu ra',
  'Show changed range': 'Hiện vùng thay đổi',
  'Show surrounding context': 'Hiện ngữ cảnh xung quanh',
  'One range from the first to the last difference.': 'Vùng từ khác biệt đầu tiên đến khác biệt cuối cùng.',
  'Up to 80 characters of unchanged context on each side.': 'Tối đa 80 ký tự ngữ cảnh giữ nguyên ở mỗi bên.',
  'Quoted text · Spaces appear as \\u0020.': 'Văn bản trong ngoặc kép · Dấu cách hiển thị dưới dạng \\u0020.',
  'Before': 'Trước',
  'After': 'Sau',
  'No previews yet': 'Chưa có lần chạy thử',
  'No published versions': 'Chưa có phiên bản phát hành',
  'View preview {id}': 'Xem lần chạy thử {id}',
  'Preview run {id}': 'Chạy thử lần {id}',
  'Export run {id}': 'Xuất lần chạy {id}',
  'Run acceptance suite for run {id}': 'Chạy bộ nghiệm thu cho lần chạy {id}',
  'Add acceptance case for run {id}': 'Thêm ca nghiệm thu cho lần chạy {id}',
  'Approve and build plan {id}': 'Phê duyệt và xây dựng kế hoạch {id}',
  'Build {profile}': 'Xây dựng {profile}',
  'First number': 'Số thứ nhất',
  'Second number': 'Số thứ hai',
  'Operator': 'Phép tính',
  'Value': 'Giá trị',
  'Unit': 'Đơn vị',
  'Text': 'Văn bản',
  'Mode': 'Chế độ',
  'CSV content': 'Nội dung CSV',
  'View results for case {id}': 'Xem kết quả của ca {id}',
  'Hide results for case {id}': 'Ẩn kết quả của ca {id}',
  'View source results for case {id}': 'Xem kết quả nguồn của ca {id}',
  'Hide source results for case {id}': 'Ẩn kết quả nguồn của ca {id}',
  'Loading case results…': 'Đang tải kết quả ca…',
  'Archived case · Historical results only.': 'Ca đã lưu trữ · Kết quả lịch sử.',
  'Saved expectations unavailable or changed · Historical results only.': 'Kỳ vọng đã lưu không có hoặc đã thay đổi · Kết quả lịch sử.',
  'Original case {id} · Release operation {operation} · Historical results only.': 'Ca gốc {id} · Thao tác phát hành {operation} · Kết quả lịch sử.',
  'Revise expectations for case {id} from this result': 'Sửa kỳ vọng của ca {id} từ kết quả này',
  'Expected exit: {value}': 'Mã thoát kỳ vọng: {value}',
  'Expected stdout:': 'Đầu ra chuẩn kỳ vọng:',
  'Expected stderr:': 'Đầu ra lỗi kỳ vọng:',
  'Suite {id} · run {run} · {status} · {passed}/{total} passed': 'Bộ {id} · lần chạy {run} · {status} · {passed}/{total} đạt',
  'Case {id} · {name} · {status}': 'Ca {id} · {name} · {status}',
  ' · exit {value}': ' · mã thoát {value}',
  'passed': 'đạt',
  'failed': 'thất bại',
  'error': 'lỗi',
  'interrupted': 'bị gián đoạn',
  'skipped': 'bỏ qua',
  'pending': 'đang chờ',
  'running': 'đang chạy',
  '{side} · Case {id} · {count} character in range': '{side} · Ca {id} · {count} ký tự trong vùng',
  '{side} · Case {id} · {count} characters in range': '{side} · Ca {id} · {count} ký tự trong vùng',
  'Before standard output': 'Đầu ra chuẩn trước sửa',
  'Before error output': 'Đầu ra lỗi trước sửa',
  'After standard output': 'Đầu ra chuẩn sau sửa',
  'After error output': 'Đầu ra lỗi sau sửa',
  'Start {start} · End (exclusive) {end}': 'Bắt đầu {start} · Kết thúc (không bao gồm) {end}',
  'Unchanged text omitted': 'Văn bản giữ nguyên đã lược bỏ',
  '{action} for {stream} in case {id}': '{action} của {stream} trong ca {id}',
  'standard output': 'đầu ra chuẩn',
  'error output': 'đầu ra lỗi',
  '(no text in range)': '(không có ký tự trong vùng)',
  'Expected exit code change': 'Thay đổi mã thoát kỳ vọng',
  'Exit code · Before {before} · After {after}': 'Mã thoát · Trước {before} · Sau {after}',
  '{stream} expectation change': 'Thay đổi kỳ vọng của {stream}',
  '{stream} · Line {line}, column {column} · Before {before} · After {after}': '{stream} · Dòng {line}, cột {column} · Trước {before} · Sau {after}',
  'Exit: {value}': 'Mã thoát: {value}',
  'Stdout:': 'Đầu ra chuẩn:',
  'Stderr:': 'Đầu ra lỗi:',
  'Source self-test requires the development workspace and local Cargo toolchain.': 'Tự kiểm thử từ mã nguồn cần workspace phát triển và bộ công cụ Cargo cục bộ.',
  'Approval required': 'Cần phê duyệt',
  'Running ASF tests...': 'Đang chạy kiểm thử ASF…',
  'Enter valid input, a case name and an expected exit code from 0 to 255.': 'Nhập đầu vào hợp lệ, tên ca và mã thoát kỳ vọng từ 0 đến 255.',
  'Enter an expected exit code from 0 to 255.': 'Nhập mã thoát kỳ vọng từ 0 đến 255.',
  'Saved case {id} · {name}': 'Đã lưu ca {id} · {name}',
  'Revised case {id} · New case {newId}': 'Đã sửa ca {id} · Ca mới {newId}',
  'Case {id} · {state}': 'Ca {id} · {state}',
  'Running acceptance suite for run {id}…': 'Đang chạy bộ nghiệm thu cho lần chạy {id}…',
  'Saved budget policy {id}': 'Đã lưu chính sách ngân sách {id}',
  'Configure a workspace budget before creating a quote': 'Cấu hình ngân sách workspace trước khi tạo báo giá',
  'Cancelling local model...': 'Đang hủy mô hình cục bộ…',
  'Routing task...': 'Đang định tuyến tác vụ…',
  'Create an offline quote to inspect the workspace budget.': 'Tạo báo giá ngoại tuyến để kiểm tra ngân sách workspace.',
  'Sending approved request...': 'Đang gửi yêu cầu đã phê duyệt…',
  'Running local model...': 'Đang chạy mô hình cục bộ…',
  '{stage} - approval and evidence required': '{stage} - cần phê duyệt và bằng chứng',
  'Token cap must be 512–100000': 'Giới hạn token phải từ 512 đến 100000',
  'Local engine unavailable': 'Bộ xử lý cục bộ chưa sẵn sàng',
  'Workflow changed; reload task': 'Quy trình đã thay đổi. Hãy tải lại tác vụ',
  'Workflow skill unavailable': 'Kỹ năng của quy trình chưa sẵn sàng',
  'Invalid project': 'Dự án không hợp lệ',
  'Invalid project name': 'Tên dự án không hợp lệ',
  'Invalid workspace': 'Workspace không hợp lệ',
  'Project not found': 'Không tìm thấy dự án',
  'Project goal is required': 'Cần nhập mục tiêu dự án',
  'Test approval required': 'Cần phê duyệt kiểm thử',
  'Approval and bounded evidence required': 'Cần phê duyệt và cung cấp bằng chứng trong giới hạn cho phép',
  'Invalid AI draft': 'Bản nháp AI không hợp lệ',
  'Local model unavailable': 'Mô hình cục bộ chưa sẵn sàng',
  'Inference cancelled or timed out': 'Đã hủy suy luận hoặc hết thời gian chờ',
  'Invalid prompt length': 'Độ dài câu lệnh không hợp lệ',
  'Invalid model identifier': 'Mã mô hình không hợp lệ',
  'Empty model response': 'Mô hình trả về kết quả trống',
  'Cloud quote expired': 'Báo giá đám mây đã hết hạn',
  'Cloud quote already used': 'Báo giá đám mây đã được sử dụng',
  'Cloud quote changed; create a new quote': 'Báo giá đã thay đổi. Hãy tạo báo giá mới',
  'Explicit cloud approval required': 'Cần phê duyệt trước khi gửi lên đám mây',
  'Explicit plan approval required': 'Cần phê duyệt kế hoạch trước khi chạy',
  'Explicit budget approval required': 'Cần phê duyệt ngân sách',
  'Save a budget policy for this exact provider/model': 'Hãy lưu chính sách ngân sách cho đúng nhà cung cấp và mô hình này',
  'Enter a positive USD amount with at most six decimal places': 'Nhập số tiền USD dương với tối đa sáu chữ số thập phân',
  'Error: {message}': 'Lỗi: {message}',
  '{error}; reload workflow': '{error}. Hãy tải lại quy trình',
  'Select a workflow first': 'Hãy chọn quy trình trước',
  'Policy {id} · {model} · Accounted USD {used} / {cap} · Tokens {tokens} / {limit}': 'Chính sách {id} · {model} · Đã hạch toán {used} / {cap} USD · Token {tokens} / {limit}',
  'Quote {id} · {model} · {status} · USD {amount} · {tokens} tokens': 'Báo giá {id} · {model} · {status} · {amount} USD · {tokens} token',
  'Recommended: {target} - {reason}': 'Đề xuất: {target} - {reason}',
  'Requires stronger reasoning or larger context': 'Cần khả năng suy luận cao hơn hoặc ngữ cảnh lớn hơn',
  'Bounded task suitable for local model': 'Tác vụ có phạm vi phù hợp với mô hình cục bộ',
  'local': 'cục bộ',
  'cloud': 'đám mây',
  'Offline quote; no data sent.': 'Báo giá ngoại tuyến. Chưa gửi dữ liệu.',
  'Cloud disabled or key missing; no data sent.': 'Đám mây đang tắt hoặc thiếu khóa. Chưa gửi dữ liệu.',
  'Send this exact prompt to {provider}, model {model}? Local reservation USD {amount}. Provider charges may differ.': 'Gửi nguyên văn câu lệnh này đến {provider}, mô hình {model}? Số tiền tạm giữ cục bộ là {amount} USD. Phí thực tế của nhà cung cấp có thể khác.',
  'Prepared {phase}; recommended {target}. Review task before running.': 'Đã chuẩn bị bước {phase}. Đề xuất dùng {target}. Hãy xem lại tác vụ trước khi chạy.',
  'Save or cancel the open revision before starting another.': 'Hãy lưu hoặc hủy bản chỉnh sửa đang mở trước khi sửa ca khác.',
  'Draft updated. Review the values before saving.': 'Đã cập nhật bản nháp. Hãy kiểm tra các giá trị trước khi lưu.',
  'Recorded output is incomplete or outside case limits. Edit expectations manually.': 'Đầu ra đã ghi thiếu dữ liệu hoặc vượt giới hạn của ca. Hãy sửa thủ công kết quả kỳ vọng.',
  'Recorded results · Release operation {operation} · Case {id}': 'Kết quả đã ghi · Thao tác phát hành {operation} · Ca {id}',
  'Exit code {code}': 'Mã thoát {code}',
  'Running published version {id} in AppContainer…': 'Đang chạy phiên bản đã phát hành {id} trong AppContainer…',
  'Analyzing project requirements with local AI…': 'Đang phân tích yêu cầu dự án bằng AI cục bộ…',
  'Plan {id} · {status}': 'Kế hoạch {id} · {status}',
  'Starting {label}…': 'Đang bắt đầu {label}…',
  'approved plan {id}': 'kế hoạch đã duyệt {id}',
  'Enter a CSV column starting with a letter and 0–4 decimal places.': 'Nhập tên cột CSV bắt đầu bằng chữ cái và chọn từ 0 đến 4 chữ số thập phân.',
  'Exporting comparison report…': 'Đang xuất báo cáo so sánh…',
  'Comparison report verified and reused': 'Đã xác minh và dùng lại báo cáo so sánh',
  'Comparison report exported': 'Đã xuất báo cáo so sánh',
  'Verifying both handoffs…': 'Đang xác minh hai gói bàn giao…',
  'Comparison complete': 'Đã so sánh xong',
  'Archiving handoff…': 'Đang lưu trữ gói bàn giao…',
  'Restoring handoff…': 'Đang khôi phục gói bàn giao…',
  'Handoff archived': 'Đã lưu trữ gói bàn giao',
  'Handoff restored': 'Đã khôi phục gói bàn giao',
  'Checking saved handoffs…': 'Đang kiểm tra các gói bàn giao đã lưu…',
  'Stored SHA-256 loaded. Confirm it with the sender.': 'Đã tải SHA-256 đã lưu. Hãy đối chiếu với bên gửi.',
  'Verifying comparison report…': 'Đang xác minh báo cáo so sánh…',
  'Viewing verified report': 'Đang xem báo cáo đã xác minh',
  'Checking saved comparison reports…': 'Đang kiểm tra các báo cáo so sánh đã lưu…',
  'Verifying and saving handoff…': 'Đang xác minh và lưu gói bàn giao…',
  'Verifying handoff…': 'Đang xác minh gói bàn giao…',
  'Compare run {id} with baseline': 'So sánh lần chạy {id} với mốc đối chiếu',
  'Use stored details for run {id}': 'Dùng thông tin đã lưu của lần chạy {id}',
  'Set baseline for run {id}': 'Chọn lần chạy {id} làm mốc đối chiếu',
  'View report for run {baseline} vs run {candidate}': 'Xem báo cáo so sánh lần chạy {baseline} với lần chạy {candidate}',
  'Baseline · {label} · {hash}': 'Mốc đối chiếu · {label} · {hash}',
  'Identical': 'Giống nhau',
  'Different': 'Khác nhau',
  'Intact': 'Toàn vẹn',
  'Invalid': 'Không hợp lệ',
  'Integrity check failed': 'Kiểm tra tính toàn vẹn thất bại',
  'Verified existing export for run {id}': 'Đã xác minh bản xuất hiện có của lần chạy {id}',
  'Exported run {id}': 'Đã xuất lần chạy {id}',
  'Qualifying run {id} and executing enabled acceptance cases in AppContainer…': 'Đang đánh giá lần chạy {id} và thực thi các ca nghiệm thu đã bật trong AppContainer…',
  'Handoff already saved': 'Đã lưu gói bàn giao từ trước',
  'Handoff saved': 'Đã lưu gói bàn giao',
  'Handoff verified': 'Đã xác minh gói bàn giao',
  '{title} · {total} total · {intact} intact · {invalid} invalid': '{title} · Tổng cộng {total} · {intact} toàn vẹn · {invalid} không hợp lệ',
  'run {id}': 'lần chạy {id}',
  'Run {id}': 'Lần chạy {id}',
  'Preview {id}': 'Chạy thử {id}',
  'exit {code}': 'mã thoát {code}',
  'Analyzing requirements…': 'Đang phân tích yêu cầu…',
  'Linked run {id}': 'Lần chạy liên kết {id}',
  'Active': 'Đang dùng',
  'Published': 'Đã phát hành',
  'SHA-256 verified': 'Đã xác minh SHA-256',
  'attempt {count}': 'lần thử {count}',
  'Active run {id}': 'Lần chạy đang dùng {id}',
  'none': 'không có',
  'completed': 'đã hoàn thành',
  'cancelled': 'đã hủy',
  'approved': 'đã duyệt',
  'proposed': 'đã đề xuất',
  'rejected': 'đã từ chối',
  'queued': 'đang chờ',
  'publish': 'phát hành',
  'rollback': 'khôi phục',
  'published': 'đã phát hành',
  'reserved': 'đã tạm giữ',
  'settled': 'đã quyết toán',
  'Previous run {id}': 'Lần chạy trước {id}',
  '{count} tests': '{count} kiểm thử',
  'Qualification count unavailable': 'Chưa có số lượng kiểm thử đánh giá',
  'Qualification {count} tests': 'Đánh giá {count} kiểm thử',
  'Acceptance {passed}/{total} passed': 'Nghiệm thu đạt {passed}/{total}',
  'Acceptance not configured': 'Chưa cấu hình nghiệm thu',
  'Acceptance summary unavailable': 'Chưa có tóm tắt nghiệm thu',
  'Baseline': 'Mốc đối chiếu',
  'Candidate': 'Bản so sánh',
  '{count}/{total} identical': '{count}/{total} tệp giống nhau',
  'vs': 'so với',
  'Case for unpublished run {id}': 'Ca cho lần chạy chưa phát hành {id}',
  'Show received handoffs': 'Hiện gói bàn giao đã nhận',
  'Restore handoff': 'Khôi phục gói bàn giao',
  'Archive handoff': 'Lưu trữ gói bàn giao',
  'Archived handoffs': 'Gói bàn giao đã lưu trữ',
  'Unverified': 'Chưa xác minh',
  'Activate run {id}': 'Kích hoạt lần chạy {id}',
  'Publish run {id}': 'Phát hành lần chạy {id}',
  'Approved plan {id}': 'Kế hoạch đã duyệt {id}',
  'Clarify requirements and constraints. Compare approaches. Request design approval before implementation.': 'Làm rõ yêu cầu và ràng buộc. So sánh các phương án. Xin phê duyệt thiết kế trước khi triển khai.',
  'Break approved design into small tasks with files, tests and acceptance criteria.': 'Chia thiết kế đã duyệt thành các việc nhỏ. Nêu rõ tệp cần sửa, cách kiểm thử và tiêu chí nghiệm thu.',
  'Follow the approved plan in small steps. Report blockers and verify each step.': 'Thực hiện từng bước nhỏ theo kế hoạch đã duyệt. Báo cáo vướng mắc và kiểm tra kết quả sau mỗi bước.',
  'Define failing tests first, implement minimal changes, then refactor and rerun tests.': 'Viết kiểm thử để tái hiện lỗi trước, sửa ở mức tối thiểu, sau đó cải tiến mã và chạy lại kiểm thử.',
  'Reproduce the failure, gather evidence, identify root cause, test one hypothesis at a time.': 'Tái hiện lỗi, thu thập bằng chứng, xác định nguyên nhân gốc và thử từng giả thuyết một.',
  'Review correctness, security, regressions and missing tests. Prioritize findings.': 'Kiểm tra tính đúng đắn, bảo mật, lỗi hồi quy và các ca kiểm thử còn thiếu. Xếp phát hiện theo mức độ ưu tiên.',
  'Run fresh verification. Report actual evidence and unresolved failures. Do not claim unverified completion.': 'Chạy lại các bước xác minh. Báo cáo bằng chứng thực tế và lỗi còn tồn tại. Chỉ xác nhận hoàn thành khi đã kiểm chứng.',
  'Debug': 'Gỡ lỗi',
  'Preview AI task': 'Xem trước tác vụ AI',
  'Plan similar runs': 'Dự tính nhiều lượt chạy',
  'Planned runs (1–100000)': 'Số lượt dự kiến (1–100000)',
  'Enter a whole number from 1 to 100000.': 'Nhập số nguyên từ 1 đến 100000.',
  'Plan for {count} runs · {tokens} tokens · USD {amount}': 'Dự tính {count} lượt · {tokens} token · USD {amount}',
  'Within budget · Remaining tokens {tokens} · Remaining USD {amount}': 'Đủ ngân sách · Token còn lại {tokens} · USD còn lại {amount}',
  'Over budget · Short by {tokens} tokens and USD {amount}': 'Vượt ngân sách · Thiếu {tokens} token và {amount} USD',
  'Estimated runs including this one: {total} · Additional runs: {extra} · Limited by: {limit}': 'Số lượt dự kiến tính cả lượt này: {total} · Có thể chạy thêm: {extra} · Giới hạn bởi: {limit}',
  'Token budget': 'Ngân sách token',
  'USD budget': 'Ngân sách USD',
  'Both budgets': 'Cả hai ngân sách',
  'Assumes the same prompt, model, rates and output limit. Planning does not reserve funds or start tasks.': 'Giả định cùng lời nhắc, mô hình, đơn giá và giới hạn đầu ra. Dự tính chỉ để tham khảo, chưa giữ ngân sách hay chạy tác vụ.',
  'Estimate cloud cost': 'Ước tính chi phí cloud',
  'Local route. No cloud cost estimated.': 'Tuyến cục bộ. Không có chi phí cloud dự kiến.',
  'Calculating cloud estimate...': 'Đang tính chi phí cloud dự kiến…',
  'Estimate only (policy {id}, {model}). No quote or request created.': 'Chỉ ước tính (chính sách {id}, {model}). Chưa tạo báo giá hay yêu cầu.',
  'Input estimate {input} · Output limit {output} · Total {total} tokens': 'Đầu vào dự kiến {input} · Giới hạn đầu ra {output} · Tổng {total} token',
  'Estimated USD {amount} · Remaining USD {remaining} · Remaining tokens {tokens}': 'USD dự kiến {amount} · USD còn lại {remaining} · Token còn lại {tokens}',
  'Configure a USD and token budget first': 'Hãy cấu hình ngân sách USD và token trước',
  'Workspace token budget exceeded': 'Vượt ngân sách token workspace',
  'Workspace USD budget exceeded': 'Vượt ngân sách USD workspace',
  'Invalid cloud prompt size': 'Kích thước lời nhắc cloud không hợp lệ',
  'Session token budget exceeded': 'Vượt ngân sách token phiên',

  'Preview the prepared prompt, UTF-8 bytes and recommended route before running.': 'Xem lời nhắc đã tổng hợp, số byte UTF-8 và tuyến đề xuất trước khi chạy.',
  'Prepared prompt': 'Lời nhắc đã tổng hợp',
  'Task changed. Preview again.': 'Tác vụ đã thay đổi. Hãy xem trước lại.',
  'Enter a prompt to preview.': 'Nhập lời nhắc để xem trước.',
  'Preparing task preview...': 'Đang chuẩn bị bản xem trước…',
  'Task preview ready. No request sent.': 'Đã chuẩn bị bản xem trước. Chưa gửi yêu cầu.',
  '{bytes} UTF-8 bytes · {target} · {reason}': '{bytes} byte UTF-8 · {target} · {reason}',
  'Routed task snapshot.': 'Nội dung tác vụ đã phân tuyến.',
  'Routed task snapshot. Draft has changed.': 'Nội dung tác vụ đã phân tuyến. Bản nháp đã thay đổi.',
  'Reply language': 'Ngôn ngữ trả lời',
  'Follow the prompt': 'Theo lời nhắc',
  'How Studio prepares a task': 'Studio chuẩn bị tác vụ như thế nào?',
  'Choose a workflow to add its instructions. Review the prompt and selected project before running.': 'Chọn quy trình để thêm hướng dẫn. Hãy kiểm tra lời nhắc và dự án đã chọn trước khi chạy.',
  'The reply language adds a request to the prompt. The model decides how to respond.': 'Khi bạn chọn ngôn ngữ trả lời, Studio sẽ thêm yêu cầu đó vào lời nhắc. Mô hình quyết định cách trả lời.',
  'Review the full prompt in the confirmation dialog before sending it to a provider. Cancel to keep the quote offline.': 'Đọc toàn bộ lời nhắc trong hộp xác nhận trước khi gửi cho nhà cung cấp. Chọn Hủy để giữ báo giá ngoại tuyến.',
  'Workflow guidance: {guidance}': 'Hướng dẫn quy trình: {guidance}',
  'Project metadata (reference only): {context}': 'Thông tin dự án (chỉ để tham khảo): {context}',
  'Task: {task}': 'Tác vụ: {task}',
  'Workflow already complete': 'Quy trình đã hoàn tất',
  'Unknown workflow phase': 'Bước quy trình không xác định',
  'Invalid complexity': 'Độ phức tạp không hợp lệ',
  'Clear the current project to omit its metadata.': 'Bỏ chọn dự án để loại thông tin dự án khỏi lời nhắc.',
};

let locale: Locale = 'vi';
try {
  const stored = localStorage.getItem(storageKey);
  if (stored === 'en' || stored === 'vi') locale = stored;
} catch {
  // Storage may be unavailable in a restricted browser. The in-memory choice still works.
}

type Parameters = Record<string, string | number>;
// Capture one language for a request even if the UI switches during an IPC call.
export function tForCurrentLanguage() {
  const selected = locale;
  return (key: string, parameters: Parameters = {}) => translate(selected,key,parameters);
}

export function t(key: string, parameters: Parameters = {}): string {
  return translate(locale,key,parameters);
}

function translate(locale: Locale, key: string, parameters: Parameters): string {
  const template = locale === 'vi' && Object.hasOwn(vietnamese, key) ? vietnamese[key] : key;
  return template.replace(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g, (match, name: string) =>
    Object.hasOwn(parameters, name) ? String(parameters[name]) : match
  );
}

interface Binding { render: () => string; last: string }
const bindings = new WeakMap<HTMLElement, Map<string, Binding>>();

function read(element: HTMLElement, property: string): string {
  if (property === 'text') return element.textContent ?? '';
  if (property === 'value') return (element as HTMLInputElement).value;
  return element.getAttribute(property) ?? '';
}
function write(element: HTMLElement, property: string, value: string): void {
  if (property === 'text') element.textContent = value;
  else if (property === 'value') (element as HTMLInputElement).value = value;
  else element.setAttribute(property, value);
}
function bind(element: HTMLElement, property: string, render: () => string): void {
  let entries = bindings.get(element);
  if (!entries) {
    entries = new Map();
    bindings.set(element, entries);
  }
  element.dataset.i18nBound = '';
  const last = render();
  entries.set(property, {render,last});
  write(element,property,last);
}
export function bindText(element: HTMLElement, render: () => string): void {
  bind(element,'text',render);
}
export function bindValue(element: HTMLInputElement | HTMLTextAreaElement, render: () => string): void {
  bind(element,'value',render);
}
export function bindAriaLabel(element: HTMLElement, render: () => string): void {
  bind(element,'aria-label',render);
}
function unbind(element: HTMLElement, property: string): void {
  const entries = bindings.get(element);
  entries?.delete(property);
  if (!entries?.size) delete element.dataset.i18nBound;
}
export function rawText(element: HTMLElement, value: string): void {
  unbind(element,'text');element.textContent=value;
}
export function unbindValue(element: HTMLInputElement | HTMLTextAreaElement): void {
  unbind(element,'value');
}
export function rawValue(element: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  unbind(element,'value');element.value=value;
}


export function applyTranslations(): void {
  document.documentElement.lang = locale;
  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n!);
  }
  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n-aria-label],[data-i18n-placeholder]')) {
    if (element.dataset.i18nAriaLabel) element.setAttribute('aria-label',t(element.dataset.i18nAriaLabel));
    if (element.dataset.i18nPlaceholder) element.setAttribute('placeholder',t(element.dataset.i18nPlaceholder));
  }
  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n-bound]')) {
    const entries = bindings.get(element);
    if (!entries) continue;
    for (const [property,binding] of entries) {
      // A caller may replace a status with raw worker evidence or an error.
      // In that case retire the old UI binding and preserve the replacement.
      if (read(element,property) !== binding.last) {
        entries.delete(property);
        continue;
      }
      binding.last = binding.render();
      write(element,property,binding.last);
    }
    if (!entries.size) delete element.dataset.i18nBound;
  }
}

export function initializeLanguage(): void {
  const selector = document.getElementById('app-language') as HTMLSelectElement | null;
  if (!selector) return;
  selector.value = locale;
  document.getElementById('app-language-control')!.hidden = false;
  selector.addEventListener('change', () => {
    if (selector.value !== 'vi' && selector.value !== 'en') return;
    locale = selector.value;
    try { localStorage.setItem(storageKey,locale); } catch { /* current session remains usable */ }
    applyTranslations();
  });
  applyTranslations();
}

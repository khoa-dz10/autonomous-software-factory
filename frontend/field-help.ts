import {bindText,bindAriaLabel} from './i18n.js';
type Help=[string,string];
const help:Record<string,Help>={
 'brief-idea':['Mô tả mục tiêu, kết quả mong muốn và dữ kiện đã biết. Ví dụ: tạo lịch học tiếng Trung 7 ngày, 30 phút mỗi ngày. Cần nhập.','Describe your goal, expected result and known facts. Example: seven-day Chinese study schedule, 30 minutes per day. Required.'],
 'brief-answer':['Trả lời câu hỏi đang hiển thị. Ví dụ: đối tượng là sinh viên, hạn chót thứ Sáu. Chỉ nhập khi có câu hỏi.','Answer the displayed questions. Example: college students, deadline Friday. Only when questions are shown.'],
 'brief-audience':['Ai sẽ dùng sản phẩm hoặc đọc nội dung? Ví dụ: người mới học, khách hàng doanh nghiệp. Cần nhập.','Who will use or read the outcome? Example: beginners, business customers. Required.'],
 'brief-scope':['Liệt kê nội dung cần thực hiện và phần ngoài phạm vi. Ví dụ: 3 bài đăng, không thiết kế ảnh. Cần nhập.','List the included work and exclusions. Example: three posts, no image design. Required.'],
 'brief-constraints':['Ghi giới hạn, quyền, chi phí, thời hạn, định dạng. Ví dụ: chỉ dùng dữ kiện đã cho, không gọi API trả phí. Cần nhập; ghi rõ nếu không có thêm giới hạn.','State limits, permissions, cost, deadline and format. Example: use supplied facts only, no paid API. Required; state if none.'],
 'brief-acceptance':['Mỗi dòng một tiêu chí kiểm chứng được. Ví dụ: đúng 7 ngày; mỗi ngày 30 phút. Cần nhập.','One verifiable criterion per line. Example: exactly seven days; 30 minutes per day. Required.'],
 'brief-target':['Tên AI sẽ nhận prompt, ví dụ ChatGPT hoặc Claude. Có thể để trống; tên không tự cấp quyền.','Name of receiving AI, e.g. ChatGPT or Claude. Optional; name grants no access.'],
 'brief-task':['Nhiệm vụ cụ thể muốn AI làm ngay. Ví dụ: lập bảng lịch học chi tiết. Cần nhập.','The specific task to perform now. Example: create the detailed study schedule. Required.'],
 'brief-kind':['Chọn mục đích của prompt: thực hiện, lập kế hoạch, nghiên cứu, rà soát hoặc bàn giao. Mặc định thực hiện nhiệm vụ.','Choose purpose: task, plan, research, review or handoff. Default: task.'],
 'brief-language':['Chọn ngôn ngữ nội dung prompt gửi AI. Độc lập với ngôn ngữ giao diện.','Choose the language of the prompt, independent of interface language.'],
 'brief-access':['Chọn quyền đã xác nhận của AI đích. Nếu chưa biết, dùng chỉ văn bản.','Choose confirmed capabilities of the receiving AI. If unknown, select text-only.'],
 'brief-result':['Dán nguyên văn kết quả từ AI để kiểm tra. Không chỉnh sửa trước khi đối chiếu. Nếu AI báo đã kiểm thử, đối chiếu với quyết định hoặc bằng chứng của bước đã đạt. Dán kết quả gốc để kiểm tra.','Paste the AI result verbatim for evaluation. Compare test claims with project decisions or completed step evidence. Paste the original response for review.'],
 'brief-verdict':['Chọn chưa đánh giá, cần sửa hoặc đạt. Chỉ chọn đạt khi mọi tiêu chí có bằng chứng.','Choose pending, needs revision, or accepted. Acceptance requires evidence for each criterion.'],
 'brief-evidence':['Ghi bằng chứng và phần cần sửa. Ví dụ: thiếu ngày thứ 7, cần bổ sung. Cần nhập để tạo prompt tiếp tục.','Record evidence and remaining gaps. Example: day seven is missing. Required for continuation.'],
 'brief-transfer':['Dán JSON hồ sơ đã xuất để nhập lại, hoặc sao chép JSON khi xuất. Không sửa cấu trúc tùy ý.','Paste exported record JSON to import, or copy the exported JSON. Keep its structure.'],
 'project-session-select':['Chọn dự án đã lưu để khôi phục nội dung, kế hoạch và màn hình gần nhất. Chọn chưa chọn để làm độc lập.','Choose a saved project to restore its draft, plan and last view. Select none for independent work.'],
 'project-session-name':['Tên dễ nhận ra, tối đa 120 ký tự. Ví dụ: Báo cáo thị trường tháng 1. Sau đó bấm tạo dự án.','Recognizable name, up to 120 characters. Example: January market report. Then create project.'],
 'project-summary':['Tóm tắt mục tiêu và tình trạng chung. Ví dụ: đã hoàn thành khảo sát, đang phân tích. Có thể để trống.','Summarize goal and current state. Example: survey complete, analysis in progress. Optional.'],
 'project-decisions':['Ghi dữ kiện, quyết định và giới hạn đã xác nhận; ghi nguồn nếu có. Ví dụ: thống nhất chỉ dùng dữ liệu tháng 1. Có thể để trống. Mỗi dòng ghi một hạng mục và trạng thái, ví dụ GUI: chưa kiểm thử. Khi có kết quả, thêm mã biên bản ở dòng kế tiếp.','Record confirmed facts, decisions and constraints, with sources if available. Optional. Example: use January data only. Use one line per item, e.g. GUI: untested. Add the report reference on the following line when available.'],
 'project-next':['Ghi việc tiếp theo, vấn đề còn thiếu và người cần xác nhận. Ví dụ: chờ số liệu từ kế toán. Có thể để trống.','Record next action, missing details and approvals. Example: waiting for accounting data. Optional.'],
 'project-checkpoint-select':['Chọn mốc đã lưu để xem lại bản nháp, kết quả và chế độ làm việc. Khôi phục sẽ lưu một mốc của phiên hiện tại trước khi chuyển.','Choose a checkpoint to restore its draft, result and work mode. Restoring saves the current session first.'],
 'project-session-transfer':['Xuất JSON dự án rồi sao chép lưu giữ; dán JSON đã xuất để nhập thành dự án riêng.','Copy exported project JSON for safekeeping; paste exported JSON to import a separate project copy.'],
 'plan-title':['Tên ngắn, bắt đầu bằng hành động. Ví dụ: tổng hợp dữ liệu tháng 1. Cần nhập khi dùng bước.','Short action title. Example: summarize January data. Required when using step.'],
 'plan-deliverable':['Mô tả thành phẩm của bước. Ví dụ: bảng 5 cột và 10 dòng. Có thể để trống nếu tên nhiệm vụ đã đủ.','Describe the step output. Example: five-column, ten-row table. Optional when task title is sufficient.'],
 'plan-criteria':['Điều kiện kiểm chứng được, mỗi dòng một tiêu chí. Cần nhập khi dùng bước.','Verifiable requirements, one per line. Required when using step.'],
 'plan-status':['Chờ, đang làm, vướng hoặc đã đạt. Trạng thái đạt cần bằng chứng.','To do, in progress, blocked or done. Done requires evidence.'],
 'project-pins-only':['Bỏ qua 5 bước đã đạt gần nhất chưa ghim để rút gọn prompt. Tóm tắt, quyết định, việc tiếp theo, bước hiện tại và vướng mắc vẫn được giữ. Nếu chưa ghim, lịch sử hoàn thành sẽ trống.','Omit the last five unpinned completed steps to shorten the prompt. Keep summary, decisions, next action, current step and blockers. Without pins, completed history will be empty.'],
 'plan-pin':['Chọn tối đa 5 bằng chứng đã đạt cần giữ trong mọi prompt. Toàn văn được gửi vào prompt; chỉ ghim dữ kiện thiết yếu và kiểm tra độ dài trước khi sao chép.','Pin up to 5 completed evidence entries to retain in every prompt. Full text is included; pin essential facts and review length before copying.'],
 'plan-evidence':['Ghi kết quả đang có, liên kết tài liệu hoặc bằng chứng đạt. Cần nhập khi đánh dấu đã đạt.','Record output, document reference or verification evidence. Required when marking done.'],
 'criterion-verdict':['Chọn đạt, một phần, không đạt hoặc chưa xét cho đúng tiêu chí đang kiểm tra.','Select pass, partial, fail or pending for this criterion.'],
 'criterion-evidence':['Ghi bằng chứng cụ thể cho tiêu chí, ví dụ số dòng hoặc trích kết quả. Cần nhập khi chọn đạt.','Record specific evidence, e.g. row count or excerpt. Required for a pass.'],
 'name':['Tên thư mục dự án, 1–64 ký tự ASCII, gồm chữ, số, gạch dưới hoặc gạch ngang. Ví dụ: Report_2027.','Project folder name, 1–64 ASCII letters, digits, underscore or hyphen. Example: Report_2027.'],
 'goal':['Mục tiêu của dự án. Ví dụ: tổng hợp báo cáo bán hàng tháng 1.','Project goal. Example: summarize January sales.'],
 'ai-prompt':['Nhập chỉ dẫn cho AI cục bộ hoặc AI được chọn. Ví dụ: tóm tắt 3 ý chính, dưới 100 từ.','Enter AI instructions. Example: summarize three key points under 100 words.'],
 'ai-phase':['Chọn giai đoạn công việc phù hợp với nhiệm vụ.','Choose the workflow phase matching the task.'],
 'ai-complexity':['Đánh dấu nếu nhiệm vụ đòi hỏi nhiều bước hoặc suy luận phức tạp.','Check for complex or multi-step tasks.'],
 'ai-reply-language':['Chọn ngôn ngữ đầu ra AI mong muốn.','Choose the desired AI response language.'],
 'ai-run-count':['Số lần chạy dự kiến để ước tính chi phí, từ 1 đến 100000.','Number of estimated runs, from 1 to 100000.'],
 'cloud-provider':['Chọn nhà cung cấp AI đã có cấu hình.','Choose the configured AI provider.'],
 'cloud-model':['Nhập mã mô hình chính xác do nhà cung cấp hỗ trợ. Ví dụ: provider/model.','Enter the exact provider model identifier, e.g. provider/model.'],
 'cloud-cap':['Giới hạn tổng token cho yêu cầu, 512–100000.','Total request token cap, 512–100000.'],
 'cloud-usd-cap':['Giới hạn ngân sách USD, ví dụ 0.10.','USD budget limit, e.g. 0.10.'],
 'cloud-input-rate':['Đơn giá token đầu vào theo nhà cung cấp. Dùng đúng đơn vị trên giao diện.','Provider input-token price, using the unit shown.'],
 'cloud-output-rate':['Đơn giá token đầu ra theo nhà cung cấp. Dùng đúng đơn vị trên giao diện.','Provider output-token price, using the unit shown.'],
 'cloud-approval':['Chỉ đánh dấu sau khi đã xem chi phí và đồng ý.','Check only after reviewing and approving the cost.'],
 'cloud-live':['Chỉ bật nếu muốn thực hiện yêu cầu thật tới AI trả phí.','Enable only if you intend to make a real paid request.'],
 'cloud-history-select':['Chọn bản ghi chi phí cần xem chi tiết.','Choose the accounting record to inspect.'],
 'wf-project':['Nhập tên dự án workspace chính xác.','Enter the exact workspace project name.'],
 'wf-evidence':['Ghi bằng chứng cho giai đoạn hiện tại.','Record evidence for the current workflow stage.'],
 'wf-approve':['Đánh dấu khi đã xem xét và đồng ý chuyển bước.','Check after reviewing and approving the next stage.'],
 'wf-draft':['Nhập bản nháp của bước làm việc.','Enter the current workflow draft.'],
 'self-test-approve':['Đồng ý chạy bộ kiểm thử cục bộ của ứng dụng.','Approve running the application local tests.'],
 'engine-project':['Nhập tên dự án workspace cần xử lý.','Enter the exact workspace project name.'],
 'engine-profile':['Chọn loại công cụ phù hợp với dữ liệu và nhiệm vụ.','Choose the tool profile matching the data and task.'],
 'report-column':['Tên cột dữ liệu cần tổng hợp, ví dụ value.','Name of the data column to summarize, e.g. value.'],
 'report-decimals':['Số chữ số thập phân, từ 0 đến 4.','Decimal precision, from 0 to 4.'],
 'handoff-directory':['Đường dẫn thư mục gói bàn giao cần xác minh.','Enter the handoff package directory.'],
 'handoff-expected':['Mã SHA-256 kỳ vọng của manifest từ nguồn tin cậy.','Expected manifest SHA-256 from a trusted source.'],
 'preview-left':['Số thứ nhất, ví dụ 12.5.','First number, e.g. 12.5.'],
 'preview-right':['Số thứ hai, ví dụ 3. Không dùng 0 khi chia.','Second number, e.g. 3. Do not use zero for division.'],
 'preview-operator':['Phép toán cộng, trừ, nhân hoặc chia.','Choose addition, subtraction, multiplication or division.'],
 'preview-value':['Nhiệt độ cần chuyển đổi, ví dụ 25.','Temperature to convert, e.g. 25.'],
 'preview-unit':['Đơn vị nhiệt độ đầu vào C hoặc F.','Input temperature unit, C or F.'],
 'preview-text':['Văn bản cần xử lý. Nhập nội dung nguyên văn.','Text to process. Enter the original content.'],
 'preview-csv':['Dữ liệu CSV gồm dòng tiêu đề và các dòng dữ liệu, ví dụ value xuống dòng 12.','CSV data including header and rows, e.g. value followed by 12 on the next line.'],
 'case-name':['Tên ngắn cho ca kiểm thử, ví dụ Dữ liệu trống.','Short test case name, e.g. Empty input.'],
 'case-exit':['Mã thoát mong đợi, 0–255; 0 thường là thành công.','Expected exit code, 0–255; 0 typically means success.'],
 'case-stdout':['Nội dung stdout mong đợi, giữ xuống dòng đúng.','Expected stdout, preserving line breaks.'],
 'case-stderr':['Nội dung stderr mong đợi, để trống nếu không có lỗi.','Expected stderr; leave empty if none.'],
 'case-search':['Nhập tên hoặc #ID của ca cần tìm.','Enter a case name or #ID.'],
 'case-state-filter':['Chọn trạng thái ca kiểm thử để lọc.','Filter test cases by state.'],
 'case-profile-filter':['Chọn loại profile cần hiển thị.','Filter cases by profile.'],
 'case-result-filter':['Chọn kết quả kiểm thử cần lọc.','Filter by test result.']
};
const lang=()=>document.documentElement.lang==='en'?1:0;
export function installFieldHelp(){
 let serial=0;
 function scan(){for(const input of document.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,textarea,select')){
   if(input.dataset.helpInstalled||("readOnly" in input&&input.readOnly)||input.type==='hidden'||input.id==='app-language'||input.classList.contains('tool-menu'))continue;
   input.dataset.helpInstalled='true';
   const key=input.id.replace(/-(\d+)$/,'').replace('case-revision-','case-');
   const label=input.labels?.[0];
   const text=help[input.id]??help[key];
   const fallback:Help=[`Nhập hoặc chọn giá trị cho ${label?.textContent?.trim()||input.getAttribute('aria-label')||'mục này'}. Dùng định dạng và giới hạn hiển thị; để trống nếu không bắt buộc.`,`Enter or select the value for ${label?.textContent?.trim()||input.getAttribute('aria-label')||'this field'}. Follow the displayed format and limits; leave blank if optional.`];
   const control=document.createElement('button');control.type='button';control.className='field-help';control.textContent='?';
   const details=document.createElement('span');details.className='field-help-detail';details.id='field-help-'+(++serial);details.hidden=true;
   bindText(details,()=> (text??fallback)[lang()]);bindAriaLabel(control,()=>lang()?'Field instructions':'Hướng dẫn nhập liệu');
   control.setAttribute('aria-controls',details.id);control.setAttribute('aria-expanded','false');
   control.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();details.hidden=!details.hidden;control.setAttribute('aria-expanded',String(!details.hidden));});
   control.addEventListener('keydown',event=>{if(event.key==='Escape'){details.hidden=true;control.setAttribute('aria-expanded','false');control.focus();}});
   if(label&&label.parentElement&&label.htmlFor===input.id){const row=document.createElement('div');row.className='field-help-row';label.before(row);row.append(label,control,details);}else{input.after(control,details);}
 }}
 scan();new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
}

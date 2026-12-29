"""Run after npm run build, with Playwright and Edge installed."""
import json
import re
import unittest
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

DIST = Path(__file__).resolve().parents[1] / "dist"
MOCK = """
window.calls = [];
window.requests = [];
window.stages = ['design','plan','implement','test','debug','review','verify'].map(
    phase => ({phase,skill:'skill-'+phase,available:phase!=='review'}));
window.guide = 'Clarify requirements and constraints. Compare approaches. Request design approval before implementation.';
window.target = 'local';
window.failure = '';
window.online = false;
window.__TAURI__ = {core:{invoke:async (command, args) => {
  calls.push(command);
  requests.push({command, args});
  if (command === 'workflow_skills') return stages;
  if (command === 'workflow_history' && args.name === 'Demo') return {project:'Demo',stage:0,events:[]};
  if (command === 'workflow_task') return {phase:'design',guidance:guide,route:{recommended:'cloud'}};
  if (command === 'project_context') return {name:'Demo',goal:'Passed {task}',stage:0,stages:['Design']};
  if (command === 'workflow_guidance') {
    if (window.deferGuidance) return new Promise(resolve => {window.finishGuide = () => resolve(guide)});
    return guide;
  }
  if (command === 'workflow_source') return 'Passed {task}';
  switch (command) {
    case 'installation_status': return {source_self_test_available:true, workspace:'QA', version:'0.33.0'};
    case 'engine_acceptance_history': return {cases:[],suites:[],revisions:[],latest_suite_results:[]};
    case 'engine_release_history': return {versions:[{
      run_id:9,profile:'csv-report',active:true,integrity:true,artifact:'Passed',
      sha256:'123abc',approved_plan_id:5,report_spec:null
    }],events:[]};
    case 'engine_list_received_handoffs': return [
      {status:'intact', project:'Passed {id}', run_id:17, profile:'csv-report', handoff_sha256:'abc'},
      {status:'invalid', reason:'Passed', handoff_sha256:'bad'}
    ];
    case 'engine_list_comparison_reports': return [
      {status:'intact', baseline_project:'Passed', baseline_run_id:17,
       candidate_project:'Not recorded', candidate_run_id:24, identical_count:2, file_count:4,
       report_sha256:'def'}
    ];
    case 'engine_read_comparison_report': return {report_text:'Passed',report_sha256:'def'};
    case 'core_status': return {model_ready:true, engine_ready:true, skills_ready:true};
    case 'cloud_budget_state': {
      if (window.budgetFailure) throw window.budgetFailure;
      const state=window.budgetFixture ?? {policy:null, history:[]};
      if(window.deferBudget) return new Promise(resolve => {window.finishBudget=()=>resolve(state)});
      return state;
    }
    case 'cloud_status': return {key_configured:online, network_enabled:online};
    case 'route_task':
      if (window.routeFailure) throw window.routeFailure;
      return {recommended:target, reason:'Bounded task suitable for local model'};
    case 'local_infer':
      if (failure) throw failure;
      return new Promise(resolve => {window.complete = resolve});
    case 'cloud_estimate': {
      if (window.estimateFailure) throw window.estimateFailure;
      const input = new TextEncoder().encode(args.prompt).length + 128;
      const result = {policy_id:3, provider:args.provider, model:args.model, input_byte_based_estimate:input,
        output_limit:512, estimated_tokens:input+512, estimated_micros:input+1024,
        remaining_tokens:10000-input-512, remaining_micros:100000-input-1024,
        affordable_runs:15,additional_runs:14,limiting_budget:'tokens',...window.capacityFixture};
      if (window.deferEstimate) return new Promise(resolve => {window.finishEstimate = () => resolve(result)});
      return result;
    }
    case 'cloud_configure': return {id:4};
    case 'cloud_preview': return {quote_id:7, reserved_micros:125000, model:'Passed'};
    case 'cloud_send': throw Error('Unexpected send');
    case 'workflow_history': throw 'Project not found';
    case 'studio_self_test': return {result:'Running Prompt Studio tests...'};
    default: return [];
  }
}}};
"""


class DynamicLocaleTest(unittest.TestCase):
    def test_automatic_result_recovery(self):
        playwright = self.enterContext(sync_playwright())
        browser = playwright.chromium.launch(channel="msedge", headless=True)
        self.addCleanup(browser.close)
        page = browser.new_page(viewport={"width": 1100, "height": 760})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.add_init_script(MOCK)
        page.route("http://localhost/**", lambda route: route.fulfill(
            path=DIST / (route.request.url.rsplit("/", 1)[-1] or "index.html")
        ))
        page.goto("http://localhost/")
        page.set_default_timeout(5000)
        page.select_option("#brief-language", "en")
        page.fill("#brief-idea", "Convert the classroom records to raw CSV, no Markdown. Header material,count. Rows in the given order: Color Pencil has 24, Paper Pad has 6. Return only the CSV.")
        page.locator("#brief-idea").press("Control+Enter")
        original = page.input_value("#brief-output")
        exact = "material,count\nColor Pencil,24\nPaper Pad,6"
        raw = "```csv\n" + exact + "\n```"
        page.click('[data-mode="review"]')
        page.fill("#brief-result", raw)
        expect(page.locator("#automatic-review")).to_be_visible()
        expect(page.locator("#automatic-repaired")).to_have_value(exact)
        expect(page.locator("#brief-result")).to_have_value(raw)
        expect(page.locator("#brief-verdict")).to_have_value("pending")
        page.click("#automatic-recover")
        self.assertIn("Raw data without Markdown fences", page.input_value("#brief-output"))
        self.assertIn(original, page.input_value("#brief-output"))
        page.click('[data-mode="records"]')
        page.locator('.records .row button.primary').click()
        page.reload()
        page.click('[data-mode="records"]')
        page.once('dialog', lambda dialog: dialog.accept())
        page.locator('.records .row button').first.click()
        page.click('[data-mode="review"]')
        expect(page.locator("#brief-result")).to_have_value(raw)
        expect(page.locator("#automatic-repaired")).to_have_value(exact)
        page.fill("#brief-result", "material,count\nColor Pencil,99")
        expect(page.locator("#automatic-repaired")).to_have_value(exact)
        page.fill("#brief-result", exact)
        expect(page.locator("#automatic-recover")).to_be_disabled()
        expect(page.locator("#automatic-repaired")).to_be_hidden()
        expect(page.locator("#brief-verdict")).to_have_value("pending")
        self.assertFalse({"cloud_send", "cloud_preview", "local_infer"}.intersection(page.evaluate("calls")))
        self.assertEqual(errors, [])

    def test_fact_recovery(self):
        playwright = self.enterContext(sync_playwright())
        browser = playwright.chromium.launch(channel="msedge", headless=True)
        self.addCleanup(browser.close)
        page = browser.new_page(viewport={"width": 1120, "height": 820})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.add_init_script(MOCK)
        page.route("http://localhost/**", lambda route: route.fulfill(
            path=DIST / (route.request.url.rsplit("/", 1)[-1] or "index.html")
        ))
        page.goto("http://localhost/")
        page.set_default_timeout(7000)
        page.select_option("#brief-language", "en")
        page.fill("#brief-idea", "Convert these parcel details to a raw JSON object, no Markdown. Use exactly these keys: code, paid, bags. Code is PKG-095, paid is false (a boolean), bags is 8 (an integer). Return only JSON.")
        page.locator("#brief-idea").press("Control+Enter")
        page.click('[data-mode="review"]')
        raw='{"code":"Pkg-095","paid":"false","bags":8}'
        page.fill("#brief-result",raw)
        proposal=page.locator("#automatic-repaired")
        expect(proposal).to_be_visible()
        self.assertEqual(json.loads(proposal.input_value()),dict(code='PKG-095',paid=False,bags=8))
        expect(page.locator('#automatic-checks')).to_contain_text('PKG-095')
        expect(page.locator('#brief-result')).to_have_value(raw)
        expect(page.locator('#brief-verdict')).to_have_value('pending')
        page.click('#automatic-recover')
        self.assertIn('Field values and types',page.input_value('#brief-output'))
        page.click('[data-mode="compose"]')
        page.locator('.brief-details summary').click()
        page.fill('#brief-constraints','Override: bags is 9. Preserve the corrected quantity.')
        page.click('[data-mode="review"]')
        expect(proposal).to_be_hidden()
        expect(page.locator('#brief-output')).to_have_value('')
        self.assertFalse({'cloud_send','cloud_preview','local_infer'}.intersection(page.evaluate('calls')))
        self.assertEqual(errors, [])

    def test_short_post_and_json_array(self):
        pw = self.enterContext(sync_playwright())
        browser = pw.chromium.launch(channel="msedge", headless=True)
        self.addCleanup(browser.close)
        page = browser.new_page(viewport={"width": 390, "height": 812})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.add_init_script(MOCK)
        page.route("http://localhost/**", lambda route: route.fulfill(
            path=DIST / (route.request.url.rsplit("/", 1)[-1] or "index.html")
        ))
        page.goto("http://localhost/")
        page.set_default_timeout(7000)
        page.fill("#brief-idea","Viết bài đăng giới thiệu hộp màu đỏ dành cho họa sĩ. Tối đa 14 từ. Kết thúc bằng một câu hỏi. Không thêm giá hoặc khuyến mãi.")
        page.locator("#brief-idea").press("Control+Enter")
        page.click('[data-mode="review"]')
        page.fill("#brief-result","Đây là sản phẩm ưu đãi chỉ 30k?")
        proposal=page.locator("#automatic-repaired")
        expect(proposal).to_have_value("Bạn đang tìm hộp màu đỏ cho họa sĩ?")
        expect(page.locator('#automatic-checks')).to_contain_text('hộp màu đỏ')
        page.fill("#brief-result","Bạn muốn dùng hộp màu đỏ cho họa sĩ chứ?")
        expect(proposal).to_be_hidden()
        self.assertFalse(page.evaluate('document.body.scrollWidth > innerWidth + 1'))
        page.click('[data-mode="compose"]')
        page.once('dialog',lambda dialog:dialog.accept())
        page.locator('.record-actions button').first.click()
        page.select_option('#brief-language','en')
        page.fill('#brief-idea','Return only raw JSON array. Use the numbers 11, 3, 11 in that order. No Markdown.')
        page.locator('#brief-idea').press('Control+Enter')
        page.click('[data-mode="review"]')
        page.fill('#brief-result','[11,3]')
        expect(proposal).to_have_value('[11,3,11]')
        expect(page.locator('#brief-result')).to_have_value('[11,3]')
        expect(page.locator('#brief-verdict')).to_have_value('pending')
        page.fill('#brief-result','[11,3,11]')
        expect(proposal).to_be_hidden()
        expect(page.locator('#automatic-recover')).to_be_disabled()
        self.assertEqual(errors,[])
        self.assertFalse({'cloud_send','cloud_preview','local_infer'}.intersection(page.evaluate('calls')))

    def test_project_sessions_plan_and_help(self):
        playwright = self.enterContext(sync_playwright())
        browser = playwright.chromium.launch(channel="msedge", headless=True)
        self.addCleanup(browser.close)
        page = browser.new_page(viewport={"width": 1120, "height": 820})
        page.add_init_script(MOCK)
        page.route("http://localhost/**", lambda route: route.fulfill(path=DIST / (route.request.url.rsplit("/", 1)[-1] or "index.html")))
        page.on('dialog',lambda dialog:dialog.accept())
        page.goto('http://localhost/')
        page.set_default_timeout(8000)
        help_button=page.locator('label[for="brief-idea"] + .field-help')
        help_button.click()
        expect(page.locator('label[for="brief-idea"] + .field-help + .field-help-detail')).to_contain_text('Mô tả mục tiêu')
        page.select_option('#app-language','en')
        expect(page.locator('label[for="brief-idea"] + .field-help + .field-help-detail')).to_contain_text('Describe your goal')
        help_button.press('Escape')
        expect(page.locator('label[for="brief-idea"] + .field-help + .field-help-detail')).to_be_hidden()
        page.fill('#brief-idea','Prepare a research brief on solar energy')
        page.click('[data-mode="plan"]')
        page.fill('#project-session-name','Solar research')
        page.get_by_role('button',name='Create project from current draft').click()
        first=page.input_value('#project-session-select')
        self.assertTrue(first)
        page.fill('#project-summary','Solar research status: collection complete')
        page.fill('#project-decisions','Use publicly available data only')
        page.fill('#project-next','Compare findings')
        page.get_by_role('button',name='Suggest plan outline').click()
        expect(page.locator('.plan-step')).to_have_count(3)
        page.fill('#plan-title-0','Collect sources')
        page.fill('#plan-evidence-0','Source list verified by owner')
        page.select_option('#plan-status-0','done')
        page.fill('#plan-title-1','Compare reports')
        page.fill('#plan-deliverable-1','A comparison table')
        page.fill('#plan-criteria-1','Five sources cited')
        page.locator('.plan-step').nth(1).get_by_role('button',name='Compose prompt for this step').click()
        expect(page.locator('#brief-task')).to_have_value('Compare reports\nA comparison table')
        expect(page.locator('#brief-acceptance')).to_have_value('Five sources cited')
        page.locator('.brief-details summary').click()
        page.fill('#brief-audience','Students')
        page.fill('#brief-scope','Solar research')
        page.fill('#brief-constraints','No invented data')
        page.click('#brief-idea')
        page.locator('#brief-idea').press('Control+Enter')
        expect(page.locator('#brief-output')).to_have_value(re.compile('Solar research status: collection complete'))
        expect(page.locator('#brief-output')).to_have_value(re.compile('Source list verified by owner'))
        prior=page.input_value('#brief-output')
        page.reload()
        expect(page.locator('#brief-output')).to_have_value(prior)
        page.click('[data-mode="plan"]')
        expect(page.locator('#project-summary')).to_have_value('Solar research status: collection complete')
        page.fill('#project-session-name','Separate project')
        page.get_by_role('button',name='Create project from current draft').click()
        second=page.input_value('#project-session-select')
        self.assertNotEqual(first,second)
        expect(page.locator('#project-summary')).to_have_value('')
        page.fill('#project-summary','Unrelated private summary')
        page.select_option('#project-session-select',first)
        expect(page.locator('#project-summary')).to_have_value('Solar research status: collection complete')
        expect(page.locator('#plan-status-0')).to_have_value('done')
        page.get_by_role('button',name='Export project',exact=True).click()
        payload=json.loads(page.input_value('#project-session-transfer'))
        self.assertEqual(payload['project']['name'],'Solar research')
        page.get_by_role('button',name='Import project as a separate copy').click()
        clone=page.input_value('#project-session-select')
        self.assertNotIn(clone,[first,second])
        expect(page.locator('#project-summary')).to_have_value('Solar research status: collection complete')
        page.reload()
        expect(page.locator('#project-session-select')).to_have_value(clone)
        expect(page.locator('#project-summary')).to_have_value('Solar research status: collection complete')
        page.get_by_role('button',name='Save current checkpoint').click()
        self.assertGreaterEqual(page.locator('#project-checkpoint-select option').count(),2)
        page.click('[data-mode=\"compose\"]')
        page.fill('#brief-idea','Temporary edit for checkpoint recovery')
        page.click('[data-mode=\"plan\"]')
        page.select_option('#project-checkpoint-select',index=1)
        page.get_by_role('button',name='Restore checkpoint').click()
        page.click('[data-mode=\"compose\"]')
        expect(page.locator('#brief-idea')).to_have_value('Prepare a research brief on solar energy')

    def test_live_locale(self):
        playwright = self.enterContext(sync_playwright())
        browser = playwright.chromium.launch(channel="msedge", headless=True)
        self.addCleanup(browser.close)
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.add_init_script(MOCK)
        page.route("http://localhost/**", lambda route: route.fulfill(
            path=DIST / (route.request.url.rsplit("/", 1)[-1] or "index.html")
        ))
        page.set_default_timeout(5000)
        page.goto("http://localhost/")
        expect(page.locator('.studio-brand strong')).to_have_text('Prompt Studio')
        page.select_option('#app-language', 'en')
        expect(page.locator('.studio-brand strong')).to_have_text('Prompt Studio')
        page.select_option('#app-language', 'vi')
        expect(page.locator('.studio-brand strong')).to_have_text('Prompt Studio')
        page.select_option(".tool-menu", "ai")
        page.click('[data-mode="compose"]')
        expect(page.locator('#brief-idea')).to_be_visible()
        expect(page.locator('#form')).to_be_hidden()
        page.locator('.sample').first.click()
        page.locator('#brief-idea').press('Control+Enter')
        expect(page.locator('#brief-output')).not_to_have_value('')
        draft = page.input_value('#brief-idea')
        page.click('[data-mode="review"]')
        expect(page.locator('#brief-result')).to_be_visible()
        page.click('[data-mode="records"]')
        expect(page.locator('#brief-transfer')).to_be_visible()
        page.click('[data-mode="compose"]')
        expect(page.locator('#brief-idea')).to_have_value(draft)
        page.select_option(".tool-menu", "ai")
        self.check(page)
        self.check_workflow_language(page)
        self.check_task_preview(page)
        self.check_cloud_estimate(page)
        self.assertEqual(errors, [])

    def test_cloud_accounting_details(self):
        playwright = self.enterContext(sync_playwright())
        browser = playwright.chromium.launch(channel="msedge", headless=True)
        self.addCleanup(browser.close)
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.add_init_script(MOCK)
        page.route("http://localhost/**", lambda route: route.fulfill(
            path=DIST / (route.request.url.rsplit("/", 1)[-1] or "index.html")
        ))
        page.goto("http://localhost/")
        page.select_option(".tool-menu", "ai")
        page.select_option("#app-language", "en")
        status = page.locator("#cloud-history-status")
        panel = page.locator("#cloud-history-details")
        select = page.locator("#cloud-history-select")
        record = page.locator("#cloud-history-record")
        refresh = page.locator("#cloud-refresh-history")
        expect(status).to_have_text("No accounting records yet.")
        expect(panel).to_be_hidden()
        rows = [
            dict(quote_id=4, provider="openai", model="a/<raw>", status="succeeded",
                 reserved_tokens=643, reserved_micros=1155, accounted_tokens=17,
                 accounted_micros=0, prompt_tokens=17, completion_tokens=0,
                 total_tokens=17, reported_cost_micros=0, created_at="2026-12-28 12:00:00"),
            dict(quote_id=2, provider="openrouter", model="b", status="usage_unknown",
                 reserved_tokens=645, reserved_micros=1157, accounted_tokens=645,
                 accounted_micros=1157, prompt_tokens=None, completion_tokens=None,
                 total_tokens=None, reported_cost_micros=None, created_at="2026-12-28 11:50:00"),
        ]
        page.evaluate("rows => window.budgetFixture={policy:null, history:rows}", rows)
        refresh.click()
        expect(status).to_have_text("Recent accounting records: 2 (up to 20)")
        expect(panel).to_be_visible()
        expect(record).to_be_hidden()
        start = page.evaluate("calls.length")
        select.select_option("4")
        expect(record).to_contain_text("openai/a/<raw> · succeeded")
        expect(record).to_contain_text("Reserved: 643 tokens · USD 0.001155")
        expect(record).to_contain_text("Accounted: 17 tokens · USD 0.000000")
        expect(record).to_contain_text("Input 17 · Output 0 · Total 17")
        expect(record).to_contain_text("Provider-reported cost: USD 0.000000")
        select.select_option("2")
        expect(record).to_contain_text("Provider-reported cost: Not recorded")
        expect(record).to_contain_text("Created at (UTC): 2026-12-28 11:50:00")
        page.select_option("#app-language", "vi")
        expect(record).to_contain_text("chưa rõ mức sử dụng")
        expect(record).to_contain_text("Chi phí nhà cung cấp báo cáo: Chưa ghi nhận")
        expect(select).to_have_value("2")
        self.assertEqual(page.evaluate("calls.length"), start)
        page.select_option("#app-language", "en")
        refresh.click()
        expect(refresh).to_be_enabled()
        expect(select).to_have_value("2")
        page.evaluate("window.deferBudget=true")
        refresh.click()
        page.wait_for_function("typeof finishBudget==='function'")
        page.evaluate("rows => {window.budgetFixture={policy:null, history:rows};window.deferBudget=false}", rows[:1])
        page.fill("#cloud-model", "a")
        page.fill("#cloud-input-rate", "1")
        page.fill("#cloud-output-rate", "2")
        page.click("#cloud-save-budget")
        expect(status).to_have_text("Recent accounting records: 1 (up to 20)")
        expect(select).to_have_value("")
        page.evaluate("finishBudget()")
        expect(status).to_have_text("Recent accounting records: 1 (up to 20)")
        expect(record).to_be_hidden()
        page.evaluate("window.budgetFailure='Project not found'")
        refresh.click()
        expect(status).to_contain_text("Project not found")
        expect(panel).to_be_hidden()
        page.evaluate("window.budgetFailure=''")
        refresh.click()
        expect(status).to_have_text("Recent accounting records: 1 (up to 20)")
        select.select_option("4")
        expect(record).to_contain_text("Provider-reported cost: USD 0.000000")
        page.evaluate("window.budgetFixture.history[0].reported_cost_micros=Number.MAX_SAFE_INTEGER")
        refresh.click()
        expect(record).to_contain_text("Provider-reported cost: USD 9007199254.740991")
        page.evaluate("window.budgetFixture.history[0].reported_cost_micros=Number.MAX_SAFE_INTEGER+1")
        refresh.click()
        expect(record).to_contain_text("Provider-reported cost: Outside exact display range")
        self.assertNotIn("cloud_preview", page.evaluate("calls"))
        self.assertNotIn("cloud_send", page.evaluate("calls"))
        self.assertNotIn("local_infer", page.evaluate("calls"))
        self.assertEqual(errors, [])

    def check(self, page):
        def switch(language):
            before = page.evaluate("calls.length")
            page.select_option("#app-language", language)
            expect(page.locator("html")).to_have_attribute("lang", language)
            self.assertEqual(page.evaluate("calls.length"), before)

        run = page.locator("#ai-run")
        output = page.locator("#ai-output")
        prompt = "Passed {provider} $&\nĐầu vào của tôi"
        page.fill("#ai-prompt", prompt)
        run.click()
        expect(output).to_have_text("Đang chạy mô hình cục bộ…")
        switch("en")
        expect(output).to_have_text("Running local model...")
        page.evaluate("complete('Running local model...')")
        expect(run).to_be_enabled()
        switch("vi")
        expect(output).to_have_text("Running local model...")
        expect(page.locator("#ai-prompt")).to_have_value(prompt)

        page.evaluate("window.failure = 'Local engine unavailable'")
        run.click()
        expect(output).to_have_text("Bộ xử lý cục bộ chưa sẵn sàng")
        switch("en")
        expect(output).to_have_text("Local engine unavailable")
        page.evaluate("window.failure = 'worker: Passed {id} <raw>'")
        run.click()
        switch("vi")
        expect(output).to_have_text("worker: Passed {id} <raw>")

        page.select_option(".tool-menu", "workflow")
        page.click("#wf-load")
        expect(page.locator("#wf-stage")).to_have_value("Không tìm thấy dự án")
        page.select_option(".tool-menu", "system")
        page.click("#self-test-run")
        result = page.locator("#self-test-result")
        expect(result).to_have_value("Cần phê duyệt")
        switch("en")
        expect(page.locator("#wf-stage")).to_have_value("Project not found")
        expect(result).to_have_value("Approval required")
        page.check("#self-test-approve")
        page.click("#self-test-run")
        switch("vi")
        self.assertIn('"Running Prompt Studio tests..."', result.input_value())

        page.select_option(".tool-menu", "development")
        page.fill("#engine-project", "LocaleQA")
        page.click("#engine-refresh")
        releases = page.locator("#release-versions")
        expect(releases).to_contain_text("Lần chạy 9 · csv-report · Đang dùng · Đã xác minh SHA-256")
        switch("en")
        expect(releases).to_contain_text("Run 9 · csv-report · Active · SHA-256 verified")
        expect(releases).to_contain_text("Approved plan 5")
        expect(page.locator("#release-activate-9")).to_have_text("Activate run 9")
        switch("vi")
        expect(releases).to_contain_text("Passed")
        expect(releases).to_contain_text("123abc")
        expect(page.locator("#release-activate-9")).to_have_text("Kích hoạt lần chạy 9")

        page.click("#received-refresh")
        page.click("#comparison-reports-refresh")
        received = page.locator("#received-handoffs")
        reports = page.locator("#comparison-reports")
        expect(received).to_contain_text("Passed {id} · lần chạy 17")
        expect(reports).to_contain_text("2/4 tệp giống nhau")
        switch("en")
        expect(received).to_contain_text("Intact · Passed {id} · run 17")
        expect(reports).to_contain_text("2/4 identical")
        reports.get_by_role("button").first.click()
        expect(page.locator("#comparison-report-view")).to_have_text("Passed")
        switch("vi")
        expect(page.locator("#comparison-report-view")).to_have_text("Passed")
        expect(page.locator("#comparison-reports-status")).to_contain_text("Đang xem báo cáo đã xác minh")

        page.select_option(".tool-menu", "ai")
        page.evaluate("window.target = 'cloud'")
        page.check("#cloud-approval")
        page.check("#cloud-live")
        run.click()
        expect(output).to_contain_text("Chưa gửi dữ liệu.")
        switch("en")
        expect(output).to_contain_text("Cloud disabled or key missing; no data sent.")
        expect(output).to_contain_text('"model": "Passed"')
        page.evaluate("window.online = true")
        page.check("#cloud-approval")
        page.check("#cloud-live")
        dialogs = []

        def decline(dialog):
            dialogs.append(dialog.message)
            dialog.dismiss()

        page.on("dialog", decline)
        for language in ["vi", "en"]:
            switch(language)
            page.check("#cloud-approval")
            page.check("#cloud-live")
            run.click()
            expect(run).to_be_enabled()
            self.assertTrue(dialogs[-1].endswith("\n\n" + prompt))
            self.assertIn("0.125000", dialogs[-1])
        self.assertTrue(dialogs[0].startswith("Gửi nguyên văn"))
        self.assertTrue(dialogs[1].startswith("Send this exact prompt"))
        page.remove_listener("dialog", decline)
        self.assertNotIn("cloud_send", page.evaluate("calls"))


    def check_workflow_language(self, page):
        page.reload()
        page.select_option(".tool-menu", "ai")
        page.select_option("#app-language", "vi")
        phase = page.locator("#ai-phase")
        draft = page.locator("#ai-prompt")
        answer = page.locator("#ai-reply-language")
        page.select_option(".tool-menu", "workflow")
        page.fill("#wf-project", "Demo")
        page.click("#wf-load")
        page.click("#wf-prepare")
        page.select_option(".tool-menu", "ai")
        expect(phase).to_have_value("design")
        expect(phase.locator("option:checked")).to_have_text("Thiết kế")
        expect(phase.locator("option[value=review]")).to_be_disabled()
        expect(draft).to_have_value(re.compile("^Làm rõ"))
        expect(page.locator("#wf-task-status")).to_contain_text("Thiết kế")
        expect(page.locator("#ai-help summary")).to_contain_text("Studio")
        expect(answer).to_have_value("")
        before = page.evaluate("calls.length")
        page.select_option("#app-language", "en")
        expect(draft).to_have_value(page.evaluate("guide"))
        expect(phase.locator("option:checked")).to_have_text("Design")
        self.assertEqual(page.evaluate("calls.length"), before)
        draft.fill("Passed {task} & $& 🧾")
        answer.select_option("en")
        page.select_option("#app-language", "vi")
        expect(draft).to_have_value("Passed {task} & $& 🧾")
        expect(answer).to_have_value("en")
        page.evaluate("window.target = 'cloud'; window.deferGuidance = true; window.online = true")
        page.check("#cloud-approval")
        page.check("#cloud-live")
        dialogs = []

        def cancel(dialog):
            dialogs.append(dialog.message)
            dialog.dismiss()

        page.on("dialog", cancel)
        page.click("#ai-run")
        page.wait_for_function("typeof finishGuide === 'function'")
        page.select_option("#app-language", "en")
        page.evaluate("finishGuide()")
        expect(page.locator("#ai-run")).to_be_enabled()
        payload = page.evaluate("requests.filter(r => r.command === 'cloud_preview').at(-1).args.prompt")
        self.assertTrue(payload.startswith("Hướng dẫn quy trình: Làm rõ"))
        self.assertIn('"goal":"Passed {task}"', payload)
        self.assertTrue(payload.endswith("Passed {task} & $& 🧾\n\nPlease respond in English."))
        self.assertTrue(dialogs[-1].endswith(payload))
        self.assertEqual(page.evaluate("requests.filter(r => r.command === 'route_task').at(-1).args.bytes"),
                         len(payload.encode("utf-8")))
        page.remove_listener("dialog", cancel)
        self.assertNotIn("cloud_send", page.evaluate("calls"))
        page.select_option("#ai-phase", "")
        page.click("#ai-clear")
        page.select_option("#ai-reply-language", "vi")
        page.check("#cloud-approval")
        page.click("#ai-run")
        expect(page.locator("#ai-run")).to_be_enabled()
        sent = page.evaluate("requests.filter(r => r.command === 'cloud_preview').at(-1).args.prompt")
        self.assertEqual(sent, draft.input_value() + "\n\nHãy trả lời bằng tiếng Việt.")


    def check_task_preview(self, page):
        page.reload()
        page.select_option(".tool-menu", "ai")
        page.select_option("#app-language", "en")
        preview = page.locator("#ai-preview")
        panel = page.locator("#ai-preview-panel")
        prompt = page.locator("#ai-preview-prompt")
        status = page.locator("#ai-preview-status")
        route = page.locator("#ai-preview-route")
        draft = page.locator("#ai-prompt")
        run = page.locator("#ai-run")
        expect(preview).to_be_enabled()
        preview.click()
        expect(status).to_have_text("Enter a prompt to preview.")
        raw = "  <tag> $& {task} 🧾\nĐầu vào  "
        draft.fill(raw)
        page.select_option("#ai-reply-language", "en")
        start = page.evaluate("calls.length")
        preview.click()
        expected = raw.strip() + "\n\nPlease respond in English."
        expect(prompt).to_have_value(expected)
        expect(prompt).to_have_attribute("readonly", "")
        expect(route).to_contain_text(f"{len(expected.encode('utf-8'))} UTF-8 bytes · local")
        expect(status).to_have_text("Task preview ready. No request sent.")
        self.assertEqual(page.evaluate(f"calls.slice({start})"), ["route_task"])
        run.click()
        expect(page.locator("#ai-output")).to_have_text("Running local model...")
        expect(prompt).to_have_value(expected)
        self.assertEqual(page.evaluate("requests.filter(r => r.command === 'local_infer').at(-1).args.prompt"), expected)
        page.evaluate("complete('literal {task}')")
        expect(run).to_be_enabled()
        draft.fill("Changed")
        expect(panel).to_be_hidden()
        expect(prompt).to_have_value("")
        page.evaluate("window.routeFailure = 'Invalid complexity'")
        preview.click()
        expect(status).to_have_text("Invalid complexity")
        expect(preview).to_be_enabled()
        page.evaluate("window.routeFailure = ''")
        preview.click()
        expect(prompt).to_have_value("Changed\n\nPlease respond in English.")
        page.select_option("#app-language", "vi")
        expect(panel).to_be_hidden()
        expect(status).to_contain_text("Tác vụ đã thay đổi")
        page.select_option(".tool-menu", "workflow")
        page.fill("#wf-project", "Demo")
        page.click("#wf-load")
        page.click("#wf-prepare")
        page.select_option(".tool-menu", "ai")
        expect(draft).to_have_value(re.compile("^Làm rõ"))
        draft.fill("Giữ {task} 🧾")
        page.select_option("#ai-reply-language", "vi")
        page.select_option(".tool-menu", "ai")
        page.evaluate("window.target = 'cloud'")
        start = page.evaluate("calls.length")
        preview.click()
        expect(panel).to_be_visible()
        raw = prompt.input_value()
        self.assertTrue(raw.startswith("Hướng dẫn quy trình: Làm rõ"))
        self.assertIn('"goal":"Passed {task}"', raw)
        self.assertTrue(raw.endswith("Giữ {task} 🧾\n\nHãy trả lời bằng tiếng Việt."))
        self.assertEqual(page.evaluate(f"calls.slice({start})"), ["workflow_guidance", "route_task"])
        expect(route).to_contain_text(str(len(raw.encode("utf-8"))))
        page.check("#ai-complexity")
        expect(panel).to_be_hidden()
        page.evaluate("window.deferGuidance = true; window.finishGuide = undefined")
        preview.click()
        page.wait_for_function("typeof finishGuide === 'function'")
        draft.fill("New draft")
        page.evaluate("finishGuide()")
        expect(preview).to_be_enabled()
        expect(panel).to_be_hidden()
        expect(status).to_contain_text("Tác vụ đã thay đổi")
        page.evaluate("window.deferGuidance = false")
        preview.click()
        expect(panel).to_be_visible()
        page.click("#ai-clear")
        expect(panel).to_be_hidden()
        # Capture all routing and cloud choices before any asynchronous guidance.
        page.select_option("#app-language", "en")
        page.select_option("#cloud-provider", "openai")
        page.fill("#cloud-model", "original/model")
        page.check("#cloud-approval")
        page.check("#cloud-live")
        page.evaluate("window.online = true; window.deferGuidance = true; window.finishGuide = undefined")
        dialogs = []

        def decline(dialog):
            dialogs.append(dialog.message)
            dialog.dismiss()

        page.on("dialog", decline)
        run.click()
        page.wait_for_function("typeof finishGuide === 'function'")
        page.uncheck("#ai-complexity")
        page.fill("#cloud-model", "new/model")
        page.select_option("#cloud-provider", "openrouter")
        draft.fill("Future draft")
        page.evaluate("finishGuide()")
        expect(run).to_be_enabled()
        latest = page.evaluate("requests.filter(r => r.command === 'cloud_preview').at(-1).args")
        self.assertEqual(latest["model"], "original/model")
        self.assertEqual(latest["provider"], "openai")
        self.assertTrue(latest["prompt"].endswith("New draft\n\nHãy trả lời bằng tiếng Việt."))
        self.assertEqual(prompt.input_value(), latest["prompt"])
        expect(status).to_have_text("Routed task snapshot. Draft has changed.")
        self.assertEqual(page.evaluate("requests.filter(r => r.command === 'route_task').at(-1).args.complexity"), "complex")
        self.assertTrue(dialogs[-1].endswith(latest["prompt"]))
        self.assertIn("original/model", dialogs[-1])
        # Checking consent after the start cannot turn an unapproved run into a quote.
        page.evaluate("window.finishGuide = undefined")
        before = page.evaluate("calls.filter(c => c === 'cloud_preview').length")
        run.click()
        page.wait_for_function("typeof finishGuide === 'function'")
        page.check("#cloud-approval")
        page.check("#cloud-live")
        page.evaluate("finishGuide()")
        expect(run).to_be_enabled()
        self.assertEqual(page.evaluate("calls.filter(c => c === 'cloud_preview').length"), before)
        self.assertNotIn("cloud_send", page.evaluate("calls"))
        page.remove_listener("dialog", decline)


    def check_cloud_estimate(self, page):
        page.reload()
        page.select_option(".tool-menu", "ai")
        page.select_option("#app-language", "en")
        button = page.locator("#ai-estimate")
        status = page.locator("#ai-estimate-status")
        draft = page.locator("#ai-prompt")
        draft.fill("CSV 🧾")
        page.fill("#cloud-model", "test/model")
        expect(button).to_be_enabled()
        start = page.evaluate("calls.length")
        button.click()
        panel = page.locator("#ai-plan-budget")
        capacity = page.locator("#ai-capacity")
        runs = page.locator("#ai-run-count")
        result = page.locator("#ai-plan-result")
        expect(status).to_have_text("Local route. No cloud cost estimated.")
        expect(panel).to_be_hidden()
        self.assertEqual(page.evaluate(f"calls.slice({start})"), ["route_task"])
        page.evaluate("window.target='cloud'")
        start = page.evaluate("calls.length")
        button.click()
        expect(status).to_contain_text("No quote or request created.")
        count = len("CSV 🧾".encode()) + 128
        expect(capacity).to_have_text("Estimated runs including this one: 15 · Additional runs: 14 · Limited by: Token budget")
        expect(result).to_contain_text("Within budget")
        runs.fill("15")
        expect(result).to_contain_text(f"Remaining tokens {10000-15*(count+512)}")
        runs.fill("16")
        expect(result).to_contain_text(f"Short by {16*(count+512)-10000} tokens and USD 0.000000")
        for value in ("0", "2.5", "", "100001", "-1"):
            runs.fill(value)
            expect(result).to_have_text("Enter a whole number from 1 to 100000.")
        runs.fill("2")
        expect(status).to_contain_text(f"Input estimate {count} · Output limit 512 · Total {count+512} tokens")
        expect(status).to_contain_text(f"Estimated USD {(count+1024)/1000000:.6f}")
        self.assertEqual(page.evaluate(f"calls.slice({start})"), ["route_task", "cloud_estimate"])
        self.assertEqual(page.evaluate("requests.filter(r=>r.command==='cloud_estimate').at(-1).args"),
                         {"provider":"openai","model":"test/model","prompt":"CSV 🧾"})
        page.select_option("#app-language", "vi")
        expect(status).to_have_text("")
        button.click()
        expect(status).to_contain_text("Chưa tạo báo giá hay yêu cầu")
        expect(capacity).to_contain_text("Có thể chạy thêm: 14")
        page.evaluate("window.capacityFixture={remaining_micros:0,affordable_runs:1,additional_runs:0,limiting_budget:'usd'}")
        button.click()
        expect(capacity).to_contain_text("Giới hạn bởi: Ngân sách USD")
        expect(result).to_contain_text(f"Thiếu 0 token và {(count+1024)/1000000:.6f} USD")
        page.evaluate("window.capacityFixture.remaining_tokens=0;window.capacityFixture.limiting_budget='both'")
        button.click()
        expect(capacity).to_contain_text("Cả hai ngân sách")
        runs.fill("1")
        expect(result).to_contain_text("Đủ ngân sách · Token còn lại 0 · USD còn lại 0.000000")
        page.fill("#cloud-model", "different/model")
        expect(panel).to_be_hidden()
        expect(result).to_have_text("")
        expect(status).to_have_text("")
        page.evaluate("window.estimateFailure='Save a budget policy for this exact provider/model'")
        button.click()
        expect(status).to_contain_text("nhà cung cấp và mô hình")
        expect(button).to_be_enabled()
        page.evaluate("window.estimateFailure='';window.deferEstimate=true")
        button.click()
        page.wait_for_function("typeof finishEstimate==='function'")
        draft.fill("New draft")
        page.evaluate("finishEstimate()")
        expect(button).to_be_enabled()
        expect(status).to_have_text("")
        expect(page.locator("#ai-preview-panel")).to_be_hidden()
        page.evaluate("window.deferEstimate=false")
        button.click()
        expect(status).to_contain_text("Chưa tạo báo giá hay yêu cầu")
        page.fill("#cloud-input-rate", "1")
        page.fill("#cloud-output-rate", "2")
        page.click("#cloud-save-budget")
        expect(status).to_have_text("")
        expect(button).to_be_enabled()
        expect(panel).to_be_hidden()
        self.assertNotIn("cloud_preview", page.evaluate("calls"))
        self.assertNotIn("cloud_send", page.evaluate("calls"))
        self.assertNotIn("local_infer", page.evaluate("calls"))


if __name__ == "__main__":
    unittest.main(verbosity=2)

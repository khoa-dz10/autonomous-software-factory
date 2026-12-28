"""Run after npm run build, with Playwright and Edge installed."""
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
    case 'cloud_budget_state': return {policy:null, history:[]};
    case 'cloud_status': return {key_configured:online, network_enabled:online};
    case 'route_task': return {recommended:target, reason:'Bounded task suitable for local model'};
    case 'local_infer':
      if (failure) throw failure;
      return new Promise(resolve => {window.complete = resolve});
    case 'cloud_preview': return {quote_id:7, reserved_micros:125000, model:'Passed'};
    case 'cloud_send': throw Error('Unexpected send');
    case 'workflow_history': throw 'Project not found';
    case 'studio_self_test': return {result:'Running ASF tests...'};
    default: return [];
  }
}}};
"""


class DynamicLocaleTest(unittest.TestCase):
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
        self.check(page)
        self.check_workflow_language(page)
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

        page.click("#wf-load")
        expect(page.locator("#wf-stage")).to_have_value("Không tìm thấy dự án")
        page.click("#self-test-run")
        result = page.locator("#self-test-result")
        expect(result).to_have_value("Cần phê duyệt")
        switch("en")
        expect(page.locator("#wf-stage")).to_have_value("Project not found")
        expect(result).to_have_value("Approval required")
        page.check("#self-test-approve")
        page.click("#self-test-run")
        switch("vi")
        self.assertIn('"Running ASF tests..."', result.input_value())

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
        page.select_option("#app-language", "vi")
        phase = page.locator("#ai-phase")
        draft = page.locator("#ai-prompt")
        answer = page.locator("#ai-reply-language")
        page.fill("#wf-project", "Demo")
        page.click("#wf-load")
        page.click("#wf-prepare")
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


if __name__ == "__main__":
    unittest.main(verbosity=2)

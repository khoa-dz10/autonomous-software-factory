"""Check the shipped browser Workbench generates the benchmark's exact candidate prompts."""
import argparse
import importlib.util
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
mock_spec=importlib.util.spec_from_file_location('locale_fixture',ROOT/'scripts/test-dynamic-locale.py')
fixture=importlib.util.module_from_spec(mock_spec)
mock_spec.loader.exec_module(fixture)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--evidence',type=Path,required=True)
    parser.add_argument('--cases',type=Path,default=HERE/'cases.json')
    parser.add_argument('--development-dir',default='development-final')
    parser.add_argument('--holdout-dir',default='holdout')
    args=parser.parse_args()
    cases=json.loads(args.cases.read_text(encoding='utf-8'))
    dist=ROOT/'dist'
    results=[]
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(channel='msedge',headless=True)
        try:
            for case in cases:
                split=args.development_dir if case['split']=='development' else args.holdout_dir
                evidence=json.loads((args.evidence/split/f"{case['id']}-candidate.json").read_text(encoding='utf-8'))
                expected=evidence['attempts'][0]['prompt']
                page=browser.new_page()
                errors=[]
                page.on('pageerror',lambda error:errors.append(str(error)))
                page.add_init_script(fixture.MOCK)
                page.route('http://localhost/**',lambda route:route.fulfill(path=dist/(route.request.url.rsplit('/',1)[-1] or 'index.html')))
                try:
                    page.goto('http://localhost/')
                    page.select_option('#brief-language',case['language'])
                    page.fill('#brief-idea',case['request'])
                    page.locator('#brief-idea').press('Control+Enter')
                    actual=page.input_value('#brief-output')
                    assert actual==expected,(case['id'],actual,expected)
                    assert not errors,errors
                    assert not {'cloud_preview','cloud_send','local_infer'}.intersection(page.evaluate('calls'))
                    results.append({'id':case['id'],'prompt_matches':True,'characters':len(actual)})
                    print(case['id'],'PASS',flush=True)
                finally:
                    page.close()
        finally:
            browser.close()
    (args.evidence/'workbench-parity.json').write_text(json.dumps(results,indent=2),encoding='utf-8')

if __name__=='__main__':
    main()

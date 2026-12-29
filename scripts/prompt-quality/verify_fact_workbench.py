"""Drive Workbench with each recorded AI response using local Edge and verify product proposals."""
import argparse
import importlib.util
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location('fixture',ROOT/'scripts/test-dynamic-locale.py')
fixture=importlib.util.module_from_spec(spec)
spec.loader.exec_module(fixture)


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for param in ('root','prior','comparison'):
        parser.add_argument('--'+param,type=Path,required=True)
    parser.add_argument('--facts',type=Path, help='For the 87-case short-output comparison, path to the prior fact run')
    # The 51-case replay uses the prior directory structure; fresh results use model folders.
    args=parser.parse_args()
    details=read(args.comparison/('comparison.json' if args.facts else 'details.json'))
    cases={}
    for split,path in [('replay','reliability-cases.json'),('holdout','recovery-cases.json'),('fresh','fact-cases.json')]:
        for case in read(Path(__file__).with_name(path)):
            cases[case['id']]=case
    if args.facts:
        for manifest in ('short-cases.json','short-confirmation.json'):
            for case in read(Path(__file__).with_name(manifest)):
                cases[case['id']]=case
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='msedge',headless=True)
        try:
            page=browser.new_page(viewport={'width':1080,'height':800})
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.add_init_script(fixture.MOCK)
            page.route('http://localhost/**',lambda route:route.fulfill(
                path=fixture.DIST/(route.request.url.rsplit('/',1)[-1] or 'index.html')))
            page.set_default_timeout(9000)
            page.goto('http://localhost/')
            parity=[]
            for i,row in enumerate(details):
                case=cases[row['id']]
                if row['split']=='confirmation':
                    folder=args.root/(row['model']+'-confirmation')
                elif row['split']=='new':
                    folder=args.root/row['model']
                else:
                    folder=((args.facts or args.root) if row['split']=='fresh' else args.prior)/(row['model']+'-'+row['split'])
                evidence=read(folder/(row['id']+'.json'))
                assert row['raw']==evidence['first']['answer']
                page.click('[data-mode="compose"]')
                if i:
                    page.once('dialog',lambda dialog:dialog.accept())
                    page.locator('.record-actions button').first.click()
                page.select_option('#brief-language',case['language'])
                page.fill('#brief-idea',case['request'])
                page.locator('#brief-idea').press('Control+Enter')
                assert page.input_value('#brief-output')==evidence['first']['prompt'],(row['id'],'prompt')
                page.click('[data-mode="review"]')
                page.fill('#brief-result',row['raw'])
                expected=row['validation']
                actual=page.locator('#automatic-checks li').all_text_contents()
                assert len(actual)==len(expected['checks']), (row['id'],actual,expected)
                for text,item in zip(actual,expected['checks'],strict=True):
                    assert text.endswith(item['label']+' — '+item['detail']), (row['id'],text,item)
                assert page.locator('#automatic-repaired').is_visible()==('repaired' in expected)
                if 'repaired' in expected:
                    assert page.input_value('#automatic-repaired')==expected['repaired'].replace('\r\n','\n')
                assert page.input_value('#brief-result')==row['raw'].replace('\r\n','\n')
                assert page.input_value('#brief-verdict')=='pending'
                assert not errors,errors
                parity.append(dict(model=row['model'],id=row['id'],pass_ui=True))
            count=87 if args.facts else 51
            assert len(parity)==count and len({(r['model'],r['id']) for r in parity})==count
            assert not {'cloud_send','cloud_preview','local_infer'}.intersection(page.evaluate('calls'))
            (args.comparison/'edge-parity.json').write_text(json.dumps(parity,indent=2),encoding='utf-8')
            print(f'Edge Workbench parity: {count}/{count} prompts, raw answers, diagnostics, repair proposals and manual verdicts PASS')
        finally:
            browser.close()


if __name__=='__main__':main()

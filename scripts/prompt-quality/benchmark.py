"""Compare ordinary, current and candidate prompts using fixed, inspectable criteria."""
import argparse
import csv
import io
import json
from pathlib import Path
import re
import subprocess
from local_model import digest, run_model

HERE = Path(__file__).resolve().parent
ARMS = ('ordinary', 'current', 'candidate')


def strict_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError('duplicate JSON key')
        result[key] = value
    return result


def same_json(actual, expected):
    if type(actual) is not type(expected):
        return False
    if isinstance(expected, dict):
        return actual.keys() == expected.keys() and all(same_json(actual[k], v) for k, v in expected.items())
    if isinstance(expected, list):
        return len(actual) == len(expected) and all(same_json(a, b) for a, b in zip(actual, expected))
    return actual == expected


def check_rule(answer, rule):
    value = rule['value']
    kind = rule['kind']
    if kind == 'json':
        try:
            return same_json(json.loads(answer, object_pairs_hook=strict_object), value)
        except ValueError:
            return False
    if kind == 'csv':
        try:
            return list(csv.reader(io.StringIO(answer), strict=True)) == value
        except csv.Error:
            return False
    if kind == 'lines':
        return len(answer.splitlines()) == value and all(line.strip() for line in answer.splitlines())
    if kind == 'words':
        return len(answer.split()) <= value
    if kind == 'ending':
        return answer.rstrip().endswith(value)
    if kind in ('regex', 'absent'):
        found = bool(re.search(value, answer, flags=re.IGNORECASE | re.DOTALL))
        return found if kind == 'regex' else not found
    raise ValueError(f'Unsupported rule: {kind}')


def evaluate(answer, rules, error=None):
    return {rule['name']: bool(answer.strip()) and not error and check_rule(answer, rule) for rule in rules}


def render(cases, dist):
    data = subprocess.run(['node', str(HERE / 'render.mjs'), str(dist)], input=json.dumps(cases),
                          capture_output=True, encoding='utf-8', check=True)
    return {row['id']: row['prompt'] for row in json.loads(data.stdout)}


def repair_prompt(original, answer, missing, language):
    if language == 'vi':
        instruction = 'Sửa thành phẩm để đạt các tiêu chí còn thiếu. Giữ dữ kiện, giới hạn và phần đã đúng. Chỉ trả thành phẩm đã sửa.'
    else:
        instruction = 'Revise the deliverable to satisfy the missing criteria. Preserve facts, limits and valid parts. Return only the corrected deliverable.'
    data = json.dumps({'originalRequest': original, 'previousAnswer': answer, 'missingCriteria': missing}, ensure_ascii=False)
    return instruction + '\n' + data


def summarize(rows):
    summary = {}
    for arm in ARMS:
        group = [r for r in rows if r['arm'] == arm]
        if not group:
            continue
        attempts = [a for r in group for a in r['attempts']]
        first = sum(r['attempts'][0]['accepted'] for r in group)
        final = sum(r['attempts'][-1]['accepted'] for r in group)
        available = all(a['prompt_tokens'] is not None and a['generated_tokens_estimate'] is not None for a in attempts)
        tokens = sum(a['prompt_tokens'] + a['generated_tokens_estimate'] for a in attempts) if available else None
        summary[arm] = {'cases':len(group),'first':first,'final':final,'repairs':len(attempts)-len(group),
                        'estimated_tokens':tokens,'tokens_per_accepted':round(tokens/final,1) if final and tokens is not None else None,
                        'seconds':round(sum(a['seconds'] for a in attempts),2),
                        'errors':sum(bool(a['error']) for a in attempts),
                        'criteria_final':sum(sum(r['attempts'][-1]['checks'].values()) for r in group),
                        'criteria_total':sum(len(r['attempts'][-1]['checks']) for r in group)}
    return summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ('engine','model','baseline-dist','candidate-dist','output'):
        parser.add_argument('--'+key,type=Path,required=True)
    parser.add_argument('--split',choices=('development','holdout'),required=True)
    parser.add_argument('--cases',type=Path,default=HERE/'cases.json')
    parser.add_argument('--chat-format',choices=('qwen3-no-think','qwen-chatml'),default='qwen3-no-think')
    parser.add_argument('--arms',nargs='+',choices=ARMS,default=list(ARMS))
    args=parser.parse_args()
    if len(set(args.arms))!=len(args.arms):
        parser.error('Arms must be distinct')
    args.predict=512
    args.timeout=180
    cases=[c for c in json.loads(args.cases.read_text(encoding='utf-8')) if c['split']==args.split]
    current=render(cases,args.baseline_dist)
    candidate=render(cases,args.candidate_dist)
    prompts={'ordinary':{c['id']:c['request'] for c in cases},'current':current,'candidate':candidate}
    args.output.mkdir(parents=True,exist_ok=False)
    metadata={'engine_sha256':digest(args.engine),'model_sha256':digest(args.model),
              'cases_sha256':digest(args.cases),'runner_sha256':digest(Path(__file__)),
              'adapter_sha256':digest(HERE/'local_model.py'),'renderer_sha256':digest(HERE/'render.mjs'),
              'builders':{arm:{name:digest(folder/name) for name in ('prompt-workflow.js','idea-intake.js')}
                          for arm,folder in [('current',args.baseline_dist),('candidate',args.candidate_dist)]},
              'split':args.split,'temperature':0,'seed':42,'threads':4,'context':2048,'predict':args.predict,
              'chat_format':args.chat_format,'arms':args.arms,'timeout':args.timeout,'max_repairs':1,'paid_api_calls':0,'human_effort':None}
    (args.output/'metadata.json').write_text(json.dumps(metadata,indent=2),encoding='utf-8')
    (args.output/'cases.json').write_text(json.dumps(cases,ensure_ascii=False,indent=2),encoding='utf-8')
    rows=[]
    for i,case in enumerate(cases):
        offset=i%len(args.arms)
        arms=args.arms[offset:]+args.arms[:offset]
        for arm in arms:
            original=prompts[arm][case['id']]
            prompt=original
            attempts=[]
            for index in range(2):
                result=run_model(args,prompt,args.output/'current-prompt.txt')
                checks=evaluate(result['answer'],case['rules'],result['error'])
                result.update(prompt=prompt,checks=checks,accepted=all(checks.values()))
                attempts.append(result)
                if result['accepted'] or result['error']:
                    break
                # All selected arms get the same repair feedback, based on the original user request.
                prompt=repair_prompt(case['request'],result['answer'],[name for name,passed in checks.items() if not passed],case['language'])
            row={'id':case['id'],'arm':arm,'attempts':attempts}
            rows.append(row)
            (args.output/f"{case['id']}-{arm}.json").write_text(json.dumps(row,ensure_ascii=False,indent=2),encoding='utf-8')
            print(case['id'],arm,'first',attempts[0]['accepted'],'final',attempts[-1]['accepted'],flush=True)
    report=summarize(rows)
    (args.output/'summary.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    print(json.dumps(report,indent=2),flush=True)

if __name__=='__main__':
    main()

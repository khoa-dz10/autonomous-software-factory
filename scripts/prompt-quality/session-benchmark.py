"""Matched local inference and independent review pack for restored projects."""
import argparse
import json
from pathlib import Path
import random
import subprocess
from benchmark import evaluate, repair_prompt
from local_model import digest, run_model

HERE = Path(__file__).resolve().parent


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('engine', 'model', 'dist', 'output'):
        parser.add_argument('--' + name, required=True, type=Path)
    parser.add_argument('--pin-evidence', action='store_true')
    parser.add_argument('--cases',type=Path,default=HERE / 'session-cases.json')
    parser.add_argument('--baseline-dist', type=Path)
    parser.add_argument('--pins-only', action='store_true')
    parser.add_argument('--focused-ordinary',action='store_true')
    args = parser.parse_args()
    if args.pins_only and not args.pin_evidence:
        parser.error('--pins-only requires --pin-evidence for this experiment')
    args.predict = 100
    args.timeout = 120
    args.chat_format = 'qwen3-no-think'
    cases_path = args.cases
    cases = json.loads(cases_path.read_text(encoding='utf-8'))
    rendered = subprocess.run(['node', str(HERE / 'session-render.mjs'), str(args.dist)] + (['--pin-evidence'] if args.pin_evidence else []) + (['--pins-only'] if args.pins_only else []) + (['--focused-ordinary'] if args.focused_ordinary else []), input=json.dumps(cases), capture_output=True, encoding='utf-8', check=True)
    prompts = json.loads(rendered.stdout)
    if not cases or [c['id'] for c in cases] != [r['id'] for r in prompts]:
        raise ValueError('Missing or unmatched prompts')
    if any(not name.isascii() or not name.replace('-', '').isalnum() for name in (c['id'] for c in cases)) or len({c['id'].lower() for c in cases})!=len(cases):
        raise ValueError('Use unique alphanumeric case IDs with optional hyphens')
    arms = ['ordinary', 'studio']
    if args.baseline_dist:
        previous = subprocess.run(['node', str(HERE / 'session-render.mjs'), str(args.baseline_dist), '--pin-evidence', '--baseline'] + (['--focused-ordinary'] if args.focused_ordinary else []),
                                  input=json.dumps(cases), capture_output=True, encoding='utf-8', check=True)
        for current, old in zip(prompts, json.loads(previous.stdout), strict=True):
            if current['id'] != old['id'] or current['ordinary'] != old['ordinary']:
                raise ValueError('Baseline mismatch')
            current['baseline'] = old['studio']
        arms.insert(1, 'baseline')
    args.output.mkdir(parents=True, exist_ok=False)
    write(args.output / 'metadata.json', {'engine': digest(args.engine), 'model': digest(args.model), 'cases': digest(cases_path), 'runner': digest(Path(__file__)), 'adapter': digest(HERE / 'local_model.py'), 'renderer': digest(HERE / 'session-render.mjs'), 'modules': {name: digest(args.dist / name) for name in ('project-session.js', 'prompt-workflow.js')}, 'pin_evidence': args.pin_evidence, 'pins_only': args.pins_only, 'focused_ordinary': args.focused_ordinary, 'baseline_modules': {name: digest(args.baseline_dist / name) for name in ('project-session.js', 'prompt-workflow.js')} if args.baseline_dist else None, 'paid_api_calls': 0, 'human_effort': None, 'max_repairs': 1, 'model_settings': {'seed': 42, 'temperature': 0, 'threads': 4, 'context': 2048, 'predict': args.predict}})
    write(args.output / 'restoration.json', prompts)
    rows = []
    for i, (case, pair) in enumerate(zip(cases, prompts)):
        rules = [{'kind': 'json', 'name': 'exact verified deliverable', 'value': case['expected']}]
        offset = i % len(arms)
        for arm in arms[offset:] + arms[:offset]:
            original = pair[arm]
            prompt = original
            attempts = []
            for attempt in range(2):
                result = run_model(args, prompt, args.output / 'current-prompt.txt')
                checks = evaluate(result['answer'], rules, result['error'])
                result.update(prompt=prompt, accepted=all(checks.values()), checks=checks)
                attempts.append(result)
                if result['accepted'] or result['error'] or attempt == 1:
                    break
                prompt = repair_prompt(original, result['answer'], [name for name,passed in checks.items() if not passed], case['language'])
            row = {'id': case['id'], 'arm': arm, 'attempts': attempts}
            rows.append(row)
            write(args.output / f"{case['id']}-{arm}.json", row)
            print(case['id'], arm, attempts[0]['accepted'], attempts[-1]['accepted'], flush=True)
    summary = {}
    for arm in arms:
        group = [r for r in rows if r['arm'] == arm]
        attempts = [a for r in group for a in r['attempts']]
        accepted = sum(r['attempts'][-1]['accepted'] for r in group)
        counts = [(a['prompt_tokens'], a['generated_tokens_estimate']) for a in attempts]
        tokens = sum(x+y for x,y in counts) if all(x is not None and y is not None for x,y in counts) else None
        summary[arm] = {'cases': len(group), 'first': sum(r['attempts'][0]['accepted'] for r in group), 'final': accepted, 'repairs': len(attempts)-len(group), 'estimated_tokens': tokens, 'tokens_per_accepted': round(tokens/accepted, 1) if accepted and tokens is not None else None, 'seconds': round(sum(a['seconds'] for a in attempts), 2), 'errors': sum(bool(a['error']) for a in attempts)}
    write(args.output / 'summary.json', summary)
    private, share = args.output / 'private', args.output / 'share'
    private.mkdir(); share.mkdir()
    shuffled = list(rows); random.SystemRandom().shuffle(shuffled)
    write(private / 'key.json', {str(i): {'id': r['id'], 'arm': r['arm']} for i,r in enumerate(shuffled, 1)})
    write(share / 'review.json', [{'review_id': i, 'task': next(c for c in cases if c['id'] == r['id']), 'first_response': r['attempts'][0]['answer'], 'final_response': r['attempts'][-1]['answer'], 'first_accepted': None, 'final_accepted': None, 'review_notes': ''} for i,r in enumerate(shuffled, 1)])
    print(json.dumps(summary, indent=2), flush=True)


if __name__ == '__main__':
    main()

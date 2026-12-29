"""Replay the same initial AI response in generic retry and ASF product recovery arms."""
import argparse
import json
from pathlib import Path
import subprocess
from benchmark import evaluate, repair_prompt
from local_model import digest, run_model

HERE=Path(__file__).resolve().parent


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write(path, data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')


def render(cases,dist):
    process=subprocess.run(['node',str(HERE/'recovery-render.mjs'),str(dist)],input=json.dumps(cases),
                           capture_output=True,encoding='utf-8',check=True)
    return json.loads(process.stdout)


def measure(case,answer,error=None):
    checks=evaluate(answer,case['rules'],error)
    return {'checks':checks,'accepted':all(checks.values())}


def model_attempt(args,case,prompt):
    result=run_model(args,prompt,args.output/'current-prompt.txt')
    result.update(prompt=prompt,**measure(case,result['answer'],result['error']))
    return result


def token_total(attempts):
    if any(a['prompt_tokens'] is None or a['generated_tokens_estimate'] is None for a in attempts):
        return None
    return sum(a['prompt_tokens']+a['generated_tokens_estimate'] for a in attempts)


def summarize(rows):
    summary={'cases':len(rows),'initial_accepted':sum(r['first']['accepted'] for r in rows)}
    for arm in ('baseline','candidate'):
        group=[r[arm] for r in rows]
        attempts=[r['first'] for r in rows]+[r['retry'] for r in group if r.get('retry') is not None]
        accepted=sum(r['accepted'] for r in group)
        tokens=token_total(attempts)
        summary[arm]={'final_accepted':accepted,'model_retries':sum(r['action']=='model-retry' for r in group),
                      'wrapper_repairs':sum(r['action']=='wrapper' for r in group),
                      'draft_restorations':sum(r['action']=='exact-draft' for r in group),
                      'uncovered':sum(not row['first']['accepted'] and r['action']=='keep' for row,r in zip(rows,group)),
                      'first_pass_losses':sum(row['first']['accepted'] and not r['accepted'] for row,r in zip(rows,group)),
                      'actions_on_initial_pass':sum(row['first']['accepted'] and r['action']!='keep' for row,r in zip(rows,group)),
                      'estimated_tokens':tokens,'tokens_per_accepted':round(tokens/accepted,1) if tokens is not None and accepted else None}
    return summary


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for key in ('engine','model','dist','output'):
        parser.add_argument('--'+key,type=Path,required=True)
    parser.add_argument('--model-label',required=True)
    parser.add_argument('--chat-format',choices=('qwen3-no-think','qwen-chatml'),required=True)
    parser.add_argument('--mode',choices=('replay','holdout'),required=True)
    parser.add_argument('--prior-root',type=Path)
    args=parser.parse_args();args.predict=512;args.timeout=180
    args.engine=args.engine.resolve();args.model=args.model.resolve()
    case_path=HERE/('reliability-cases.json' if args.mode=='replay' else 'recovery-cases.json')
    cases=load(case_path)
    args.output.mkdir(parents=True,exist_ok=False)
    meta={'mode':args.mode,'model_label':args.model_label,'engine_sha256':digest(args.engine),'model_sha256':digest(args.model),
          'cases_sha256':digest(case_path),'validator_sha256':digest(args.dist/'result-validation.js'),
          'builder_sha256':{f:digest(args.dist/f) for f in ('prompt-workflow.js','idea-intake.js')},
          'runner_sha256':digest(Path(__file__)),'renderer_sha256':digest(HERE/'recovery-render.mjs'),
          'chat_format':args.chat_format,'temperature':0,'seed':42,'threads':4,'context':2048,'predict':512,
          'max_recovery_actions':1,'paid_api_calls':0}
    write(args.output/'metadata.json',meta);write(args.output/'cases.json',cases)
    rendered=render(cases,args.dist)
    rows=[]
    for case,preview in zip(cases,rendered):
        prior=None
        if args.mode=='replay':
            if args.prior_root is None:parser.error('--prior-root required for replay')
            folder=args.prior_root/f"{args.model_label}-{case['split']}"
            old_meta=load(folder/'metadata.json')
            for key in ('engine_sha256','model_sha256','cases_sha256','chat_format','temperature','seed','threads','context','predict'):
                if old_meta[key]!=meta[key]:raise ValueError(f'Prior metadata mismatch {key}')
            prior=load(folder/f"{case['id']}-candidate.json")['attempts']
            first=prior[0].copy()
            if first['prompt']!=preview['originalPrompt']:raise ValueError('Prior prompt differs from product build')
        else:
            first=model_attempt(args,case,preview['originalPrompt'])
        first.update(measure(case,first['answer'],first['error']))
        # Candidate receives no oracle labels or expected values.
        view=render([{**case,'answer':first['answer'],'originalPrompt':first['prompt']}],args.dist)[0]
        verdict=view['result'];baseline_retry=None;candidate_retry=None
        if prior and len(prior)>1:
            baseline_retry=prior[1].copy();baseline_retry.update(measure(case,baseline_retry['answer'],baseline_retry['error']))
        elif prior is None and not first['accepted'] and not first['error']:
            missing=[key for key,value in first['checks'].items() if not value]
            baseline_retry=model_attempt(args,case,repair_prompt(case['request'],first['answer'],missing,case['language']))
        baseline_final=baseline_retry or first
        baseline={'action':'model-retry' if baseline_retry else 'keep','answer':baseline_final['answer'],
                  'checks':baseline_final['checks'],'accepted':baseline_final['accepted'],'retry':baseline_retry}
        action='keep';candidate_answer=first['answer'];error=first['error']
        if not error and verdict.get('repaired') is not None:
            action=verdict['repairKind'];candidate_answer=verdict['repaired']
        elif not error and view.get('recoveryPrompt'):
            action='model-retry';candidate_retry=model_attempt(args,case,view['recoveryPrompt']);candidate_answer=candidate_retry['answer'];error=candidate_retry['error']
        candidate={'action':action,'answer':candidate_answer,'retry':candidate_retry,'validation':verdict,
                   'recoveryPrompt':view.get('recoveryPrompt'),**measure(case,candidate_answer,error)}
        row={'id':case['id'],'first':first,'baseline':baseline,'candidate':candidate}
        rows.append(row);write(args.output/f"{case['id']}.json",row)
        print(case['id'],'initial',first['accepted'],'baseline',baseline['accepted'],'candidate',candidate['accepted'],action,flush=True)
    result=summarize(rows);write(args.output/'summary.json',result);print(json.dumps(result,indent=2),flush=True)

if __name__=='__main__':main()

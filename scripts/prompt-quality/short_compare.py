"""Score paired arms on archived responses and frozen new responses. Product receives no rubric."""
import argparse
from pathlib import Path
from fact_run import models, here, digest, recovery


def sources(root, facts, prior, label, split):
    if split in ('new','confirmation'):
        directory=root/(label+'-confirmation' if split=='confirmation' else label)
        cases_path=here/('short-confirmation.json' if split=='confirmation' else 'short-cases.json')
        meta=recovery.load(directory/'metadata.json')
        if meta['case_hash']!=digest(cases_path):
            raise ValueError('Case hash differs from inference')
        for name,sha in meta['before'].items():
            if digest(root/'before'/name)!=sha:
                raise ValueError('Baseline build changed: '+name)
    elif split=='fresh':
        directory=facts/(label+'-fresh')
        cases_path=here/'fact-cases.json'
        meta=recovery.load(directory/'config.json')
    else:
        directory=prior/(label+'-'+split)
        cases_path=directory/'cases.json'
        meta=recovery.load(directory/'metadata.json')
    if any(meta.get(key)!=value for key,value in (('temperature',0),('seed',42))):
        raise ValueError('Sampling changed')
    frozen=recovery.load(prior/(label+'-holdout')/'metadata.json')
    if any(meta[key]!=frozen[key] for key in ('engine_sha256','model_sha256','chat_format')):
        raise ValueError('Model provenance changed')
    cases=recovery.load(cases_path)
    rows=[recovery.load(directory/(case['id']+'.json')) for case in cases]
    return cases,rows,directory


def score_group(args,label,split,archive):
    cases,rows,folder=sources(args.root,args.facts,args.prior,label,split)
    inputs=[dict(id=c['id'],request=c['request'],language=c['language'],answer=r['first']['answer'],
                 originalPrompt=r['first']['prompt']) for c,r in zip(cases,rows,strict=True)]
    before_views=recovery.render(inputs,args.root/'before')
    after_views=recovery.render(inputs,args.dist)
    paired=[]
    for case,row,old,new in zip(cases,rows,before_views,after_views,strict=True):
        key=case['id']
        if not key==old['id']==new['id']==row['id'] or row['first']['error']:
            raise ValueError((label,key,'missing or failed inference'))
        first=row['first']
        previous=row['candidate']
        if split not in ('new','confirmation'):
            record=archive[label,key]
            if record['raw']!=first['answer'] or record['source_hash']!=digest(folder/(key+'.json')):
                raise ValueError('Original response evidence differs')
            previous=record
        if previous['validation']!=old['result']:
            raise ValueError('Frozen validator differs from previous product: '+key)
        def apply(view):
            result=view['result']
            if 'repaired' in result:
                return result['repairKind'],result['repaired']
            if view.get('recoveryPrompt'):
                attempt=row['candidate'].get('retry')
                if not attempt or attempt['error'] or attempt['prompt']!=view['recoveryPrompt']:
                    raise ValueError('A changed retry requires a new inference: '+key)
                return 'model-retry',attempt['answer']
            return 'keep',first['answer']
        old_action,old_text=apply(old)
        if (old_action,old_text)!=(previous['action'],previous['answer']):
            raise ValueError('Baseline action mismatch: '+key)
        action,final=apply(new)
        results=[recovery.measure(case,text) for text in (first['answer'],old_text,final)]
        initial,baseline,accepted=[r['accepted'] for r in results]
        if initial!=first['accepted'] or baseline!=previous.get('final',previous.get('accepted')):
            raise ValueError('Reference scoring drift: '+key)
        paired.append(dict(model=label,id=key,split=split,initial=initial,previous=baseline,final=accepted,
            old_action=old_action,action=action,raw=first['answer'],before=old_text,answer=final,validation=new['result'],
            source_hash=digest(folder/(key+'.json')),scores=results))
    return paired


def stats(rows):
    return dict(total=len(rows),initial=sum(r['initial'] for r in rows),previous=sum(r['previous'] for r in rows),
        final=sum(r['final'] for r in rows),regressions=sum((r['initial'] or r['previous']) and not r['final'] for r in rows),
        previous_retries=sum(r['old_action']=='model-retry' for r in rows),new_retries=sum(r['action']=='model-retry' for r in rows),
        reconstruction=sum(r['action']=='source-facts' for r in rows),fences=sum(r['action']=='wrapper' for r in rows),
        changed_initial_pass=sum(r['initial'] and r['answer']!=r['raw'] for r in rows))


def main():
    p=argparse.ArgumentParser(description=__doc__)
    for name in ('root','prior','facts','dist','output'):
        p.add_argument('--'+name,type=Path,required=True)
    args=p.parse_args()
    archive={(r['model'],r['id']):r for r in recovery.load(args.facts/'final/details.json')}
    rows=[]
    for label in models:
        for split in ('replay','holdout','fresh','new','confirmation'):
            rows.extend(score_group(args,label,split,archive))
    if len(rows)!=87 or len({(r['model'],r['id']) for r in rows})!=87:raise ValueError('Incomplete paired evidence')
    summary={}
    for model in (*models,'all'):
        group=[r for r in rows if model=='all' or r['model']==model]
        summary[model]={
            'archived':stats([r for r in group if r['split'] not in ('new','confirmation')]),
            'new':stats([r for r in group if r['split']=='new']),
            'confirmation':stats([r for r in group if r['split']=='confirmation']),
            'fresh_total':stats([r for r in group if r['split'] in ('new','confirmation')])}
        print(model,summary[model])
    args.output.mkdir(parents=True,exist_ok=False)
    recovery.write(args.output/'comparison.json',rows)
    recovery.write(args.output/'summary.json',summary)
    recovery.write(args.output/'hashes.json',{name:digest(args.dist/name) for name in (
        'prompt-workflow.js','idea-intake.js','result-validation.js','source-facts.js','prompt-workbench.js')})
    if summary['all']['archived']['final']!=51 or stats(rows)['regressions']:
        raise ValueError('Regression or archived failure')
    if summary['all']['confirmation']['final']<summary['all']['confirmation']['previous']:
        raise ValueError('Loss on confirmation set')
    if summary['all']['new']['final']<=summary['all']['new']['previous']:raise ValueError('No paired improvement')

if __name__=='__main__':main()

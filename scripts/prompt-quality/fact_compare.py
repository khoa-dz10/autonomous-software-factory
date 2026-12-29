"""Paired evaluation of source-based validation vs the frozen previous recovery product.
Only the independent evaluator reads reference values. No model is re-scored using its own answer key.
"""
import argparse
import json
from pathlib import Path
from fact_run import models, recovery, digest, here


def compare(run_root, prior, dist, label, split):
    fresh=split=='fresh'
    folder=(run_root if fresh else prior)/f'{label}-{split}'
    meta=recovery.load(folder/('config.json' if fresh else 'metadata.json'))
    frozen=recovery.load(prior/f'{label}-holdout/metadata.json')
    for key in ('model_sha256','engine_sha256','chat_format','seed','temperature','context','predict','threads'):
        if meta[key]!=frozen[key]:raise ValueError(f'Model mismatch: {label}/{key}')
    for name,sha in meta['builder_sha256'].items():
        if digest(dist/name)!=sha:raise ValueError(f'Builder mismatch: {name}')
    if fresh and digest(run_root/'before/result-validation.js')!=meta['validator_sha256']:
        raise ValueError('Unverified previous validator')
    cases_path=here/'fact-cases.json' if fresh else folder/'cases.json'
    if fresh and digest(cases_path)!=meta['cases_sha256']:raise ValueError('Fresh cases changed')
    cases=recovery.load(cases_path)
    rows=[recovery.load(folder/(c['id']+'.json')) for c in cases]
    inputs=[dict(id=c['id'],request=c['request'],language=c['language'],answer=r['first']['answer'],
                 originalPrompt=r['first']['prompt']) for c,r in zip(cases,rows)]
    views=recovery.render(inputs,dist)
    output=[]
    for case,row,view in zip(cases,rows,views,strict=True):
        first=row['first']
        if first['error'] or case['id']!=view['id'] or row['id']!=case['id']:raise ValueError(case['id'])
        before=row['candidate']
        product=view['result']
        request_retry=view.get('recoveryPrompt')
        after=first['answer']
        action='keep'
        if 'repaired' in product:
            action=product['repairKind']
            after=product['repaired']
        elif request_retry:
            if not before.get('retry') or before['retry']['prompt']!=request_retry:
                raise ValueError('New prompt requires fresh paired inference: '+case['id'])
            action='model-retry'
            after=before['retry']['answer']
        if before.get('retry') and before['retry']['error']:raise ValueError('Prior retry failed')
        rates=[recovery.measure(case,value)['accepted'] for value in (first['answer'],before['answer'],after)]
        if rates[:2]!=[first['accepted'],before['accepted']]:raise ValueError('Independent scoring mismatch')
        output.append(dict(model=label,split=split,id=case['id'],source_hash=digest(folder/(case['id']+'.json')),
                           initial=rates[0],previous=rates[1],final=rates[2],old_action=before['action'],action=action,
                           answer=after,raw=first['answer'],validation=product))
    return output


def summarize(rows):
    return dict(cases=len(rows),initial=sum(r['initial'] for r in rows),previous=sum(r['previous'] for r in rows),
        final=sum(r['final'] for r in rows),losses=sum((r['initial'] or r['previous']) and not r['final'] for r in rows),
        retries_before=sum(r['old_action']=='model-retry' for r in rows),retries_after=sum(r['action']=='model-retry' for r in rows),
        fact_proposals=sum(r['action']=='source-facts' for r in rows),
        fact_gains=sum(r['action']=='source-facts' and r['final'] and not r['previous'] for r in rows),
        changes_on_pass=sum(r['initial'] and r['action']=='source-facts' for r in rows))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ('root','prior','dist','output'):
        parser.add_argument('--'+name,type=Path,required=True)
    args=parser.parse_args()
    allrows=[]
    for label in models:
        for split in ('replay','holdout','fresh'):
            allrows.extend(compare(args.root,args.prior,args.dist,label,split))
    summary={}
    for label in [*models,'all']:
        group=[r for r in allrows if label=='all' or r['model']==label]
        summary[label]={mode:summarize([r for r in group if (mode=='both' or (r['split']=='fresh')==(mode=='fresh'))])
                        for mode in ('archived','fresh','both')}
        print(label,summary[label]['both'])
    meta={name:digest(args.dist/name) for name in ('result-validation.js','source-facts.js','idea-intake.js','prompt-workflow.js')}
    args.output.mkdir(parents=True,exist_ok=False)
    recovery.write(args.output/'details.json',allrows)
    recovery.write(args.output/'summary.json',summary)
    recovery.write(args.output/'hashes.json',meta)
    if len(allrows)!=51 or summary['all']['both']['losses']:raise ValueError('Missing data or regression')
    for subset in ('archived','fresh'):
        numbers=summary['all'][subset]
        if numbers['final']<numbers['previous']+int(subset=='archived'):raise ValueError('Acceptance threshold missed')

if __name__=='__main__':main()

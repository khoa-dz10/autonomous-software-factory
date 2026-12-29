"""Freeze initial answers and previous recovery actions once. Measure current product on those same answers."""
import argparse
from pathlib import Path
from fact_run import models, recovery, digest, here

def run():
    p=argparse.ArgumentParser()
    for arg in ('root','prior','engine','models'):
        p.add_argument('--'+arg,type=Path,required=True)
    p.add_argument('--confirmation',action='store_true')
    args=p.parse_args()
    args.timeout=180
    args.predict=512
    cases_file=here/('short-confirmation.json' if args.confirmation else 'short-cases.json')
    cases=recovery.load(cases_file)
    dist=args.root/'before'
    prompts=recovery.render(cases,dist)
    for label,filename in models.items():
        args.model=args.models/filename
        prior=recovery.load(args.prior/(label+'-holdout')/'metadata.json')
        args.chat_format=prior['chat_format']
        if digest(args.engine)!=prior['engine_sha256'] or digest(args.model)!=prior['model_sha256']:
            raise ValueError('Changed engine or weights')
        args.output=args.root/(label+'-confirmation' if args.confirmation else label)
        args.output.mkdir(exist_ok=False)
        hashes={k:digest(dist/k) for k in ('result-validation.js','source-facts.js','idea-intake.js','prompt-workflow.js')}
        recovery.write(args.output/'metadata.json',dict(engine_sha256=prior['engine_sha256'],model_sha256=prior['model_sha256'],
            before=hashes,case_hash=digest(cases_file),runner=digest(Path(__file__)),chat_format=args.chat_format,
            seed=42,temperature=0,threads=4,context=2048,predict=512,paid_calls=0))
        for case,view in zip(cases,prompts,strict=True):
            initial=recovery.model_attempt(args,case,view['originalPrompt'])
            if initial['error']:raise RuntimeError(initial['error'])
            old=recovery.render([dict(id=case['id'],language=case['language'],request=case['request'],answer=initial['answer'])],dist)[0]
            action='keep'
            retry=None
            answer=initial['answer']
            if 'repaired' in old['result']:
                answer=old['result']['repaired']
                action=old['result']['repairKind']
            elif old.get('recoveryPrompt'):
                action='model-retry'
                retry=recovery.model_attempt(args,case,old['recoveryPrompt'])
                if retry['error']:raise RuntimeError(retry['error'])
                answer=retry['answer']
            previous=dict(action=action,answer=answer,retry=retry,validation=old['result'],**recovery.measure(case,answer))
            recovery.write(args.output/(case['id']+'.json'),dict(first=initial,candidate=previous,id=case['id']))
            print(label,case['id'],action,flush=True)

if __name__=='__main__':run()

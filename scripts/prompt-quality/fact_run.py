"""Generate first answers and the previous product recovery arm, with a frozen model and builder."""
import importlib.util
from pathlib import Path
import argparse
from local_model import digest
here=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('recovery',here/'recovery-benchmark.py')
recovery=importlib.util.module_from_spec(spec)
spec.loader.exec_module(recovery)
models={'qwen3':'qwen3-1.7b-ollama.gguf','qwen25-coder':'qwen2.5-coder-1.5b-instruct-q4_k_m.gguf','smollm2-360m':'smollm2-360m-instruct-q8_0.gguf'}
def main():
    parser=argparse.ArgumentParser()
    for name in ('root','prior','engine','models'):
        parser.add_argument('--'+name,type=Path,required=True)
    args=parser.parse_args()
    args.timeout=180
    args.predict=512
    cases=recovery.load(here/'fact-cases.json')
    dist=args.root/'before'
    prompts=recovery.render(cases,dist)
    for label,filename in models.items():
        args.output=args.root/(label+'-fresh')
        args.output.mkdir(exist_ok=False)
        args.model=args.models/filename
        old=recovery.load(args.prior/(label+'-holdout')/'metadata.json')
        args.chat_format=old['chat_format']
        assert digest(args.model)==old['model_sha256'] and digest(args.engine)==old['engine_sha256']
        recovery.write(args.output/'config.json',dict(old,mode='fresh',cases_sha256=digest(here/'fact-cases.json'),
            validator_sha256=digest(dist/'result-validation.js'),runner_sha256=digest(Path(__file__))))
        for case,view in zip(cases,prompts):
            first=recovery.model_attempt(args,case,view['originalPrompt'])
            assert not first['error']
            oldview=recovery.render([{**case,'answer':first['answer']}],dist)[0]
            result=oldview['result']
            retry=None
            action='keep'
            answer=first['answer']
            if 'repaired' in result:
                answer=result['repaired']
                action=result['repairKind']
            elif oldview.get('recoveryPrompt'):
                action='model-retry'
                retry=recovery.model_attempt(args,case,oldview['recoveryPrompt'])
                assert not retry['error']
                answer=retry['answer']
            prior=dict(answer=answer,action=action,retry=retry,validation=result,**recovery.measure(case,answer))
            recovery.write(args.output/(case['id']+'.json'),dict(id=case['id'],first=first,candidate=prior))
            print(label,case['id'],first['accepted'],prior['accepted'],flush=True)
if __name__=='__main__':main()

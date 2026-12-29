"""Verify recovery evidence against the current product build and independent rubric."""
import argparse
import importlib.util
import json
from pathlib import Path
from benchmark import evaluate
from local_model import digest

HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('recovery_benchmark',HERE/'recovery-benchmark.py')
benchmark=importlib.util.module_from_spec(spec);spec.loader.exec_module(benchmark)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--evidence',type=Path,required=True)
    parser.add_argument('--dist',type=Path,required=True)
    args=parser.parse_args();count=0;run_count=0;hashes=set()
    for folder in sorted(args.evidence.iterdir()):
        if not folder.is_dir() or not (folder/'summary.json').exists():continue
        meta=benchmark.load(folder/'metadata.json');hashes.add(meta['validator_sha256']);run_count+=1
        cases=benchmark.load(folder/'cases.json');rows=[benchmark.load(folder/f"{c['id']}.json") for c in cases]
        rendered=benchmark.render([{**case,'answer':row['first']['answer'],'originalPrompt':row['first']['prompt']} for case,row in zip(cases,rows)],args.dist)
        for case,row,view in zip(cases,rows,rendered):
            assert view['result']==row['candidate']['validation'],(folder.name,case['id'],'validation')
            assert view.get('recoveryPrompt')==row['candidate']['recoveryPrompt'],(folder.name,case['id'],'recovery prompt')
            candidate=row['candidate'];action=candidate['action']
            if action in ('wrapper','exact-draft'):
                assert candidate['answer']==view['result']['repaired']
                assert action==view['result']['repairKind']
                if action=='exact-draft':assert candidate['answer']==view['result']['exactDraft']
            elif action=='model-retry':assert candidate['retry']['prompt']==view['recoveryPrompt']
            else:assert candidate['answer']==row['first']['answer']
            for arm in ('baseline','candidate'):
                result=row[arm];error=result['retry']['error'] if result.get('retry') else (row['first']['error'] if action=='keep' else None)
                checks=evaluate(result['answer'],case['rules'],error)
                assert checks==result['checks'] and all(checks.values())==result['accepted']
            count+=1
        assert benchmark.summarize(rows)==benchmark.load(folder/'summary.json'),folder.name
    evidence={'runs':run_count,'cases':count,'validator_hashes_in_runs':sorted(hashes),
              'final_validator_sha256':digest(args.dist/'result-validation.js'),'all_diagnostics_and_prompts_match':True}
    assert run_count==6 and count==39,evidence
    benchmark.write(args.evidence/'final-evidence-parity.json',evidence)
    print(json.dumps(evidence,indent=2))

if __name__=='__main__':main()

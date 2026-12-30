"""Replay exact structured outputs using the masked pack without consulting arm labels until after scoring."""
import argparse
import json
from pathlib import Path


def unique(pairs):
    if len(pairs)!=len(dict(pairs)):
        raise ValueError('duplicate field')
    return dict(pairs)


def compare(answer,expected):
    try:
        obj=json.loads(answer,object_pairs_hook=unique)
    except (ValueError,RecursionError):
        return False,0
    if type(obj) is not dict:
        return False,0
    fields=sum(type(obj.get(key)) is type(value) and obj[key]==value for key,value in expected.items())
    return fields==len(expected) and len(obj)==len(expected),fields


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('trial',type=Path)
    parser.add_argument('cases',type=Path)
    args=parser.parse_args()
    trial=args.trial
    references={r['id']:r['expected'] for r in read(args.cases)}
    reviews=read(trial/'share/review.json')
    grades={}
    for r in reviews:
        item=r['task']['id']
        first,_=compare(r['first_response'],references[item])
        last,fields=compare(r['final_response'],references[item])
        key=str(r['review_id'])
        if key in grades:
            raise ValueError('Duplicate masked ID')
        grades[key]=(item,first,last,fields,r['first_response'],r['final_response'])
    keyfile=read(trial/'private/key.json')
    if set(keyfile)!=set(grades):
        raise ValueError('Review key mismatch')
    rows={}
    for key,(item,first,last,fields,initial,final) in grades.items():
        binding=keyfile[key]
        arm=binding['arm']
        if binding['id']!=item or (arm,item) in rows:
            raise ValueError('Duplicate or mismatched binding')
        attempts=read(trial/f'{item}-{arm}.json')['attempts']
        if initial!=attempts[0]['answer'] or final!=attempts[-1]['answer']:
            raise ValueError('Raw answer mismatch')
        if not 1<=len(attempts)<=2 or any(a['error'] for a in attempts):
            raise ValueError('Inference error or retry limit exceeded')
        if first!=attempts[0]['accepted'] or last!=attempts[-1]['accepted']:
            raise ValueError('Disagreement with primary checks')
        total=sum(a['sampler_tokens'] for a in attempts)
        rows[arm,item]=(first,last,fields,total,len(attempts)-1,attempts[0]['prompt_tokens'])
    summary=read(trial/'summary.json')
    if len(rows)!=len(references)*len(summary):
        raise ValueError('Incomplete trial')
    for arm in summary:
        group=[row for (branch,item),row in rows.items() if branch==arm]
        tokens=sum(r[3] for r in group)
        passed=sum(r[1] for r in group)
        if tokens!=summary[arm]['estimated_tokens'] or passed!=summary[arm]['final']:
            raise ValueError('Mismatched totals')
        print(arm,len(group),'first',sum(r[0] for r in group),'accepted',passed,'fields',sum(r[2] for r in group),
              'tokens',tokens,'repairs',sum(r[4] for r in group),'initial input',sum(r[5] for r in group))
    print('Masked deterministic verification PASS. Human review pending.')


if __name__=='__main__':
    main()

"""Deterministic typed-order and post-constraint controls outside model scores."""
from argparse import ArgumentParser
from pathlib import Path
from fact_run import recovery,digest


def main():
    p=ArgumentParser(description=__doc__)
    p.add_argument('--dist',type=Path,required=True)
    p.add_argument('--output',type=Path,required=True)
    args=p.parse_args()
    rows=[]
    expected=[]
    def add(request,language,answer,outcome,reference=None):
        rows.append(dict(id=str(len(rows)),language=language,request=request,answer=answer))
        expected.append((outcome,reference))
    for n in range(1,31):
        values=[n,0,-n,n]
        request=f'Return only raw JSON array. Use the numbers {n}, 0, -{n}, {n} in that order. No Markdown.'
        add(request,'en',str(values),'valid')
        add(request,'en',str(values[:-1]),'array',values)
        add(request,'en',str(values[::-1]),'array',values)
        add(request,'en',f'["{n}",0,-{n},{n}]','array',values)
        add(request+' Remove duplicates.','en','[2]','abstain')
        item=f'bộ bút mẫu X{n}'
        post=f'Viết bài đăng giới thiệu {item} dành cho sinh viên. Tối đa 16 từ. Kết thúc bằng một câu hỏi. Không thêm giá hoặc khuyến mãi.'
        add(post,'vi',f'Bạn thích {item} cho sinh viên chứ?','valid')
        add(post,'vi','Bạn muốn nhận ưu đãi?', 'post',item)
        add(post,'vi',f'{item} cho sinh viên giá {n}k?', 'post',item)
        add(post,'vi',f'Bạn thích {item} cho sinh viên không.', 'post',item)
        add(post.replace('16 từ','2 từ'),'vi','Chờ xác nhận.','abstain')
    views=recovery.render(rows,args.dist)
    counts=dict(valid=0,array=0,post=0,abstain=0)
    for row,view,(mode,ref) in zip(rows,views,expected,strict=True):
        checks=view['result']['checks']
        fixed=view['result'].get('repaired')
        if mode=='abstain':
            assert fixed is None and not any(c['id'] in ('array-facts','post-facts') for c in checks),row
        elif mode=='valid':
            assert fixed is None and checks and all(c['passed'] for c in checks),row
        else:
            assert fixed and view['result']['repairKind']=='source-facts',row
            if mode=='array':
                import json
                actual=json.loads(fixed)
                assert actual==ref and all(type(v) is int for v in actual)
            else:
                assert ref in fixed and 'sinh viên' in fixed and len(fixed.split())<=16 and fixed.endswith('?')
                assert all(term not in fixed.lower() for term in ('giá','ưu đãi','khuyến mãi'))
        counts[mode]+=1
    if sum(counts.values())!=300:raise ValueError('Incomplete control run')
    recovery.write(args.output,dict(controls=counts,runner_sha256=digest(Path(__file__))))
    print('Paired mutation and guard tests PASS',counts)

if __name__=='__main__':main()

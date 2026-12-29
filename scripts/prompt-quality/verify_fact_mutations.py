"""Independent mutation and abstention checks for three supported output contracts."""
import argparse
import csv
from datetime import datetime, timedelta
from io import StringIO
import json
from pathlib import Path
from fact_run import recovery, digest


def generate():
    for n in range(1,21):
        fields={'serial':f'AbX-{n:04d}', 'active':n%2==1, 'pages':n*17}
        truth=json.dumps(fields,ensure_ascii=False)
        wrong_id=json.dumps({**fields,'serial':fields['serial'].upper()})
        wrong_type=json.dumps({**fields,'active':int(fields['active'])})
        wrong_amount=json.dumps({**fields,'pages':fields['pages']+1})
        yield ('json','Chỉ xuất JSON. Các trường: serial="'+fields['serial']+'"; active='+str(fields['active']).lower()+
               '; pages='+str(fields['pages'])+'.',truth,[wrong_id,wrong_type,wrong_amount],fields)
        values=[['ten','sl'],['Khu A',str(n)],['Khu B',str(n+1)],['Khu C',str(n+2)]]
        table='\n'.join(','.join(row) for row in values)
        bad=[table.replace('Khu B','khu B'),table.rsplit('\n',1)[0],
             '\n'.join([table.splitlines()[i] for i in (0,3,2,1)])]
        yield ('csv',f'Chỉ trả CSV. Tiêu đề: ten,sl. Các dòng theo thứ tự: Khu A: {n}, Khu B: {n+1}, Khu C: {n+2}.',table,bad,values)
        start=datetime(2020,1,1,7+n%10,50)
        end=start+timedelta(minutes=40)
        names=['chạy','ghi chép','tập đọc']
        durations=[n,30-n,10]
        request=f'Lập lịch thực hành {start:%H:%M} đến {end:%H:%M}, '+', '.join(f'{a} {d} phút' for a,d in zip(names,durations))
        request+='. Mỗi hoạt động một dòng, ghi khoảng giờ HH:MM rồi tên hoạt động. Chỉ có 3 dòng.'
        lines=[]
        for label,duration in zip(names,durations):
            stop=start+timedelta(minutes=duration)
            lines.append(f'{start:%H:%M}–{stop:%H:%M} {label}')
            start=stop
        schedule='\n'.join(lines)
        yield ('schedule',request,schedule,[schedule.replace('ghi chép',''),schedule.replace('tập đọc','chạy'),schedule.replace('–','–00:',1)],schedule)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist',type=Path,required=True)
    parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args()
    counter={'valid':0,'corrupt':0,'abstain':0}
    data=[];truths=[]
    for name,request,valid,corrupt,reference in generate():
        for kind,answer in [('valid',valid),*[('corrupt',c) for c in corrupt],('abstain',corrupt[0])]:
            idea=request if kind!='abstain' else request+' Thay đổi các số liệu theo tài liệu mới.'
            data.append(dict(id=str(len(data)),request=idea,answer=answer,language='vi'))
            truths.append((kind,name,reference))
    views=recovery.render(data,args.dist)
    for case,view,(kind,name,truth) in zip(data,views,truths,strict=True):
        checks=view['result']['checks']
        failed=[c['id'] for c in checks if not c['passed']]
        supported=any(c['id']==name+'-facts' for c in checks)
        candidate=view['result'].get('repaired')
        if kind=='valid':
            assert supported and not failed and candidate is None,case
        elif kind=='abstain':
            assert not supported and candidate is None,case
        else:
            assert name+'-facts' in failed and candidate is not None,case
            if name=='json':
                actual=json.loads(candidate)
                assert actual==truth and all(type(actual[k]) is type(v) for k,v in truth.items())
            elif name=='csv':
                assert list(csv.reader(StringIO(candidate),strict=True))==truth
            else:assert candidate==truth
        counter[kind]+=1
    assert counter=={'valid':60,'corrupt':180,'abstain':60}
    recovery.write(args.output,dict(passed=counter,source_sha256=digest(Path(__file__)),checks=len(views)))
    print('Mutation controls PASS',counter)


if __name__=='__main__':main()

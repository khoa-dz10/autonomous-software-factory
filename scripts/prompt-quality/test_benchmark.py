import json
from pathlib import Path
import unittest
from benchmark import check_rule, evaluate, summarize

class CriteriaTest(unittest.TestCase):
    def test_json_rejects_fences_extra_keys_duplicates_and_wrong_types(self):
        rule={'kind':'json','value':{'valid':18,'reproducible':True}}
        self.assertTrue(check_rule('{"reproducible": true, "valid":18}',rule))
        for invalid in ('```json\n{"valid":18,"reproducible":true}\n```','{"valid":18,"reproducible":1}',
                        '{"valid":18.0,"reproducible":true}','{"valid":18,"valid":18,"reproducible":true}',
                        '{"valid":18,"reproducible":true,"extra":1}'):
            self.assertFalse(check_rule(invalid,rule),invalid)
    def test_csv_shape_and_order(self):
        rule={'kind':'csv','value':[['item','quantity'],['Pen','7']]}
        self.assertTrue(check_rule('item,quantity\nPen,7',rule))
        self.assertFalse(check_rule('item,quantity\nPen,7\nOther,3',rule))
        self.assertFalse(check_rule('```csv\nitem,quantity\nPen,7\n```',rule))
    def test_blank_or_error_never_passes(self):
        rule={'name':'length','kind':'words','value':10}
        self.assertFalse(evaluate('',[rule])['length'])
        self.assertFalse(evaluate('example',[rule],'timeout')['length'])
    def test_development_false_positives_are_rejected(self):
        cases={case['id']:case for case in json.loads(Path(__file__).with_name('cases.json').read_text(encoding='utf-8'))}
        stock=cases['dev-stock']['rules']
        wrong_stock='36 - 14 = 22\nĐơn có thiếu 2 ly không? Không, còn đủ 32 ly.'
        self.assertFalse(evaluate(wrong_stock,stock)['Kết luận thiếu 2 ly'])
        message=cases['dev-message']['rules']
        wrong_message='16h ngày 18/7, gửi ảnh. Khách thích tông màu ấm hay lạnh? ?'
        self.assertFalse(all(evaluate(wrong_message,message).values()))
        good_message='Bạn nhận ảnh lúc 16h ngày 18/7 nhé. Bạn thích tông màu ấm hay lạnh?'
        self.assertTrue(all(evaluate(good_message,message).values()))
    def test_tokens_include_unsuccessful_attempts(self):
        def attempt(passed,tokens):return {'accepted':passed,'prompt_tokens':tokens,'generated_tokens_estimate':0,'seconds':1,'error':None,'checks':{'a':passed}}
        rows=[{'arm':'current','attempts':[attempt(False,10),attempt(True,20)]},{'arm':'current','attempts':[attempt(False,30)]}]
        data=summarize(rows)['current']
        self.assertEqual((data['first'],data['final'],data['repairs'],data['tokens_per_accepted']),(0,1,1,60))

if __name__=='__main__':unittest.main()

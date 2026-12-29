import importlib.util
from pathlib import Path
import unittest

spec=importlib.util.spec_from_file_location('recovery_benchmark',Path(__file__).with_name('recovery-benchmark.py'))
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)

class RecoveryMetricsTest(unittest.TestCase):
    def test_shared_first_attempt_and_local_repair_no_extra_tokens(self):
        first={'accepted':False,'prompt_tokens':10,'generated_tokens_estimate':5}
        retry={'accepted':False,'prompt_tokens':20,'generated_tokens_estimate':7}
        rows=[{'first':first,'baseline':{'accepted':False,'action':'model-retry','retry':retry},
               'candidate':{'accepted':True,'action':'wrapper','retry':None}}]
        report=module.summarize(rows)
        self.assertEqual(report['baseline']['estimated_tokens'],42)
        self.assertEqual(report['candidate']['estimated_tokens'],15)
        self.assertEqual(report['candidate']['tokens_per_accepted'],15)
        self.assertEqual(report['candidate']['model_retries'],0)
        self.assertEqual(report['candidate']['wrapper_repairs'],1)
    def test_uncovered_and_first_pass_loss_are_visible(self):
        good={'accepted':True,'prompt_tokens':4,'generated_tokens_estimate':3}
        bad={'accepted':False,'prompt_tokens':2,'generated_tokens_estimate':1}
        rows=[{'first':good,'baseline':{'accepted':True,'action':'keep','retry':None},
               'candidate':{'accepted':False,'action':'exact-draft','retry':None}},
              {'first':bad,'baseline':{'accepted':False,'action':'keep','retry':None},
               'candidate':{'accepted':False,'action':'keep','retry':None}}]
        summary=module.summarize(rows)['candidate']
        self.assertEqual(summary['uncovered'],1)
        self.assertEqual(summary['first_pass_losses'],1)
        self.assertEqual(summary['actions_on_initial_pass'],1)
        self.assertIsNone(summary['tokens_per_accepted'])

if __name__=='__main__':unittest.main()

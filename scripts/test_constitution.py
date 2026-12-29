import shutil
import tempfile
import unittest
from pathlib import Path

from alignment_gate import check
from check_scope import validate_changes
from verify_constitution import verify

ROOT = Path(__file__).resolve().parents[1]

class ConstitutionTests(unittest.TestCase):
    def test_valid(self):
        self.assertTrue(verify(ROOT))

    def test_tampering(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            context = root / "Context"
            context.mkdir()
            for name in ("PRODUCT_CONSTITUTION.md", "constitution.lock.json"):
                shutil.copyfile(ROOT / "Context" / name, context / name)
            with (context / "PRODUCT_CONSTITUTION.md").open("ab") as file:
                file.write(b"tampered")
            with self.assertRaises(ValueError):
                verify(root)

    def test_task_gate(self):
        task = {"id": "T1", "mission_benefit": "prompt validation", "scope": "validator",
                    "acceptance": "test passes", "classification": "CORE", "workstreams": ["prompt"]}
        self.assertTrue(check(task))
        for category in ("OPTIONAL", "OUT_OF_SCOPE", "UNKNOWN"):
            with self.assertRaises(ValueError):
                check(dict(task, classification=category))
        for key in ("id", "mission_benefit", "scope", "acceptance"):
            with self.assertRaises(ValueError):
                check(dict(task, **{key: ""}))

    def test_pr_scope(self):
        task = "Context/Tasks/ASF-PROMPT-002.json"
        self.assertEqual(validate_changes(["frontend/main.ts", task], [task]), task)
        for added in ([], [task, "Context/Tasks/T2.json"], ["Context/Tasks/nested/T.json"]):
            with self.subTest(added=added), self.assertRaises(ValueError):
                validate_changes([task], added)
        for path in ("src-tauri/src/cloud_budget.rs", "src-tauri/src/engine/releases.rs",
                     "scripts/asf_sandbox.py"):
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, "Frozen legacy"):
                validate_changes([task, path], [task])

    def test_freeze(self):
        task = {"id": "T1", "classification": "CORE", "workstreams": ["prompt"],
                    "mission_benefit": "Validate prompts", "scope": "Prompt validation", "acceptance": "Tests pass"}
        self.assertTrue(check(task))
        for streams in (None, [], "prompt", ["alignment"], ["prompt", "engine"], [{}]):
            with self.subTest(streams=streams), self.assertRaises(ValueError):
                check(dict(task, workstreams=streams))
        support = dict(task, classification="ENABLER", workstreams=["security"], supports="context")
        with self.assertRaises(ValueError):
            check(dict(support, supports="engine"))
        self.assertTrue(check(support))
        for scope in ("M44", "mở rộng hạch toán", "Code generation", "ASF-Engine",
                      "thêm sandbox", "Acceptance cases", "Release gate", "rollback", "multi-agent"):
            for candidate in (task, support):
                with self.subTest(scope=scope, kind=candidate["classification"]), self.assertRaisesRegex(
                    ValueError, "frozen direction"
                ):
                    check(dict(candidate, scope="Validate prompts + " + scope))

if __name__ == "__main__":
    unittest.main()

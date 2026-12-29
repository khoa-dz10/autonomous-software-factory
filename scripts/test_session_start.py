"""Exercise focused session startup without changing the checkout."""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class SessionStartTests(unittest.TestCase):
    def run_start(self, task):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "task.json"
            path.write_text(json.dumps(task), encoding="utf-8")
            return subprocess.run(
                [sys.executable, str(ROOT / "scripts/context_sync.py"), "start", "--task", str(path)],
                cwd=ROOT, capture_output=True, text=True, encoding="utf-8", check=False,
            )

    def test_valid_task_loads_focused_context(self):
        result = self.run_start({"id": "T1", "classification": "CORE", "mission_benefit": "Validate prompts",
                                     "scope": "Prompt validation", "workstreams": ["prompt"], "acceptance": "Validation tests pass"})
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("PRODUCT_CONSTITUTION.md", result.stdout)
        self.assertNotIn("Tracked source inventory", result.stdout)

    def test_frozen_scope_blocked_at_both_entry_points(self):
        task = {"id": "T4", "classification": "CORE", "workstreams": ["prompt"],
                    "mission_benefit": "Validate prompts", "scope": "Prompt preview and M44",
                    "acceptance": "Tests pass"}
        result = self.run_start(task)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("frozen direction", result.stderr)
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "task.json"
            path.write_text(json.dumps(task), encoding="utf-8")
            result = BootstrapTests().run_bootstrap("--task", str(path))
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("frozen direction", result.stderr)

    def test_out_of_scope_is_blocked(self):
        result = self.run_start({"id": "T2", "classification": "OUT_OF_SCOPE", "mission_benefit": "None",
                                     "scope": "Unrelated", "acceptance": "None"})
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Task blocked", result.stderr)

    def test_missing_acceptance_is_blocked(self):
        result = self.run_start({"id": "T3", "classification": "CORE", "mission_benefit": "Validate", "scope": "Prompt"})
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("acceptance", result.stderr)


class BootstrapTests(unittest.TestCase):
    def run_bootstrap(self, *args, root=ROOT):
        return subprocess.run(
            [sys.executable, str(root / "scripts/context_sync.py"), "bootstrap", *args],
            cwd=root, capture_output=True, text=True, encoding="utf-8", check=False,
        )

    def test_bootstrap_readonly_and_short(self):
        snapshot = ROOT / "Context/CURRENT_STATE.json"
        before = snapshot.read_bytes() if snapshot.exists() else None
        result = self.run_bootstrap()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("Constitution verified", result.stdout)
        self.assertIn("no execution authorization", result.stdout)
        self.assertNotIn("Tracked source inventory", result.stdout)
        self.assertLess(len(result.stdout.encode("utf-8")), 10000)
        self.assertEqual(snapshot.read_bytes() if snapshot.exists() else None, before)

    def test_bootstrap_blocks_missing_explicit_task(self):
        with tempfile.TemporaryDirectory() as directory:
            result = self.run_bootstrap("--task", str(Path(directory) / "missing.json"))
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("Task blocked", result.stderr)

    def test_bootstrap_blocks_wrong_scope(self):
        with tempfile.TemporaryDirectory() as directory:
            task = Path(directory) / "task.json"
            task.write_text(json.dumps({"id": "T", "classification": "OUT_OF_SCOPE",
                "mission_benefit": "none", "scope": "unrelated", "acceptance": "none"}), encoding="utf-8")
            result = self.run_bootstrap("--task", str(task))
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("Task blocked", result.stderr)

    def test_bootstrap_tampered_constitution_fails_before_context(self):
        import shutil
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "Context").mkdir()
            (root / "scripts").mkdir()
            for name in ("context_sync.py", "alignment_gate.py", "verify_constitution.py"):
                shutil.copyfile(ROOT / "scripts" / name, root / "scripts" / name)
            for name in ("PRODUCT_CONSTITUTION.md", "constitution.lock.json"):
                shutil.copyfile(ROOT / "Context" / name, root / "Context" / name)
            with (root / "Context/PRODUCT_CONSTITUTION.md").open("ab") as file:
                file.write(b"tampered")
            result = self.run_bootstrap(root=root)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("hash mismatch", result.stderr)
            self.assertNotIn("Latest recorded session", result.stdout)


if __name__ == "__main__":
    unittest.main()

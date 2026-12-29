"""Check the proposed Git tree against the base branch's ASF policy."""
import json
import re
import subprocess
import sys
from pathlib import Path

from alignment_gate import check

FROZEN_FILES = {
    "src-tauri/src/engine.rs", "src-tauri/src/engine/releases.rs",
    "src-tauri/src/engine/releases/acceptance.rs", "src-tauri/src/cloud_budget.rs",
    "scripts/asf_calculator.py", "scripts/asf_profiles.py", "scripts/asf_report.py",
    "scripts/asf_sandbox.py",
}


def validate_changes(paths, added):
    blocked = FROZEN_FILES.intersection(paths)
    if blocked:
        raise ValueError("Frozen legacy files: " + ", ".join(sorted(blocked)))
    tasks = [name for name in added if re.fullmatch(r"Context/Tasks/[A-Za-z0-9_-]+\.json", name)]
    if len(tasks) != 1:
        raise ValueError("Provide one new Context/Tasks/<id>.json for this PR")
    return tasks[0]


def check_diff(base):
    def changed(*flags):
        output = subprocess.check_output([
            "git", "diff", "--name-only", "-z", "--no-renames", *flags, base, "HEAD", "--",
        ])
        return output.decode("utf-8").rstrip("\0").split("\0")

    path = validate_changes(changed(), changed("--diff-filter=A"))
    task = json.loads(subprocess.check_output(["git", "show", "HEAD:" + path]))
    check(task)
    if task["id"] != Path(path).stem:
        raise ValueError("Task id must match its filename")
    print("ASF scope passed:", path, task["workstreams"])


if __name__ == "__main__":
    try:
        check_diff(sys.argv[1])
    except (ValueError, TypeError, subprocess.CalledProcessError) as exc:
        raise SystemExit(f"Task blocked: {exc}") from exc

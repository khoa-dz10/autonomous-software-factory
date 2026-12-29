"""Restrict new ASF work to approved directions. Review intent separately."""
import argparse
import json
import re
import unicodedata
from pathlib import Path

from verify_constitution import verify

CORE = {"brief", "research", "planning", "prompt", "context", "evaluation", "benchmark"}
ENABLERS = {"alignment", "accessibility", "security", "cost-control", "ai-adapter"}

# Catch explicit legacy development even when the declared workstream is valid.
# Review ambiguous descriptions manually before resubmitting a narrower scope.
FROZEN = {
    "cloud accounting": r"\bm44\b|hạch toán|cloud (ledger|accounting)|lịch sử (chi phí|giao dịch) cloud",
    "code factory": r"\b(engine|sandbox|ide|appcontainer)\b|sinh (mã|code)|code[ -]?gen(eration)?\b|generate code|tự sửa (mã|code)|csv report|calculator profile",
    "artifact QA": r"acceptance cases?|release gate|suite results?|qualification|ca nghiệm thu phần mềm|kiểm thử phần mềm tự động",
    "artifact release": r"\b(publish|rollback|auto[ -]?(build|deploy))\b|tự động (build|phát hành|triển khai)|build pipeline|quy trình phát hành",
    "agent infrastructure": r"multi[ -]?agent|đa tác nhân|điều phối nhiều (ai|agent)",
}

def check(task):
    if not isinstance(task, dict):
        raise TypeError("Expected a task object")
    for key in ("id", "mission_benefit", "scope", "acceptance"):
        if not isinstance(task.get(key), str) or not task[key].strip():
            raise ValueError(f"Missing or empty {key}")
    category = task.get("classification")
    if category not in ("CORE", "ENABLER"):
        raise ValueError("Task blocked: only CORE/ENABLER eligible")
    streams = task.get("workstreams")
    allowed = CORE if category == "CORE" else ENABLERS
    if not isinstance(streams, list) or not streams or any(
        not isinstance(item, str) or item not in allowed for item in streams
    ):
        raise ValueError(f"Task blocked: declare workstreams within {sorted(allowed)}")
    if category == "ENABLER" and (
        not isinstance(task.get("supports"), str) or task["supports"] not in CORE
    ):
        raise ValueError("Task blocked: specify the CORE workstream this enabler supports")
    fields = ("id", "mission_benefit", "scope", "acceptance", "remaining")
    description = " ".join(task.get(key, "") for key in fields)
    normalized = unicodedata.normalize("NFKC", description).casefold()
    for direction, pattern in FROZEN.items():
        if re.search(pattern, normalized):
            raise ValueError(f"Task blocked: frozen direction ({direction})")
    return True

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("task", type=Path)
    args = parser.parse_args()
    try:
        verify(Path(__file__).resolve().parents[1])
        check(json.loads(args.task.read_text(encoding="utf-8-sig")))
        print("Direction gate passed; semantic review still required")
    except (OSError, ValueError, TypeError, AttributeError, KeyError) as exc:
        raise SystemExit(f"Blocked: {exc}")

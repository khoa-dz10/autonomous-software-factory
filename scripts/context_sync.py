"""Account-independent ASF context snapshots and development session handoff."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import uuid
from datetime import UTC, datetime
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
CONTEXT = REPO / "Context"
ROOT = REPO.parent.parent if REPO.parent.name == "Projects" else REPO
REQUIRED = ("PROJECT_CONTEXT.md", "ARCHITECTURE.md", "FEATURE_REGISTRY.md",
            "ROADMAP.md", "DECISIONS.md", "HANDOFF.md", "README.md")
MANAGED = {"Context", "AGENTS.md", "scripts/context_sync.py", "scripts/install_context_refresh.ps1"}


def git(*args):
    result = subprocess.run(["git", "-C", str(REPO), *args], capture_output=True,
                            check=True, timeout=45)
    return result.stdout.decode("utf-8", errors="replace").rstrip("\r\n")


def atomic(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temp = tempfile.mkstemp(prefix=".context-", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as handle:
            handle.write(content)
        os.replace(temp, path)
    finally:
        if os.path.exists(temp):
            os.unlink(temp)


def utc():
    return datetime.now(UTC).isoformat(timespec="seconds")


def artifact_files():
    docs = ROOT / "Documentation"
    if not docs.is_dir():
        docs = CONTEXT / "Milestones"
    return sorted(docs.glob("ASF-M*.md"), key=lambda p: (
        int(re.search(r"ASF-M(\d+)", p.name).group(1)), p.name))


def classify(path):
    return any(path == name or path.startswith(name + "/") for name in MANAGED)


def observations():
    files = artifact_files()
    plans = [int(re.search(r"ASF-M(\d+)", p.name).group(1))
             for p in files if p.name.endswith("-PLAN.md")]
    checkpoints = [int(re.search(r"ASF-M(\d+)", p.name).group(1))
                   for p in files if p.name.endswith("-CHECKPOINT.md")]
    current = max(plans, default=None)
    status = git("status", "--porcelain=v1", "--untracked-files=normal").splitlines()
    changes = [line for line in status if not classify(line[3:].strip('"'))]
    tracked = git("diff", "--no-ext-diff", "HEAD", "--", ".", ":(exclude)Context",
                  ":(exclude)AGENTS.md", ":(exclude)scripts/context_sync.py")
    versions = json.loads((REPO / "src-tauri/tauri.conf.json").read_text(encoding="utf-8-sig"))
    qa = ROOT / "Testing" / f"ASF-M{current}"
    logs = sorted(p.name for p in qa.glob("*.log")) if current else []
    evidence = []
    if current:
        for path in sorted(qa.glob("*")):
            if path.is_file() and path.suffix in (".log", ".json", ".md", ".txt"):
                evidence.append({"name": path.name, "bytes": path.stat().st_size,
                                 "sha256": hashlib.sha256(path.read_bytes()).hexdigest()})
    manifests = []
    if (ROOT / "Releases").is_dir():
        manifests = sorted(str(p.relative_to(ROOT)).replace("\\", "/")
                           for p in (ROOT / "Releases").glob("ASF-M*/*/release-manifest.json"))
    commits = git("log", "-5", "--format=%h %s").splitlines()
    docs_digest = hashlib.sha256()
    for path in files:
        docs_digest.update(path.name.encode())
        docs_digest.update(path.read_bytes())
    return {
        "branch": git("branch", "--show-current") or "(detached HEAD)",
        "head": git("rev-parse", "HEAD"),
        "version": versions.get("version"),
        "changes": changes,
        "tracked_diff_sha256": hashlib.sha256(tracked.encode()).hexdigest(),
        "recent_commits": commits,
        "workspace_evidence_available": (ROOT / "Documentation").is_dir(),
        "latest_plan": current,
        "latest_checkpoint": max(checkpoints, default=None),
        "document_count": len(files),
        "document_sha256": docs_digest.hexdigest(),
        "current_qa_logs": logs,
        "current_qa_evidence": evidence,
        "release_manifest_count": len(manifests),
    }


def render(state):
    lines = ["# Trạng thái quan sát tự động", "",
             f"- Branch: {state['branch']}", f"- HEAD: {state['head']}",
             f"- Version: {state['version']}",
             f"- Latest available plan: {state['latest_plan']}",
             f"- Latest available checkpoint: {state['latest_checkpoint']}",
             f"- Available milestone documents: {state['document_count']}",
             f"- Local release manifests: {state['release_manifest_count']}",
             f"- Tracked diff SHA-256: {state['tracked_diff_sha256']}",
             "", ("Snapshot chỉ xác nhận sự tồn tại của tài liệu và trạng thái Git; "
             "nghiệm thu cần bằng chứng. Đọc HANDOFF.md và nhật ký Sessions/ mới nhất."),
             "", "## Working changes (excluding context maintenance)", ""]
    lines += [f"- `{item}`" for item in state["changes"]] or ["- None"]
    lines += ["", "## Recent commits", ""] + [f"- {s}" for s in state["recent_commits"]]
    lines += ["", "## Current milestone QA log names", ""] + [
        f"- {s}" for s in state["current_qa_logs"]]
    lines += ["", "## Current QA evidence fingerprints", ""] + [
        f"- {item['name']} — {item['bytes']} bytes, SHA-256 {item['sha256']}"
        for item in state["current_qa_evidence"]]
    if not state["workspace_evidence_available"]:
        lines += ["", ("Local milestone evidence is unavailable in this checkout. "
                  "Use the portable context and obtain authorized workspace access for verification.")]
    return "\n".join(lines) + "\n"


def update():
    state = observations()
    snapshot = CONTEXT / "CURRENT_STATE.json"
    serialized = json.dumps(state, ensure_ascii=False, indent=2) + "\n"
    if not snapshot.exists() or snapshot.read_text(encoding="utf-8") != serialized:
        atomic(snapshot, serialized)
    report = CONTEXT / "CURRENT_STATE.md"
    content = render(state)
    if not report.exists() or report.read_text(encoding="utf-8") != content:
        atomic(report, content)
    files = artifact_files()
    if files:
        index = "# Danh mục tài liệu milestone\n\n"
        index += "Các bản sao có thể đọc trên mọi máy ở Context/Milestones. Bản gốc cục bộ ở Documentation/.\n\n"
        index += "\n".join(f"- Context/Milestones/{p.name}" for p in files) + "\n"
        target = CONTEXT / "DOCUMENT_INDEX.md"
        if not target.exists() or target.read_text(encoding="utf-8") != index:
            atomic(target, index)
    return state


def sync_docs():
    """Mirror milestone documents for a portable checkout, excluding private chat links."""
    source = ROOT / "Documentation"
    if not source.is_dir():
        print("External Documentation directory unavailable; using the portable copies.")
        return
    candidates = artifact_files()
    for path in candidates:
        content = path.read_text(encoding="utf-8-sig")
        content = re.sub(r"https?://(?:www\.)?chatgpt\.com/[^\s<>)\]]+",
                         "#private-session-reference-omitted", content)
        content = re.sub(r"(?i)([A-Z]:[/\\]Users[/\\])[^/\\\s]+",
                         r"\1<USER>", content)
        if re.search(r"(?i)\b(?:sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|"
                     r"github_pat_[A-Za-z0-9_]{20,}|AKIA[A-Z0-9]{16})\b|"
                     r"-----BEGIN [A-Z ]*PRIVATE KEY-----", content):
            raise SystemExit(f"Potential credential in {path.name}; review before mirroring.")
        content = "\n".join(line.rstrip() for line in content.splitlines()).rstrip() + "\n"
        target = CONTEXT / "Milestones" / path.name
        if not target.exists() or target.read_text(encoding="utf-8") != content:
            atomic(target, content)
    print(f"Mirrored {len(candidates)} milestone documents; review before publishing.")

def finish(args):
    sync_docs()
    state = update()
    session_id = datetime.now(UTC).strftime("%Y%m%dT%H%M%SZ") + "-" + uuid.uuid4().hex[:8]
    record = {
        "utc": utc(), "branch": state["branch"], "head": state["head"],
        "version": state["version"], "summary": args.summary,
        "next": args.next, "verification": args.verification,
        "tracked_diff_sha256": state["tracked_diff_sha256"],
    }
    atomic(CONTEXT / "Sessions" / (session_id + ".json"),
           json.dumps(record, ensure_ascii=False, indent=2) + "\n")
    print(f"Session saved: Context/Sessions/{session_id}.json")


def verify():
    missing = [name for name in REQUIRED if not (CONTEXT / name).is_file()]
    missing += [name for name in ("PUBLISHED_STATE.md", "CURRENT_STATE.md", "CURRENT_STATE.json", "DOCUMENT_INDEX.md")
                if not (CONTEXT / name).is_file()]
    if missing:
        raise SystemExit("Missing context: " + ", ".join(missing))
    stored = json.loads((CONTEXT / "CURRENT_STATE.json").read_text(encoding="utf-8"))
    live = observations()
    if stored != live:
        raise SystemExit("STALE context: run context_sync.py refresh and review the changes.")
    if (CONTEXT / "CURRENT_STATE.md").read_text(encoding="utf-8") != render(live):
        raise SystemExit("State Markdown does not match snapshot.")
    sessions = sorted((CONTEXT / "Sessions").glob("*.json"))
    for path in sessions:
        record = json.loads(path.read_text(encoding="utf-8"))
        if not all(record.get(key) for key in ("utc", "summary", "next", "verification", "head")):
            raise SystemExit(f"Incomplete session: {path.name}")
    print(f"PASS: {len(REQUIRED)} baseline documents; fresh Git/evidence snapshot; "
          f"{len(sessions)} valid session records.")


def onboard():
    state = update()
    for name in (*REQUIRED, "PUBLISHED_STATE.md", "CURRENT_STATE.md", "DOCUMENT_INDEX.md"):
        path = CONTEXT / name
        print(f"\n--- Context/{name} ---\n{path.read_text(encoding='utf-8-sig')}")
    sessions = sorted((CONTEXT / "Sessions").glob("*.json"))
    if sessions:
        print("\n--- Latest development session ---")
        print(sessions[-1].read_text(encoding="utf-8"))
    for milestone, kind in ((state["latest_plan"], "PLAN"),
                            (state["latest_checkpoint"], "CHECKPOINT"),
                            (state["latest_checkpoint"], "ACCEPTANCE")):
        if milestone is not None:
            path = ROOT / "Documentation" / f"ASF-M{milestone}-{kind}.md"
            if not path.is_file():
                path = CONTEXT / "Milestones" / path.name
            if path.is_file():
                print(f"\n--- Milestone/{path.name} ---\n{path.read_text(encoding='utf-8-sig')}")
    print("\n--- Tracked source inventory ---")
    print(git("ls-files"))
    verify()


def start_task(task_path):
    """Check task structure before loading the minimum working context."""
    from alignment_gate import check
    from verify_constitution import verify as verify_constitution

    verify_constitution(REPO)
    task = json.loads(task_path.read_text(encoding="utf-8-sig"))
    check(task)
    print("Direction gate passed. Confirm semantic alignment and authorization "
          "against the user request before editing.")
    for name in ("PRODUCT_CONSTITUTION.md", "HANDOFF.md"):
        print(f"\n--- Context/{name} ---\n{(CONTEXT / name).read_text(encoding='utf-8-sig')}")
    print("\n--- Task ---")
    print(json.dumps(task, ensure_ascii=False, indent=2))
    print("\n--- Checkout ---")
    print(git("status", "--short", "--branch", "--untracked-files=normal"))
    print("Read only source and evidence relevant to this task. "
          "Use onboard for a full inventory when needed.")

def bootstrap(task_path=None):
    """Read-only, bounded startup. Never grants permission to execute a task."""
    from alignment_gate import check
    from verify_constitution import verify as verify_constitution

    digest = verify_constitution(REPO)
    explicit = task_path is not None
    task_path = task_path if explicit else CONTEXT / "active-task.json"
    task = None
    if task_path.is_file():
        task = json.loads(task_path.read_text(encoding="utf-8-sig"))
        check(task)
    elif explicit:
        raise ValueError("Explicit task file missing")

    def brief(value, limit=600):
        value = str(value)
        return value if len(value) <= limit else value[:limit] + " [truncated; read source]"

    constitution = (CONTEXT / "PRODUCT_CONSTITUTION.md").read_text(encoding="utf-8-sig")
    mission = constitution.split("## Mission", 1)[1].split("\n## ", 1)[0]
    print("ASF bootstrap v1 | READ-ONLY | no execution authorization")
    print("Constitution verified: " + digest)
    print("Mission:" + mission)
    print("Branch: " + (git("branch", "--show-current") or "(detached HEAD)"))
    print("HEAD: " + git("rev-parse", "HEAD"))
    changes = git("status", "--porcelain=v1", "--untracked-files=normal").splitlines()
    print(f"Working changes: {len(changes)} entries; inspect git status/diff before edits.")
    if task is None:
        print("No active task; obtain user direction.")
    else:
        print("Task candidate (not authority; confirm current user scope): " + str(task_path))
        for key in ("id", "classification", "workstreams", "supports", "mission_benefit",
                    "scope", "acceptance", "status", "remaining"):
            if key in task:
                print(f"  {key}: {brief(task[key])}")
    sessions = sorted((CONTEXT / "Sessions").glob("*.json"))
    if sessions:
        latest = sessions[-1]
        record = json.loads(latest.read_text(encoding="utf-8-sig"))
        print("Latest recorded session (not live proof): " + latest.name)
        for key in ("summary", "next", "verification"):
            print(f"  {key}: {brief(record.get(key, 'not recorded'))}")
    print("Read AGENTS.md and Context/SESSION_PROTOCOL.md; HANDOFF.md and relevant evidence on demand.")
    print("Before editing: confirm semantic alignment and authorization; run context_sync.py start --task <file>.")
    print("No full inventory, no snapshot writes, no API.")


def main():
    if sys.stdout is not None:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    for name in ("refresh", "status", "verify", "onboard", "sync-docs"):
        actions.add_parser(name)
    boot = actions.add_parser("bootstrap", help="Read-only concise startup; no execution authorization")
    boot.add_argument("--task", type=Path)
    start = actions.add_parser("start", help="Check a task and load focused context")
    start.add_argument("--task", required=True, type=Path)
    end = actions.add_parser("finish")
    for field in ("summary", "next", "verification"):
        end.add_argument("--" + field, required=True)
    args = parser.parse_args()
    if args.action in ("start", "bootstrap"):
        try:
            if args.action == "bootstrap":
                bootstrap(args.task)
            else:
                start_task(args.task)
        except (OSError, ValueError, TypeError, KeyError, AttributeError) as exc:
            raise SystemExit(f"Task blocked: {exc}") from exc
    elif args.action == "finish":
        finish(args)
    elif args.action == "sync-docs":
        sync_docs()
    elif args.action == "onboard":
        onboard()
    elif args.action == "verify":
        verify()
    else:
        state = update()
        print(render(state) if args.action == "status" else "Context refreshed: " + state["head"][:12])


if __name__ == "__main__":
    main()

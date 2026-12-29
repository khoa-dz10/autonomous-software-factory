"""Verify local ASF constitution integrity; no network or AI."""
import hashlib
import json
from pathlib import Path


def verify(root):
    context = root / "Context"
    lock = json.loads((context / "constitution.lock.json").read_text(encoding="utf-8-sig"))
    if lock["version"] != "1.0":
        raise ValueError("Unexpected constitution version")
    actual = hashlib.sha256((context / "PRODUCT_CONSTITUTION.md").read_bytes()).hexdigest()
    if actual != lock["sha256"]:
        raise ValueError("Constitution hash mismatch; stop and seek owner approval")
    return actual

if __name__ == "__main__":
    try:
        print("ASF constitution verified:", verify(Path(__file__).resolve().parents[1]))
    except (OSError, ValueError, KeyError, TypeError) as exc:
        raise SystemExit(f"ASF constitution check failed: {exc}")

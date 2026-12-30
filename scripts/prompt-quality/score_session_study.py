"""Join paired effort with a masked review after both forms have been returned."""
import argparse
import json
import math
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def named(value):
    return isinstance(value, str) and bool(value.strip())


def measure(form):
    trials = form["trials"]
    require(len(trials) == 2 and {t["arm"] for t in trials} == {"ordinary", "studio"}, "Incomplete pair")
    require(all(named(form[k]) for k in ("participant", "pair", "model")), "Missing study details")
    require(all(named(t["task"]) for t in trials), "Missing task")
    require(len({t["task"].strip() for t in trials}) == 2, "Repeated task")
    effort = {}
    for t in trials:
        require(t["state"] == "finished" and named(t["task"]) and named(t["proof"]), "Missing evidence")
        require(t["accepted"] in ("pass", "fail", "drop"), "Missing outcome")
        for k in ("active_ms", "wait_ms", "prep_ms"):
            if k == "prep_ms" and t[k] is None and t["accepted"] == "drop":
                continue
            require(type(t[k]) in (int, float) and math.isfinite(t[k]) and t[k] >= 0, "Invalid time")
        require(0 < t["active_ms"] and (t["prep_ms"] or 0) <= t["active_ms"], "Invalid active time")
        for k in ("questions", "repairs", "restores"):
            require(type(t[k]) is int and t[k] >= 0, "Invalid count")
        require(t["repairs"] <= 1, "Repair limit exceeded")
        effort[t["arm"]] = {k: t[k] for k in ("active_ms", "wait_ms", "prep_ms", "questions",
                                               "repairs", "restores", "accepted")}
    return effort


def grade(pack, key, review):
    require(named(review["reviewer"]), "No reviewer")
    refs = {str(row["review_id"]): row for row in pack}
    require(len(refs) == len(pack) and set(refs) == set(key), "Mismatched review pack")
    bindings = [(v["id"], v["arm"]) for v in key.values()]
    require(len(set(bindings)) == len(pack) == 52 and
            all({(task, arm) for arm in ("ordinary", "studio")} <= set(bindings)
                for task, _ in bindings), "Expected 26 distinct matched pairs")
    seen = set()
    results = {}
    for row in review["reviews"]:
        index = str(row["review_id"])
        require(index in refs and index not in seen and named(row["review_notes"]), "Missing or repeated review")
        seen.add(index)
        identity = key[index]
        require(refs[index]["task"]["id"] == identity["id"], "Wrong task")
        counts = results.setdefault(identity["arm"], {"first": 0, "final": 0, "reviewed": 0})
        counts["reviewed"] += 1
        for phase in ("first", "final"):
            verdict = row[phase + "_accepted"]
            require(type(verdict) is bool, "Missing verdict")
            counts[phase] += int(verdict)
    require(seen == set(refs), "Incomplete review")
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for item in ("trial", "effort", "review"):
        parser.add_argument(item, type=Path)
    parser.add_argument("--version", choices=("0.42.3", "0.42.4"), default="0.42.3")
    args = parser.parse_args()
    pair, review = read(args.effort), read(args.review)
    study = "validation-" + args.version.replace(".", "")
    require(pair["version"] == args.version and review["study"] == study, "Wrong candidate")
    require(named(pair["participant"]) and named(review["reviewer"]) and
            pair["participant"].strip().casefold() != review["reviewer"].strip().casefold(),
            "Use distinct participant and reviewer codes")
    effort = measure(pair)
    grades = grade(read(args.trial / "share/review.json"), read(args.trial / "private/key.json"), review)
    print(json.dumps({"order": pair["trials"][0]["arm"], "effort": effort, "review": grades}, indent=2))


if __name__ == "__main__":
    main()

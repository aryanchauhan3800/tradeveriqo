"""Offline evaluation only. The running service never opens the answer key."""

import csv
import json
import subprocess
import sys
from collections import Counter
from pathlib import Path

from retrieval import Search
from workflow import diagnose, workflow

root = Path(__file__).resolve().parents[2]
cases = json.loads(
    subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            "import {reconcile} from './server/matching.js';console.log(JSON.stringify(reconcile()))",
        ],
        cwd=root,
    )
)
with (root / "server/starter/evaluation/answer_key.csv").open() as f:
    truth = {(r["internal_id"], r["confirmation_id"]): r for r in csv.DictReader(f)}
assert len(truth) == len(cases) == 1000
search = Search(cases)
graph = workflow(search)
counts = Counter()
examples = {"TRD-1024", "TRD-29776", "TRD-48184", "CN-810974", "TRD-91385"}
for c in cases:
    pair = (
        (c["internal"] or {}).get("internal_id", ""),
        (c["broker"] or {}).get("confirmation_id", ""),
    )
    expected = truth.pop(pair)
    assert c["outcome"] == expected["outcome"]
    if c["outcome"] == "matched":
        assert expected["supported_cause"] == "none"
        continue
    state = {"case": c, "documents": [], "candidates": [], "question": ""}
    state.update(search.retrieve(state))
    assert expected["evidence_id"] in [s["id"] for s in state["refs"]]
    assert all(s["id"] in (*pair, expected["evidence_id"]) for s in state["refs"])
    code = diagnose(state)["finding"]["code"]
    assert code == expected["supported_cause"], (pair, code)
    counts[code] += 1
    if "--live" in sys.argv and c["id"] in examples:
        report = graph.invoke(state)["report"]
        assert report["finding"]["code"] == code
        print(c["id"], report["explanation"], flush=True)
        if c["id"] == "TRD-29776":
            state["question"] = "Which date did the broker send in the amendment?"
            answer = graph.invoke(state)["report"]["explanation"]
            assert (
                "from 2026-11-05 to 2026-11-06" in answer and "approved" not in answer
            ), answer
            print(answer, flush=True)
assert not truth
print(
    "Verified 1,000 cases. Retrieved and checked",
    sum(counts.values()),
    "exceptions.",
    counts,
)

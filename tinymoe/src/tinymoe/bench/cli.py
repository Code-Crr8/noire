"""Command line: python -m tinymoe.bench <command> ...

validate  check an eval file and print how precise it can be
split     deterministic dev/test split of one file
lock      freeze a file's hash (used for the test set)
score     score predictions; the test split needs a lock and --final
compare   pre-registered A-vs-B verdict from two score files
overlap   leakage check of an eval file against training text
baseline  write identity or oracle predictions (floor / ceiling)
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from . import data as D
from .compare import compare
from .metrics import score
from .report import append_matrix, to_markdown


def _load_preds(path: str) -> dict[str, dict]:
    preds: dict[str, dict] = {}
    for p in D.load_jsonl(path):
        if "id" not in p:
            raise ValueError("every prediction needs an 'id'")
        if p["id"] in preds:
            raise ValueError(f"duplicate prediction id {p['id']}")
        preds[p["id"]] = p
    return preds


def cmd_validate(a) -> int:
    records = D.load_jsonl(a.data)
    problems, s = D.validate(records)
    print(
        f"{s['n']} records: {s['n_error']} with errors, {s['n_correct']} already correct"
    )
    print(
        f"95% half-width of one rate: exact match +/-{s['ci_halfwidth_exact_match']*100:.1f} pts, "
        f"over-correction +/-{s['ci_halfwidth_over_correction']*100:.1f} pts"
    )
    if s["n_correct"] == 0:
        problems.append("no already-correct sentences: over-correction cannot be measured")
    for p in problems:
        print("PROBLEM:", p)
    return 1 if problems else 0


def cmd_split(a) -> int:
    records = D.load_jsonl(a.data)
    problems, _ = D.validate(records)
    if problems:
        print("\n".join(problems))
        return 1
    dev, test = D.split_records(records, a.dev_frac, a.seed)
    out = Path(a.out_dir)
    D.write_jsonl(out / "dev.jsonl", dev)
    D.write_jsonl(out / "test.jsonl", test)
    print(f"dev: {len(dev)}  test: {len(test)}  -> {out}")
    print("Next: lock the test file with: lock --file", out / "test.jsonl")
    return 0


def cmd_lock(a) -> int:
    m = D.lock_file(a.file)
    print(f"locked {m['file']} (n={m['n']}, sha256 {m['sha256'][:16]}...)")
    return 0


def cmd_score(a) -> int:
    records = D.load_jsonl(a.data)
    problems, _ = D.validate(records)
    if problems:
        print("\n".join(problems))
        return 1
    run_id = a.run_id or datetime.now(timezone.utc).strftime("run-%Y%m%d-%H%M%S")
    if a.split == "test":
        D.verify_lock(a.data)
        if not a.final:
            print("The test split needs --final. Tune on dev; use test once per decision.")
            return 2
        uses = D.log_test_use(a.data, run_id)
        print(f"note: this is test-set use #{uses}")
    summary = score(
        records, _load_preds(a.pred), max_rounds=a.max_rounds, allow_missing=a.allow_missing
    )
    summary["meta"] = {
        "run_id": run_id,
        "split": a.split,
        "data_sha256": D.sha256_file(a.data),
        "created": datetime.now(timezone.utc).isoformat(),
    }
    print(to_markdown(summary, title=f"{run_id} ({a.split})"))
    if a.out_json:
        Path(a.out_json).parent.mkdir(parents=True, exist_ok=True)
        Path(a.out_json).write_text(json.dumps(summary, ensure_ascii=False) + "\n")
    if a.matrix_csv:
        append_matrix(a.matrix_csv, summary)
    return 0


def cmd_compare(a) -> int:
    sa = json.loads(Path(a.a).read_text())
    sb = json.loads(Path(a.b).read_text())
    if sa["meta"]["data_sha256"] != sb["meta"]["data_sha256"]:
        print("The two runs were scored on different files.")
        return 1
    res = compare(sa, sb, n_boot=a.n_boot, seed=a.seed)
    em, oc = res["exact_match_errors_diff"], res["over_correction_diff"]
    print(f"verdict (A vs B): {res['verdict']}")
    print(
        f"exact match on errors: A-B = {em['diff']*100:+.1f} pts, "
        f"95% CI [{em['ci'][0]*100:+.1f}, {em['ci'][1]*100:+.1f}]"
    )
    print(
        f"over-correction:       A-B = {oc['diff']*100:+.1f} pts, "
        f"95% CI [{oc['ci'][0]*100:+.1f}, {oc['ci'][1]*100:+.1f}]"
    )
    if res["loop_defect"]:
        print("loop_defect: A loops clearly more often than B")
    if res["verdict"] in ("inconclusive", "mixed"):
        print("Tie-break: perplexity and synthetic validation, or your call.")
    if a.out_json:
        Path(a.out_json).write_text(json.dumps(res, indent=2) + "\n")
    return 0


def cmd_overlap(a) -> int:
    records = D.load_jsonl(a.data)
    hits = D.overlap_check(records, D.iter_corpus_lines(a.corpus), n=a.n)
    print(f"{len(hits)} of {len(records)} records overlap the corpus")
    for h in hits[:50]:
        print("  ", h)
    return 1 if hits else 0


def cmd_baseline(a) -> int:
    records = D.load_jsonl(a.data)
    key = "input" if a.kind == "identity" else "gold"
    rows = [
        {"id": r["id"], "output": r[key], "n_tokens": len(r[key].split()) + 1, "hit_cap": False}
        for r in records
    ]
    D.write_jsonl(a.out, rows)
    print(f"wrote {len(rows)} {a.kind} predictions to {a.out}")
    return 0


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="tinymoe.bench", description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("validate"); p.add_argument("--data", required=True); p.set_defaults(fn=cmd_validate)
    p = sub.add_parser("split")
    p.add_argument("--data", required=True); p.add_argument("--out-dir", required=True)
    p.add_argument("--dev-frac", type=float, default=0.3); p.add_argument("--seed", type=int, default=0)
    p.set_defaults(fn=cmd_split)
    p = sub.add_parser("lock"); p.add_argument("--file", required=True); p.set_defaults(fn=cmd_lock)
    p = sub.add_parser("score")
    p.add_argument("--data", required=True); p.add_argument("--pred", required=True)
    p.add_argument("--split", choices=["dev", "test", "synthetic"], required=True)
    p.add_argument("--final", action="store_true", help="required for the test split")
    p.add_argument("--run-id"); p.add_argument("--out-json"); p.add_argument("--matrix-csv")
    p.add_argument("--max-rounds", type=int, default=3)
    p.add_argument("--allow-missing", action="store_true")
    p.set_defaults(fn=cmd_score)
    p = sub.add_parser("compare")
    p.add_argument("--a", required=True); p.add_argument("--b", required=True)
    p.add_argument("--n-boot", type=int, default=2000); p.add_argument("--seed", type=int, default=0)
    p.add_argument("--out-json"); p.set_defaults(fn=cmd_compare)
    p = sub.add_parser("overlap")
    p.add_argument("--data", required=True); p.add_argument("--corpus", nargs="+", required=True)
    p.add_argument("--n", type=int, default=13); p.set_defaults(fn=cmd_overlap)
    p = sub.add_parser("baseline")
    p.add_argument("--data", required=True); p.add_argument("--kind", choices=["identity", "oracle"], required=True)
    p.add_argument("--out", required=True); p.set_defaults(fn=cmd_baseline)

    args = ap.parse_args(argv)
    try:
        return args.fn(args)
    except (ValueError, PermissionError, FileNotFoundError) as e:
        print(f"error: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

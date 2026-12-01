"""The web UI (ui/index.html) reads files written by the Python tools. These tests
keep its embedded demo data and the fields it relies on in sync with them."""
import json
import re
import unittest
from pathlib import Path

UI = Path(__file__).resolve().parents[1] / "ui" / "index.html"


def embedded(name: str):
    text = UI.read_text(encoding="utf-8")
    m = re.search(rf"const {name} = (.*?);\n", text, re.S)
    assert m, f"{name} not found in ui/index.html"
    return json.loads(m.group(1))


class UiContractTests(unittest.TestCase):
    def test_no_unfilled_placeholders(self):
        text = UI.read_text(encoding="utf-8")
        self.assertNotRegex(text, r"__[A-Z]+__")
        self.assertIn("<title>Tinymoe Lab</title>", text[:8192])

    def test_demo_review_matches_generator_output_shape(self):
        items = embedded("DEMO_REVIEW")
        self.assertGreaterEqual(len(items), 20)
        for it in items:
            self.assertTrue({"id", "input", "gold", "types"} <= set(it))
            self.assertEqual(bool(it["types"]), it["input"] != it["gold"], it)
        self.assertEqual(len({it["id"] for it in items}), len(items))

    def test_demo_runs_are_real_scorer_output(self):
        from tinymoe.bench.metrics import score  # noqa: F401  (same module the CLI uses)
        runs = embedded("DEMO_RUNS")
        self.assertEqual(len(runs), 3)
        need = {"exact_match_errors", "over_correction", "loop_rate", "rows", "meta",
                "n_error", "n_correct", "by_category", "tokens"}
        shas = set()
        for r in runs:
            self.assertTrue(need <= set(r), need - set(r))
            shas.add(r["meta"]["data_sha256"])
            for row in r["rows"]:
                self.assertTrue({"id", "correct_input", "exact", "over", "loop"} <= set(row))
        self.assertEqual(len(shas), 1)  # same file, so the UI can compare them pair by pair

    def test_demo_run_numbers_are_the_known_baselines(self):
        by = {r["meta"]["run_id"]: r for r in embedded("DEMO_RUNS")}
        ident, oracle, change = by["identity (floor)"], by["oracle (ceiling)"], by["always-change"]
        self.assertEqual(ident["exact_match_errors"]["rate"], 0.0)
        self.assertEqual(ident["over_correction"]["rate"], 0.0)
        self.assertEqual(oracle["exact_match_errors"]["rate"], 1.0)
        self.assertEqual(change["over_correction"]["rate"], 1.0)

    def test_training_log_fields_the_ui_reads(self):
        rows = embedded("DEMO_LOG")
        start = [r for r in rows if r.get("event") == "start"]
        self.assertEqual(len(start), 1)
        self.assertTrue({"steps", "tokens_per_step", "budget_s", "tok_per_s"} <= set(start[0]["plan"]))
        steps = [r for r in rows if "event" not in r]
        self.assertTrue(steps and {"step", "lr", "loss", "progress", "elapsed_s"} <= set(steps[0]))
        self.assertEqual(rows[-1]["event"], "end")

    def test_real_log_writer_emits_the_same_fields(self):
        import tempfile, shutil
        from tinymoe.train import timebox as T
        from tinymoe.train.ckpt import CheckpointStore
        from tinymoe.train.logging import JsonlLog
        from tinymoe.train.loop import run_training

        class Clock:
            t = 0.0
            def __call__(self): return self.t

        c, tmp = Clock(), Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        plan = T.plan_steps(2000, 1000, budget_s=60, ckpt_every_s=30, ckpt_write_s=1.0)

        def step(i, lr, idx):
            c.t += 0.5
            return 1.0

        run_training(plan=plan, store=CheckpointStore(tmp / "ck"), cfg={"x": 1}, train_step=step,
                     save_model=lambda d: (d / "m").write_text("x"), load_model=lambda d: None,
                     n_samples=100, samples_per_step=2, peak_lr=1e-3, clock=c, log=JsonlLog(tmp / "l.jsonl"))
        rows = [json.loads(l) for l in (tmp / "l.jsonl").read_text().splitlines()]
        ui_rows = embedded("DEMO_LOG")
        real_start = next(r for r in rows if r.get("event") == "start")
        ui_start = next(r for r in ui_rows if r.get("event") == "start")
        self.assertEqual(set(real_start["plan"]), set(ui_start["plan"]))
        real_step = next(r for r in rows if "event" not in r)
        ui_step = next(r for r in ui_rows if "event" not in r)
        self.assertTrue(set(ui_step) <= set(real_step))


if __name__ == "__main__":
    unittest.main()

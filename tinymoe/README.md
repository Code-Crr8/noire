# tinymoe

A hobby lab for building a tiny mixture-of-experts language model from separately
trained experts on one RTX 3080, with a grammar corrector as the test case. It
lives in its own folder and is independent of the rest of this repository.

## Status

| Step | State |
|---|---|
| Benchmark (metrics, splits, test lock, paired comparison) | done, see `docs/BENCHMARK.md` |
| Grammar data and error generator | not started |
| fp16 24M model, training harness | not started |
| Ternary model, looping, n-gram memory, sleep, MoE | not started |

Nothing here needs a GPU yet. The benchmark is standard-library Python.

## Quick start

```bash
cd tinymoe
export PYTHONPATH=src
python -m unittest discover -s tests
python -m tinymoe.bench --help
```

## Layout

```
src/tinymoe/bench/   text.py stats.py data.py metrics.py compare.py report.py cli.py
tests/               unit and end-to-end tests, fixtures/mini.jsonl (invented sentences)
docs/                BENCHMARK.md, eval_data_template.jsonl
results/             results matrix CSVs (tracked)
data/                private data, git-ignored
```

## Rules for every future training run

Short throughput benchmark first; steps computed from measured tokens/s for a
~50 minute budget; stop on a wall-clock deadline; checkpoint every ~5 minutes
(model, optimizer, step, RNG, data position) with automatic resume; learning-rate
schedule tied to progress.

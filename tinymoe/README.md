# tinymoe

A hobby lab for building a tiny mixture-of-experts language model from separately
trained experts on one RTX 3080, with a grammar corrector as the test case. It
lives in its own folder and is independent of the rest of this repository.
The agreed plan is in `docs/PLAN.md`.

## Status

| Step | State |
|---|---|
| Benchmark (metrics, splits, test lock, paired comparison) | done, `docs/BENCHMARK.md` |
| Grammar error generator and dataset builder | done on a demo corpus; needs a real clean-sentence corpus and your review of samples |
| Time-box, checkpoint, resume and data-order skeleton | done and tested with a fake clock; model hooks not written |
| Tokenizer, fp16 24M model, training script | not started (needs PyTorch and the GPU) |
| Ternary model, looping, n-gram memory, sleep, MoE | not started |

Everything so far is standard-library Python and runs without a GPU.

## Quick start

```bash
cd tinymoe
export PYTHONPATH=src
python -m unittest discover -s tests
python -m tinymoe.bench --help        # score predictions, split, lock, compare
python -m tinymoe.data build --clean tests/fixtures/clean_demo.txt --out-dir /tmp/demo
python -m tinymoe.data inspect --data /tmp/demo/train.jsonl --n 30
```

## Layout

```
src/tinymoe/bench/   scorer: text stats data metrics compare report cli
src/tinymoe/data/    errors.py (error generator), grammar.py (dataset builder), cli
src/tinymoe/train/   timebox.py ckpt.py shuffle.py loop.py (resumable training driver)
tests/               unit and end-to-end tests; fixtures use invented sentences
docs/                PLAN.md, BENCHMARK.md, eval_data_template.jsonl
results/             results matrix CSVs (tracked)
data/                private data, git-ignored
```

## Rules for every training run

Short throughput benchmark first; steps computed from measured tokens/s for a
~50 minute budget; stop on a wall-clock deadline; checkpoint every ~5 minutes
(model, optimizer, step, RNG, data position) with automatic resume; learning-rate
schedule tied to progress. `src/tinymoe/train/` implements the control flow and
`tests/test_train.py` proves that a crash and resume reproduces an uninterrupted run.

## Known limits of the synthetic data

- Rules fire only where the corrupted text is clearly wrong, so the original is the
  one right answer, but some pairs are still arguable.
- Error types that apply to almost any sentence (typos, articles) are
  over-represented compared with narrow ones (word order); `stats.json` reports each
  type's actual share against its target.
- Identity pairs (input equals gold) are added at most once per sentence, so with
  many variants per sentence their share falls below the target.
- L1-specific mistakes are not built in. Add them with `--rules` from general error
  lists, never from your own test sentences.

# Grammar-correction benchmark

Offline scorer for the tinymoe project. It never runs a model: a model writes a
predictions file, this tool scores it. Standard library only (Python 3.10+).

Run everything from `tinymoe/`:

```bash
export PYTHONPATH=src
python -m tinymoe.bench --help
python -m unittest discover -s tests
```

## 1. Your data (you supply this)

One JSON object per line. `category` is optional. Already-correct sentences have
`gold` equal to `input`. See `docs/eval_data_template.jsonl`.

```json
{"id": "r001", "input": "She go home.", "gold": "She goes home.", "category": "agreement"}
{"id": "r002", "input": "We went to the beach.", "gold": "We went to the beach."}
```

Needed: at least 300 sentences with a mistake for the test set, 100-200 more for
dev, and about 300 already-correct sentences. Write the gold yourself.

**Privacy:** keep the files under `tinymoe/data/eval_private/`. `data/` is
git-ignored. Do not commit or share your real sentences.

```bash
python -m tinymoe.bench validate --data data/eval_private/all.jsonl
python -m tinymoe.bench split --data data/eval_private/all.jsonl \
    --out-dir data/eval_private --dev-frac 0.3 --seed 0
python -m tinymoe.bench lock --file data/eval_private/test.jsonl
```

`validate` prints how precise a score can be at your sample size. `split` is
deterministic and stratified (errors vs already-correct); sentences that share the
same gold always land on the same side. `lock` records the test file's hash.

## 2. Predictions (a model produces this)

```json
{"id": "r001", "output": "She goes home.", "n_tokens": 6, "hit_cap": false}
```

- `n_tokens`: tokens generated, up to and including the stop token. If it is
  missing, words are counted and the report says "words (fallback)".
- `hit_cap`: generation stopped because it reached the cap (twice the input length
  plus 16 tokens), not because the model stopped.
- Multi-round refinement: `{"id": ..., "rounds": [{"output":..., "n_tokens":...}, ...]}`
  with round 1 first. The generator stops a record once its output stops changing.
- Decoding for headline numbers: greedy, no repetition penalty, no n-gram
  blocking. A penalty would hide the loops we want to see.

## 3. Metrics

| Metric | Definition |
|---|---|
| exact match (errors) | Output equals gold after whitespace/NFC normalization, on inputs that contain a mistake. Case and punctuation count. Headline metric 1. |
| over-correction | Share of already-correct inputs whose output differs from the input (or loops). Lower is better. Headline metric 2. |
| exact match (all) | The same over every input, for reference. |
| loop rate | `hit_cap`, or a word 4-gram repeated 3+ times, or one word repeated 5+ times in a row. A loop is always a wrong answer. |
| tokens per answer | Mean and p95 of `n_tokens`. Looped answers count at the cap. |
| char distance | Mean Levenshtein distance from output to gold. |
| rounds | Exact match, over-correction and cumulative tokens after round 1, 2, 3, plus cycle rate (A to B to A) and non-converged rate. |

Intervals: Wilson 95% for rates, paired bootstrap (2000 resamples) for differences.

## 4. Pre-registered comparison

`compare --a A.json --b B.json` judges A against B on the same file:

1. Exact match on error inputs: higher is better.
2. Over-correction on correct inputs: lower is better.
3. A difference is real only if the paired bootstrap CI of (A - B) excludes 0.
4. Verdict: `A_better`, `A_worse`, `mixed` (one metric better, the other worse), or
   `inconclusive`. Inconclusive falls through to perplexity and synthetic
   validation, or to your call.
5. `loop_defect` is flagged if A loops clearly more often than B.

With ~300 error sentences a single exact-match rate has a 95% half-width of about
6 points. Paired comparisons are tighter, but expect gaps under roughly 5-7 points
to come out inconclusive.

## 5. Test-set discipline

- Tune checkpoints, decoding, and thresholds on **dev** only.
- Scoring `--split test` requires a valid lock **and** `--final`, and logs each use
  to `test.jsonl.usage.jsonl`. If the file changes after locking, scoring refuses.
- Use test once per decision, not once per experiment.

## 6. Floors and ceilings

```bash
python -m tinymoe.bench baseline --data DEV --kind identity --out id.jsonl   # does nothing
python -m tinymoe.bench baseline --data DEV --kind oracle   --out or.jsonl   # copies gold
python -m tinymoe.bench score --data DEV --pred id.jsonl --split dev --run-id identity \
    --out-json results/identity.json --matrix-csv results/matrix.csv
```

The identity baseline scores 0% exact match on errors and 0% over-correction. Any
model must beat it with a non-overlapping interval before its numbers mean anything.

## 7. Leakage check

```bash
python -m tinymoe.bench overlap --data data/eval_private/all.jsonl --corpus train_text.txt
```

Flags records whose input or gold appears in the training text (whole-sentence match
for short sentences, a shared 13-word window for long ones). Exit code 1 if any
hit. Matching is case-insensitive and whitespace-normalized only, so paraphrases
are not caught.

## 8. Known limits

- Small samples: see section 4.
- Exact match is strict; a valid alternative correction scores as wrong. Give one
  gold per sentence and keep the corrections minimal.
- Token counts are only as good as the generator that reports them.
- This module has no model code and no error generator yet. Those come next.

## 9. Memory benchmark (needle in a haystack)

Hide a fact at X% of the way into a text, then ask for it. Everything is generated
from seeds with the standard library; nothing private is involved.

```bash
python -m tinymoe.bench memory-gen --out items.jsonl --lengths 100 200 300 \
    --depths 0 25 50 75 100 --n 5 --multi-depths "10,50,90" --chain-depths 0 50 100
python -m tinymoe.bench memory-baseline --items items.jsonl --kind oracle --out oracle.jsonl
python -m tinymoe.bench memory-score --items items.jsonl --pred oracle.jsonl \
    --run-id oracle --out-json results/mem-oracle.json
python -m tinymoe.bench memory-compare --a results/mem-a.json --b results/mem-b.json
```

Item kinds:

| Kind | Task |
|---|---|
| single | One fact at depth d%: "The code for the blue door is 4821." |
| multi | Several facts at fixed depths (default 10%, 50%, 90%) in one text; each is asked about separately. A set counts as "all found" only if every question is right. |
| chain | A key fact at A% names a person ("The key to the red box belongs to Mira."); a second fact at B% gives that person's favourite fruit; a decoy fact for someone else sits elsewhere. The question needs both facts. Every A, B pair is generated. |
| control | No fact in the text. Any correct answer is a guess, so this measures the guess rate. |

Formats: `completion` (default) ends the text with a stem such as "Mira's favorite
fruit is" and the model continues, so a plain language model needs no instruction
tuning. `qa` uses "### Context / ### Question / ### Answer". The answer is the
first word of the output, lower-cased, compared exactly.

Predictions are one JSON object per line: `{"id": "...", "output": "..."}`. The
model-side generation script is separate and not written yet.

Reported: recall overall and per kind (95% Wilson intervals), recall by length and
depth, edges (depth 10% or less, 90% or more) against middle (30-70%), the
**effective length** (the longest length where single-needle recall stays at 90%
or more, with every shorter length also passing), the multi-needle all-found rate,
and the control guess rate. `memory-compare` is a paired bootstrap over the same
items and refuses runs scored on different items (it checks a fingerprint of each
prompt, not only the id).

Diagnostics: `oracle` answers from the text (ceiling), `empty` answers nothing
(floor), `last-needle` and `first-needle` answer with the value of the last or
first hidden fact whatever the question asks. The last two expose position bias.
They read the item's metadata, so they are not models.

Limits:
- Lengths are in words. A trained tokenizer gives more tokens, so keep length plus
  question under the model's context (512 tokens is roughly 350 words).
- Chance levels differ by fact type (1 in 16 for fruit and city, about 1 in 9,000
  for the code), so read scores next to the control rate.
- The templates and vocabulary are small and synthetic. Recall here does not
  show general long-context ability.
- If a model is later trained on this task, generate its training items with a
  different `--seed` and never from the evaluation item file.

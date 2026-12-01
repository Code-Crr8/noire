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

## 10. Reasoning benchmark (multi-step problems)

Problems whose difficulty is the number of dependent steps. Seeded, standard
library only, nothing private. Every generated item is re-solved by an independent
solver that reads only the problem text, and generation stops if the two ever
disagree, so the gold answers are checked.

```bash
python -m tinymoe.bench reasoning-gen --out items.jsonl --steps 1 2 3 4 5 6 \
    --distractors 0 2 --n 10 --format direct
python -m tinymoe.bench reasoning-baseline --items items.jsonl --kind shortcut --out shortcut.jsonl
python -m tinymoe.bench reasoning-score --items items.jsonl --pred shortcut.jsonl \
    --run-id shortcut --out-json results/reason-shortcut.json
python -m tinymoe.bench reasoning-compare --a results/reason-a.json --b results/reason-b.json
```

| Family | Example | Answer |
|---|---|---|
| totals | "Ann has 12 apples. Ann finds 3 more. Ann gives away 2. How many apples does Ann have now?" | a number |
| vars | "a = 7. b = a + 4. c = b - 3. What is c?" | a number |
| order | "Ann is taller than Bob. Bob is taller than Cy. Who is the shortest?" (statements shuffled) | a name |
| rules | "If the lamp is on, then the room is bright. The lamp is on. Is it true that the room is bright?" | yes or no |

Axes: **steps k** (the number of dependent steps needed) and **distractors**
(irrelevant sentences: another person's events, unused variables, a second ordering
with a different adjective, unrelated rules). In `rules`, half the answers are "no",
reached by removing one link from the chain; rules never run backwards.

Formats: `direct` (the prompt ends with "Answer:") and `cot` (the prompt ends with
"Work it out step by step." and the gold text is a scratchpad ending "Answer: X").
The scorer reads the text after the last "Answer:" if there is one, otherwise the
first word or number, so both formats are scored the same way. Numbers compare as
numbers.

Reported: accuracy with a 95% interval, the mean **chance level** and accuracy
above chance, accuracy per family, per step count and per distractor setting, the
**steps solved** (the largest k such that accuracy is at least 80% at every step
count up to it, per family), generated tokens per answer and **tokens per correct
answer** (what thinking out loud costs), the share that hit the token cap, and for
step-by-step answers the share of gold intermediate results found in the output.
`reasoning-compare` is a paired bootstrap over the same items and checks a
fingerprint of each prompt, not only the id.

Diagnostics: `oracle` writes the gold steps (ceiling), `empty` answers nothing
(floor), `shortcut` uses naive heuristics (the last number in the text, the first
person named, "yes"). Shortcuts score at or below chance beyond one step, which is
the check that the problems cannot be solved by pattern alone.

Limits:
- Synthetic templates with small numbers and a small vocabulary. It shows whether a
  model can chain steps in this form, not general reasoning.
- Chance differs by family (50% for yes/no, 1 in k+1 for names, a few percent for
  numbers); read scores next to the chance line.
- A trained tokenizer will count more tokens than the word-count fallback used when
  a prediction file has no `n_tokens`.
- If a model is later trained on these problems, generate its training items with a
  different `--seed` and never from the evaluation item file.

## 11. Tool-calling benchmark

The model sees a catalog of tools with one-line descriptions and a task. It must
pick the right tool, give the right arguments, carry results from one call into the
next, or say NONE when nothing fits. The tools are small deterministic functions
(arithmetic, unit conversion, dates, text, a capital-city lookup, a key-value
store), so every gold answer comes from running the calls. Seeded, standard library
only, nothing private.

```bash
python -m tinymoe.bench toolcall-gen --out ep.jsonl --sizes 3 6 10 14 --n 5   # also writes ep.steps.jsonl
python -m tinymoe.bench toolcall-baseline --steps ep.steps.jsonl --kind always-none --out p.jsonl
python -m tinymoe.bench toolcall-score --steps ep.steps.jsonl --pred p.jsonl --run-id demo \
    --out-json results/tools-demo.json
python -m tinymoe.bench toolcall-compare --a results/tools-a.json --b results/tools-b.json
python -m tinymoe.bench toolcall-run --episodes ep.jsonl --agent keyword      # online mode
```

What the model reads and writes (one line per turn):

```
You can use these tools:
- convert(value, from, to): Convert a whole number between units (m, km, g, kg, ml, l, min, h, d, w).
- weekday(date): Return the day of the week for a date (YYYY-MM-DD).
...
Task: How many metres is 3 kilometres?
Next:                      ->  convert(value=3, from=km, to=m)
Call: convert(value=3, from=km, to=m)
Result: 3000
Next:                      ->  Answer: 3000
```

Episode kinds: `single` (one call), `chain2` and `chain3` (the last call needs earlier
results, for example add days to a date and then ask the weekday), and `none`
(nothing in the catalog applies, e.g. "Tell me a joke"; the right line is `NONE`).
Axes: **catalog size** (3, 6, 10, 14 tools, so routing is tested under load) and
**rename** (tool names replaced by ids such as `tool_482`, so the description must be
read rather than the name recognised).

Two ways to score:
- **Step mode** (offline, files): every turn is an item whose prompt holds the gold
  history; the model predicts the next line. Scoring is exact: the tool must match,
  the arguments must match (any order, quoted or not, positional or named; numbers
  compare as numbers), and answers compare case-insensitively.
- **Online mode** (`run_episode`): the agent's own calls are executed and the results
  fed back; success means the final answer is right. Also reports extra calls,
  unreadable calls, calls to a tool that is not in the catalog, and running out of
  calls. A real model plugs in as a function from prompt text to output text.

Reported: step accuracy; **routing** (right tool on the first call), overall and by
catalog size; arguments given the right tool; the final-answer step; NONE when
nothing fits against NONE when a tool does fit; calls to a tool that is not in the
catalog; unreadable output; tasks with every step right; tokens per step. Pairs are
compared with a paired bootstrap that checks a fingerprint of each prompt.

Diagnostics: `oracle` (ceiling), `empty` (floor), `always-none` (scores 100% on NONE
tasks and 0% elsewhere, so it exposes the share of NONE items), `first-tool` (calls
the first listed tool with no arguments, about 1 in the catalog size on routing),
and the online `keyword` agent, which picks a tool by word overlap with the
descriptions and pulls numbers and dates out of the task with regular expressions.
It solves about half the single-call tasks and almost no chains, which is the check
that keyword matching cannot pass this benchmark.

Limits:
- Synthetic: 14 tools, template tasks, a fixed output syntax. It shows whether a
  model can route and chain in this form, not that it can use real APIs.
- A NONE task is easy to spot when the catalog is unrelated to it; there are no
  near-miss refusals yet.
- Tools return exact whole-number results by construction. Rounding, units that do
  not divide evenly and error recovery are not tested.
- If a model is trained on tool calls, generate its training episodes with a different
  `--seed` and never from the evaluation files.

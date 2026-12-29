# ASF-PROMPT-RELIABILITY-001

Baseline is the retained ASF-PROMPT-QUALITY-001 build (exact hash matching its previous QA evidence). Two local model weights: Qwen3-1.7B (qwen3-no-think) and Qwen2.5-Coder-1.5B-Instruct (qwen-chatml). Both use the same engine, context 2048, seed 42, temperature 0, 512 output token cap, one repair, and the same rubric feedback. Compare before and after within each model. No paid API calls.

Development replays the three known failures: CSV, short reminder, short event post. Holdout adds three new examples and two existing passing controls (JSON and schedule). The new answers must not be viewed before freezing a candidate. The candidate is eligible if no regression on controls relative to baseline, at least two of three old failures improve on Qwen3, and the total first/final accepted counts on new cases do not regress across the two models. Review raw outputs and report failures and token effects separately. Implement bounded deterministic draft templates only for fully recognized explicit requirements with no user overrides; fall back to existing prompt path otherwise. Do not claim general language understanding.

Additional cross-family validation: during the local Qwen runs, selected SmolLM2-1.7B-Instruct Q4_K_M from the official Hugging Face organization `HuggingFaceTB/SmolLM2-1.7B-Instruct-GGUF`, pinned revision `2d4a76a30b4af41ecd395c35725ac11688d4cfe4`, expected SHA-256 `decd2598bc2c8ed08c19adc3c8fdd461ee19ed5708679d1c54ef54a5a30d4f33`. Its published chat template uses ChatML. Run the same frozen candidate, cases and before/after methodology on that model if the download verifies; report its results separately. This optional cross-family check does not tune the candidate. Model file is local and excluded from the repository.

The 1.7B cross-family download stalled and was stopped before verification. Replaced only for the independent cross-family check with official `HuggingFaceTB/SmolLM2-360M-Instruct-GGUF`, revision `593b5a2e04c8f3e4ee880263f93e0bd2901ad47f`, Q8_0, expected SHA-256 `48ab3034d0dd401fbc721eb1df3217902fee7dab9078992d66431f09b7750201`. This substantially smaller English-oriented model is a separate resource-limited stress test, not a like-for-like capacity comparison. The model is local and no API is used. The candidate and cases remain frozen.

## Reproduction

Compile the previous milestone's retained code and archive its `prompt-workflow.js` and `idea-intake.js` as `baseline-dist` (hashes in the report). Compile this checkout with `npm run build` and use `dist` or an archived copy for `candidate-dist`. For each of the three fixed models, use a fresh directory per split, `--chat-format qwen3-no-think` for Qwen3 and `--chat-format qwen-chatml` for Qwen2.5-Coder/SmolLM2:

```powershell
python scripts/prompt-quality/benchmark.py --engine <llama-completion.exe> --model <gguf> --chat-format <format> --arms current candidate --baseline-dist <baseline-dist> --candidate-dist dist --cases scripts/prompt-quality/reliability-cases.json --output <new-development-dir> --split development
python scripts/prompt-quality/benchmark.py --engine <llama-completion.exe> --model <gguf> --chat-format <format> --arms current candidate --baseline-dist <baseline-dist> --candidate-dist dist --cases scripts/prompt-quality/reliability-cases.json --output <new-holdout-dir> --split holdout
```

Use `python -m unittest discover -s scripts/prompt-quality` and `npm test` for deterministic checks. After a Qwen3 run and QA dependencies installed, match shipped UI against its candidate prompts:

```powershell
python scripts/prompt-quality/verify_workbench.py --evidence <evidence-root> --cases scripts/prompt-quality/reliability-cases.json --development-dir qwen3-development --holdout-dir qwen3-holdout
```

Evidence records raw prompt, model response, checks, wall time and token estimates. A copied draft demonstrates fidelity only; it does not demonstrate the model inferred or reasoned from the original request. This report retains failures even when the underlying facts are correct but extra fences violate the explicit output contract.

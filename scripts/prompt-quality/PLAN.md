# ASF-PROMPT-QUALITY-001

Development: two known task patterns (inventory and recipient-facing message). Holdout: six new synthetic tasks across software, business, education, operations, marketing and research, English and Vietnamese. All three arms receive identical user facts; only ASF guidance changes. The cases and scoring rules are frozen before running the candidate. Exact JSON and CSV, line and word limits, factual patterns and forbidden claims are machine-checkable. Text checks are partial semantic proxies and do not establish full human acceptance.

The candidate is eligible to retain if first-pass and final accepted counts on the six holdout cases are at least as good as the current builder, and either accepted count improves or total estimated tokens per accepted case is lower. Check development regressions and inspect raw answers. If the candidate fails, preserve the current builder and report the evidence. One repair per failed case, with identical feedback template across all arms. No tuning on holdout output.

Exploratory development run: loose substring rules misclassified a reversed recipient action and a question quoting an incorrect shortage. Before any holdout inference, strengthened the fixed rules for both task families, checked sequence and subject, and refined the message instruction. Development and holdout use the same frozen final candidate. The original development data remains under the first run directory; no holdout answers were viewed or generated.
## Reproduction

From a clean baseline checkout at `9c835b8`, run `npm ci` and `npm run build`, then copy the two modules `dist/prompt-workflow.js` and `dist/idea-intake.js` into a baseline folder. On the candidate checkout run `npm run build`. Use new output directories for development and holdout:

```powershell
python scripts/prompt-quality/benchmark.py --engine <llama-completion.exe> --model <qwen3-1.7b.gguf> --baseline-dist <baseline-folder> --candidate-dist dist --output <new-output> --split development
python scripts/prompt-quality/benchmark.py --engine <llama-completion.exe> --model <qwen3-1.7b.gguf> --baseline-dist <baseline-folder> --candidate-dist dist --output <new-output> --split holdout
python -m unittest discover -s scripts/prompt-quality
```

For the captured run, the directories under its evidence root are named `development-final` and `holdout`. Run the Edge parity test after building the candidate and installing the existing QA requirements:

```powershell
python scripts/prompt-quality/verify_workbench.py --evidence <evidence-root>
```

The output records every actual prompt, answer, criterion result, runtime error, elapsed time and available token metrics. Reuse the same model and engine hashes and case hash to reproduce the comparison. Preserve original runs when changing criteria or model settings. Human effort is initially unknown and is not substituted with machine preparation time.

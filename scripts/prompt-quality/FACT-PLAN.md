# ASF-FACT-RECOVERY-001

Compare the previous product validator and the new one on the same first response. Use the recorded product actions for 39 previous responses from three models and generate four additional cases per model once with the frozen old prompt builder. The fresh control is a JSON array. Each arm keeps the initial answer, proposes a local candidate or sends one targeted prompt to the same local model. Measure independent rubric pass rate, first-pass losses, model retries, and type of local correction. A drafted result is a suggestion requiring manual review. Require no first-pass losses or loss of previous successes, improvement in the old set and no aggregate decline in the fresh set. Do not infer missing facts on ambiguous inputs. Keep the same model weights, runtime settings and raw evidence. No paid calls.

## Reproduction and scope

Use the Windows checkout containing the previous product build archived in `before` (the two prompt modules and result-validation.js). It must be generated before adding source-facts.js. The original recorded run used the prior checkout at Studio-result-recovery. Keep raw evidence outside version control. Use synthetic cases only and a new output directory; the benchmark aborts on accidental reuse of a fresh model folder.

```powershell
npm ci
npm test
python -m unittest discover -s scripts/prompt-quality
python scripts/prompt-quality/fact_run.py --root <root> --prior <ASF-RESULT-RECOVERY-001> --engine <llama-completion.exe> --models <model-dir>
python scripts/prompt-quality/fact_compare.py --root <root> --prior <ASF-RESULT-RECOVERY-001> --dist dist --output <root>/final
python scripts/prompt-quality/verify_fact_mutations.py --dist dist --output <root>/final/mutations.json
python scripts/prompt-quality/verify_fact_workbench.py --root <root> --prior <ASF-RESULT-RECOVERY-001> --comparison <root>/final
```

The last step uses the existing QA environment with Playwright and Edge. To replay without new inference, use existing model evidence with only the last three commands and unique output paths. The case editor supplies expected results before inference. The scorer compares types and exact field values via Python's strict JSON object reader, uses decoded CSV cells in source order, and checks schedule ranges with named activities. The product renderer receives the user idea, language, previous answer and prompt only. Archived outputs belonging to unchanged retry requests are used verbatim, without a second model call; a changed retry prompt requires new inference. The evaluator rejects different builder hashes, model settings, missing cases, runtime errors and losses.

Reconstruction is deliberately conditional on complete source facts, with a separate local proposal and pending human verdict. Irregular JSON, partial CSV or missing schedule intervals can be replaced only from an unambiguous source. Candidate actions are measured as if the proposed result were copied. There is no automatic edit, external send or manual time estimate. JSON arrays and open-ended prose are outside the new value contracts. The new set targets the supported inputs and one unsupported control, so it is a stress test of these recognizers, not a blind test of general comprehension.

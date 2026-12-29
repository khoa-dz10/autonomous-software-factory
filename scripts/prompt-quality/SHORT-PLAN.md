# ASF-SHORT-OUTPUT-001
Freeze nine new tasks and the preceding product before inference. Use all three local model files with the prior recorded sampling configuration, no paid API. Compare the same first answer in each arm, with at most one local proposal or one targeted model retry. Score original, previous and current results independently. Do not supply rubric, case identifiers, model labels or expected outputs to the Workbench. Report exact reproduction on all archived cases separately. Require all 3 specific regressions fixed, zero lost accepted answers, paired improvement in the new set and safe abstention for ambiguous values, unachievable lengths and manual overrides. Check natural alternative answers and case-sensitive types independently. Test budget counts all generated attempts, original records stay untouched. Local restoration is a user-reviewed proposal, not an AI success.
The first targeted comparison retained one failed post in all three models: the language guard treated a standalone word in the product name as an override. Freeze a separate confirmation block of three additional requests per model before changing the guard. Preserve the original paired summaries and scorer. Compare confirmation separately and report all regressions.

Before checking the additional responses, a static review caught that substring filtering could reject a longer word containing an excluded term (for example an occupation). Use whole-term matching with regression tests. Supplementary results use the same grammar as the development cases and test this language boundary. They are a confirmation set, not a blind independent study.

## Reproduce locally (PowerShell)

Use a new $run directory for generation. Its before/ must contain the frozen dist of Studio-fact-recovery used to render the initial prompts. Retain the archived result and fact runs, including their metadata. For score-only replay, use the original QA directory as $run, skip both short_run commands and choose a new $out. The original runner hash for the nine-case block predates the addition of --confirmation. Each block records its runner and input hashes.

~~~powershell
$prior='F:/AppDevelopment/Testing/ASF-RESULT-RECOVERY-001'
$facts='F:/AppDevelopment/Testing/ASF-FACT-RECOVERY-001'
$run='F:/AppDevelopment/Testing/ASF-SHORT-OUTPUT-001'
$out="$run/recheck"
$engine='F:/AppDevelopment/Tools/llama.cpp/llama-completion.exe'
$models='F:/AppDevelopment/Models'
$qa='F:/AppDevelopment/Tools/asf-qa-venv/Scripts/python.exe'
npm test
# Fresh generation only, after preparing a separate $run with before/:
# python -X utf8 scripts/prompt-quality/short_run.py --root $run --prior $prior --engine $engine --models $models
# python -X utf8 scripts/prompt-quality/short_run.py --root $run --prior $prior --engine $engine --models $models --confirmation
python -X utf8 scripts/prompt-quality/short_compare.py --root $run --prior $prior --facts $facts --dist dist --output $out
& $qa -X utf8 scripts/prompt-quality/verify_fact_workbench.py --root $run --prior $prior --facts $facts --comparison $out
python -X utf8 scripts/prompt-quality/short_controls.py --dist dist --output "$out/short-controls.json"
python -X utf8 scripts/prompt-quality/verify_fact_mutations.py --dist dist --output "$out/existing-controls.json"
~~~

---
name: asf-context-handoff
description: Use when joining ASF from a new account or machine, resuming a milestone, recording development session results, or synchronizing project context and evidence.
---
# ASF context handoff
From the checkout read AGENTS.md and run python scripts/context_sync.py bootstrap. Confirm current user scope and semantic alignment before start --task. Read Context/PUBLISHED_STATE.md, current plan, prior checkpoint and acceptance record only as relevant; use onboard for full audits. The portable Milestones directory is a document mirror; inspect current source and local QA/Release where available before claiming runtime verification.
- Compare branch, HEAD, version and uncommitted files. Preserve unrelated working changes, including M29 if still in progress. On a new machine explicitly identify local-only data that is absent and ask for it only when the task requires it.
- When project functionality/architecture changes, update the corresponding Context documents and milestone record. At session end run python scripts/context_sync.py finish --summary "<work/outcome>" --next "<next action>" --verification "<actual tests and results>" followed by python scripts/context_sync.py verify.
- Check the generated snapshot is fresh. CURRENT_STATE.md/json belong to the checkout; do not publish them. Review mirrored files and Sessions records for private content before authorized commits. Never infer an accepted milestone from an incomplete QA log.
- For Windows context scheduling use scripts/install_context_refresh.ps1 only when authorized. Verify the task's run result. A scheduled refresh cannot infer decisions or unrecorded test outcomes; session notes carry those.

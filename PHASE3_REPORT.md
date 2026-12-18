# Phase 3 verification checkpoint
- Rust tests: 20 passed, 0 failed.
- Desktop build: 21.68 seconds, 21319168 bytes.
- Offline preview and disabled cloud guard verified using Windows UI Automation.
- Local Qwen add function: correct, 17.43 seconds, sampled engine working set peak 1680.67 MiB (500 ms sampling).
- Idle Studio working set 389.14 MiB, private bytes 138.41 MiB, 8 processes. Not a matched repeated benchmark.
- Cloud live requests remain disabled by default; no live provider acceptance test performed.
- Remaining: explicit confirmation UI validation, live provider acceptance with user approval, reproducible build and repeated resource measurements.

## Workflow draft acceptance
- Commit 23c3e4c: Rust 27/27, TypeScript and JavaScript checks passed.
- Windows debug build completed in 94.10 seconds.
- UI regression completed in 23.93 seconds: saved draft, restarted, retrieved content; SQLite read-only query confirmed persistence. Workflow remained Plan and draft verified=false.
- Draft entry is manual; automatic AI output provenance and verified test evidence remain pending.

### Desktop self-test acceptance
Checkpoint 8e8ffe8: TypeScript build and 29 Rust tests passed. Desktop UI rejected unapproved execution and returned accepted=true, passed=29, failed=0, exit_code=0, elapsed_ms=163112. Sampled linker working set reached 1327038464 bytes; not a measured peak. Previous 600s timeout did not recur. Cache reuse across repeated runs remains to be measured. Scope: Studio only; no external project evidence or live cloud verification.

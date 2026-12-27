---
name: asf-security-audit
description: Use when assessing ASF's generated-code sandbox, dependency vulnerabilities, cloud credentials and consent, untrusted input, archive integrity, or release security.
---
# ASF security audit
Inspect the active commit and scope. Map trust boundaries across frontend IPC, Rust validation, Python AST gate, AppContainer/Job Object, filesystem, SQLite, handoff and HTTPS cloud transport. Read Context/ARCHITECTURE.md and the relevant source.
- Preserve capability-free AppContainer, time/output/resource bounds, child secret stripping, canonical-path checks and cleanup/recovery. Never test against live user files or send a paid cloud request without authorization.
- Use fixture-based negative tests: traversal/reparse points, tampered archive/manifest, denied network/child process, excessive output, timeout and interrupted sandbox recovery. Confirm failure leaves release heads, budgets and the prior workspace consistent.
- From the repo run cargo audit --file src-tauri/Cargo.lock; cargo deny --manifest-path src-tauri/Cargo.toml --locked check advisories; npm audit --audit-level=high. Run Bandit against Python worker files if available. Treat static findings as evidence to triage, not automatic proof of exploitable behavior. Review advisory applicability, dependency path and remediation separately; never change a lockfile just to make a scan green without scope and testing.
- Report each finding with affected component, severity, evidence, reproduction and a fix or explicit unresolved status. Distinguish audit from an acceptance test or signing verification.

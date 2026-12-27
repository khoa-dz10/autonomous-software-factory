# ASF developer tooling and CI

## Windows development
Use Rust MSVC, Node 24, Python 3.12, WebView2, Git and the existing Qwen/llama.cpp runtime. Optional account plugins GitHub and Superpowers support review/CI and development workflows. The six portable ASF skills live in .agents/skills; Codex can read them in the repository, or copy each skill directory into its skill root for explicit discovery.

Install Rust components with rustup component add rustfmt clippy. For local dependency scans and workflow lint use cargo-audit 0.23.0, cargo-deny 0.22.3 and actionlint 1.7.12 (official upstream release assets, verify SHA-256 against release metadata or build from pinned sources). Run cargo audit --file src-tauri/Cargo.lock and cargo deny --manifest-path src-tauri/Cargo.toml --locked check advisories.

Install QA dependencies into an independent virtual environment:
- python -m venv <qa-venv>
- <qa-venv>/Scripts/python.exe -m pip install -r scripts/requirements-qa.txt

Playwright can use the installed Edge browser (channel msedge) for web QA or install its own browser when required. Native Tauri validation needs the Windows UI and sandbox; browser smoke is not desktop acceptance.

## GitHub Actions
.github/workflows/asf-ci.yml runs on main pushes, pull requests targeting main, and manual dispatch. It runs a standalone Windows source checkout with Node 24/Python 3.12, locked frontend dependencies and Rust tests, builds the desktop binary, and uploads logs. A separate job scans Rust/Node dependencies and reports Python diagnostics. Cloud AI is disabled; no model, API keys, installer distribution or private workspace is required.
Rustfmt, Clippy, Ruff and Bandit are diagnostic steps with continue-on-error during the transition from the existing baseline. The default Rust test/build, npm build/test, cargo-audit, cargo-deny advisories and npm high-severity audit are gates. Use the logs to distinguish a real test failure from runner limitations. Model-dependent ignored tests and native installed-app acceptance still need dedicated isolated fixtures. Never infer a milestone release from CI alone.

## Local verification
Run actionlint .github/workflows/asf-ci.yml, npm test, cargo test --locked --manifest-path src-tauri/Cargo.toml -j 1 -- --test-threads=1, and relevant dependency/security checks. Check Git status before running formatting; do not autoformat unrelated work. Record evidence through scripts/context_sync.py finish.

## Verification record — 2026-12-27
- Tooling commit: 05c32d5f5b64f0c3d882ec64d1d1e1f94715ee0e.
- GitHub Actions run: https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52067232147. Studio Windows regression succeeded: npm build/check, Rust default 70 passed/0 failed/7 ignored, desktop build, Clippy completed (6 production warnings, 7 test warnings including duplicates), artifact uploaded. Rustfmt diagnostic detected existing formatting differences.
- Dependency security job completed with failure and uploaded artifact: Cargo Audit and Cargo Deny advisories detected RUSTSEC-2026-0459 (CVE-2026-119375, CVSS 6.8), libsqlite3-sys 0.35.0 via bundled rusqlite 0.37.0. Patched libsqlite3-sys >=0.39.0 is available via rusqlite 0.41. See https://rustsec.org/advisories/RUSTSEC-2026-0459.html. The local read-only M29 lockfile audit reports the same finding. No dependency upgrade was performed in this tooling task to preserve M29 work. Resolve in an authorized follow-up with migration/regression validation. NPM audit returned zero vulnerabilities; Ruff reported 13 diagnostics and Bandit 9 low-severity findings.
- Local independent M28 checkout: npm test and Rust default tests passed (70/0/7; 314.30 s test execution); Playwright Edge and pytest installed-skill smoke passed; Cargo Deny license inventory completed; Actionlint passed.
- All six skill files passed the skill validator and matched both local installations. A direct GitHub clone verified the complete skill set, workflow syntax and portable context with a clean working tree. GitHub and Superpowers account plugins were confirmed connected. Source hashes of all nine pre-existing modified M29 files matched throughout.
- This record concerns the accepted M28 source baseline and new tooling. It does not establish M29 acceptance, a signed release or live model/cloud/installed desktop QA.

## M29 local verification
Dependency remedy for RUSTSEC-2026-0459: rusqlite 0.41.1 and libsqlite3-sys 0.39.1, fallible_uint restored. Local cargo audit and cargo deny advisories pass; npm audit zero vulnerabilities. Default test 72/0/7; installed M29 UI QA four fixtures pass and preserve SQLite bytes. GitHub CI run 52071263368 completed successfully on b3720aa (72 passed, 0 failed, 7 ignored; Windows build and dependency-security gates passed). Rustfmt, Clippy, Ruff and Bandit remain diagnostic. CI artifacts and local acceptance are recorded in the M29 checkpoint.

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

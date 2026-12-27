---
name: asf-desktop-qa
description: Use when validating ASF Studio GUI behavior, Tauri IPC, Windows AppContainer integration, regression fixtures, or install/restart/uninstall acceptance.
---
# ASF desktop QA
Start with Context/ and the active milestone plan. Identify source version, executable hash, workspace and fixture origin. Prefer a separate Testing workspace and a distinct QA installer identity when verifying an installed build; avoid affecting the user's current install or data.
- Run npm ci only in an isolated checkout when dependencies need reinstalling; npm test checks frontend build and JS syntax. Run cargo test --locked --manifest-path src-tauri/Cargo.toml -j 1 -- --test-threads=1 for default Rust regression. Record ignored cases and include fixture/model-specific cases only when their environment exists.
- For native Tauri use the available Windows UI Automation/Computer Use surface and verify observable controls, IPC outcomes, project switching, restart persistence and error states. Playwright against an ordinary browser can check web behavior but does not replace Tauri/AppContainer verification.
- For acceptance changes test original and revised case expectations, archived cases, old records, Unicode, input streams, invalid relations and invariants in SQLite with read-only queries before/after. Compare checksums where the plan requires read-only behavior.
- Capture exact commands, exit codes, test counts, screenshots and QA workspace identifiers. Separate local UI, hosted CI, model inference, sandbox and installer coverage.

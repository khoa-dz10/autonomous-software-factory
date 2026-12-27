---
name: asf-architecture
description: Use when changing ASF's Rust/Tauri architecture, Engine profiles, IPC, workspace layout, SQLite schema or cross-module contracts. Use for feature design, migration and architecture review.
---
# ASF architecture
Read repository AGENTS.md and Context/ARCHITECTURE.md, FEATURE_REGISTRY.md, DECISIONS.md and the active milestone plan. Inspect the relevant normal entry point in src-tauri/src/main.rs and frontend/main.ts before changing contracts.
- Map the user intent to project/workflow, planner, engine, acceptance/release, handoff, or cloud budget/transport. Reuse existing types, validation, persistence and workspace primitives. Check the embedded Python workers if changing a profile or runtime contract.
- Preserve older SQLite data and project/profile isolation. Schema changes must work on fresh and previously populated workspaces. Consider an interrupted operation and a retry under the existing lock; do not infer new revision links for legacy cases.
- Keep workspace paths, program artifacts and runtime identities explicit. For release heads, only publish/activate after the correct archive has been qualified and the enabled acceptance snapshot passed.
- Verify frontend IPC shape, normal entry point, error handling, and a representative prior-data fixture. Run the relevant Rust tests and npm test. Record changed contracts, compatibility and tests in Context and the milestone evidence.
Avoid architectural changes for ordinary documentation or a scoped bug fix unless needed for correctness.

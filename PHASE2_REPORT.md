# Studio phase 2 acceptance
Date: 2026-12-18
Architecture: Rust / Tauri / TypeScript / SQLite
Tests: 3 passed, 0 failed; desktop valid creation, invalid name, duplicate rejection, restart persistence verified.
Debug executable: 14358016 bytes; build 41.23 s.
Python MVP: API 10 requests mean 23.2974 ms; UI ready 3771 ms; backend 10.27 MiB; Edge isolated profile 883.85 MiB; total 894.12 MiB.
Tauri: UI ready 3104 ms; 8 processes 360.33 MiB working set; after 5 s 359.48 MiB; cumulative CPU 2.140625 s unchanged over 5 s.
Limitations: separate single startup observations, shared working-set pages may be counted twice; CPU totals not directly comparable; debug build; Edge fresh profile. No generalized performance guarantee.
QA project retained: StudioQA_20261218121004.
Functional acceptance passed; preliminary resource comparison recorded. Repeat matched benchmarks and release packaging in subsequent work.
PhotoLook untouched.

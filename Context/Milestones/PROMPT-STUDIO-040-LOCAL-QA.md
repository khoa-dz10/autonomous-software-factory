# Prompt Studio 0.40.0 — Update 1

Main base 9c835b8; source branch prompt-studio-040, implementation 5597ce5. Product name approved by project owner. This release integrates the cumulative continuation, prompt quality, reliability, result recovery, source fact recovery and short-output improvements from six local tasks.

## Local verification

- npm test passed: frontend, languages, guidance, validation, manual acceptance, continuation and compatibility.
- Edge 5/5 scenarios; 13/13 governance tests and 7/7 benchmark unit tests passed.
- Paired replay of 87 stored model responses: 51/51 archived, 36/36 new after user-reviewed proposals; 87/87 browser parity, 600 deterministic controls passed. No new model inference or paid API; these results are replay evidence for supported tasks.
- Native WebView2: guided continuation and save/reload, JSON/CSV/schedules, typed arrays, short posts and language collision; source result and manual verdict preserved, manual override invalidates proposals.
- Initial Windows x64 NSIS built successfully, product metadata Prompt Studio 0.40.0. Initial installer unsigned. SHA-256 e5dee879e5d21061772e21e00998c8754415cf68457ea7fe879fa7fba48a0483.
- Initial installer installed at F:/Test/Prompt Studio, verified Windows registration and Start Menu shortcut. Installed executable hash 77c12bf6d38988cf8352405e2410b09103bda6dd62eceb3b37ed141c91c12761 differs from source build only by the three-byte NSIS bundle marker.
- Existing workspace and two projects retained, SQLite integrity check passed with identical logical dump hash; two original WebView local storage entries retain identical hashes. Previous 0.39.0 app registration removed after verification without deleting data; backup retained in local QA folder.
- GitHub repository renamed with original repository identity preserved. Pull request #3.

## Scope

Internal storage names, existing Tauri bundle identifier, v1 record format and historical ASF labels serve backward compatibility. Local rules support the explicit input patterns documented by the six milestone reports. Independent review of open-ended outcomes, user effort and longer context remains a next-stage goal.

## Final acceptance

This snapshot records initial build, install and prompt QA evidence before the final English and Vietnamese self-test label cleanup. Final package hashes, regression and install results are recorded in the release. Final regression and publication status are recorded in the [0.40.0 release](https://github.com/khoa-dz10/prompt-studio/releases/tag/prompt-studio-v0.40.0) and [PR #3](https://github.com/khoa-dz10/prompt-studio/pull/3).

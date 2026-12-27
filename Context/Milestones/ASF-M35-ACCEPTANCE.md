# M35 — Nghiệm thu Studio 0.30.0-alpha

Đã nghiệm thu phát triển, CI và bộ cài Windows x64, công bố qua [GitHub Release asf-m35-v0.30.0](https://github.com/khoa-dz10/autonomous-software-factory/releases/tag/asf-m35-v0.30.0). Mã nguồn và tag 764d888ea976d7992218d40a0e207f95820a42c2.

| Hạng mục | Kết quả |
|---|---|
| Frontend | npm test đạt trên commit nguồn. |
| Edge M35 | Exact suite/case request, source identity, exit/Unicode difference, raw CRLF và literal HTML, rỗng/thiếu, pending update khi mở lại, error/retry, wrong identity, filter hide/show và async refresh/project race đạt. Shared release case renderer đạt. |
| Hồi quy Edge | Bộ lọc M34/M33 và 17 cặp expectation M32 đạt. |
| Rust | Ca reusable_acceptance_suites_compare_and_preserve_versions mở rộng đạt. Mặc định cục bộ 72/0/7, 309.98 s; CI 72/0/7, 255.37 s. |
| Lease | Kiểm tra thật khóa tệp Windows đạt. |
| GitHub CI | [CI 52139575432](https://github.com/khoa-dz10/autonomous-software-factory/actions/runs/52139575432) đạt 2/2 job. Artifact 17989145872 và 17987388381 tải và kiểm chứng digest/nội dung. |
| Chẩn đoán | Cargo Audit, Cargo Deny và npm audit đạt. Ruff 13 chẩn đoán, Bandit 9 thấp/0 vừa/0 cao, Clippy 6 cảnh báo ứng dụng/7 test; Rustfmt chẩn đoán. |
| Bộ cài | NSIS Windows x64 4,442,570 byte, Authenticode NotSigned, SHA-256 e3ea9331979f4760f12b7ab13a4ae005c4468ac47d8d98e9405eba266ce31694. |
| Payload | NSIS 665 dòng, chỉ PRODUCTNAME và BUNDLEID khác nhau; CRC hợp lệ. Payload 16,699,392 byte trùng cả hai gói và bản đã cài, SHA-256 c0a46ef106cfa57deaf6192b9c0c7497229b0a94b8145636ee0c699b0f6c3d04. |
| Native QA | Gói QA định danh riêng, 12 lượt mở trên 6 workspace, 5 chi tiết suite M35, 17 quan sát M34, 11 quan sát M33 và 8 cặp luồng M32 đạt. Version 0.30.0 theo registry/metadata. |
| SQLite | Sáu fixture SHA-256 trùng baseline, integrity_check OK, foreign_key_check 0 hàng và revision giữ nguyên. |
| Cài/gỡ | Gỡ QA thành công. Đăng ký, tệp thực thi và uninstaller bản hiện hữu 0.13.0, SQLite gốc trùng trước/sau. |
| Công bố | Release ID 499787856, prerelease alpha, thời điểm 2026-12-27T16:59:53Z. Tải công khai bộ cài và SHA256SUMS.txt khớp hash. |

## Hợp đồng và kiểm chứng
- IPC engine_suite_case_details(name,suiteId,caseId) SQLite read-only, exact case/suite cùng project/profile và release run/hash. Preview chỉ đọc khi project/profile/run/hash khớp. Historical suite panel cũng giới hạn preview payload theo identity. Schema, release gate, revision và M34 summary giữ hợp đồng.
- Backend trả expected/actual, difference, status/reason và source IDs. Chỉ normalize actual để so sánh. UI hiển thị raw, empty và Not recorded riêng. Mỗi lần mở truy vấn lại, output cũ được bỏ nếu row bị refresh hoặc project thay đổi.
- Rust test: passed, failed (stdout/stderr), pending trước recovery, interrupted sau recovery, skipped, archived/old suite ngoài 10 mục, wrong project/case/suite và sai project/profile/run/hash preview. Kiểm tra byte SQLite giữ nguyên khi đọc.
- Sáu workspace history/manual/chain/equal/filters/results là bản sao đã kiểm định M34. Trong results, qua UIA mở case 12 Failed (suite 6 cũ), 19 Passed, 15 Error, 16 Interrupted và 17 Skipped. Đối chiếu exact source IDs, status/reason, expected/actual exit/stdout/stderr, difference và ẩn/hiện qua filter với truy vấn SQLite độc lập. Ca 18 và 101/102/103 không hiện nút khi chưa có result. Kết quả hai lượt giống nhau. Pending và exit mismatch được kiểm tra ở Rust/Edge.
- QA cuối đạt ngay trên gói chuẩn và QA đã đối chiếu kịch bản và payload. SHA-256 gói QA 7de983f1afd4659621d09c17e034d08f8626bcbd891be07a1d7fde3b1c01eec6.

## Bằng chứng
Testing/ASF-M35/release-qa có suite-browser.py/log, suite-result-details.png, hồi quy Edge, rust-targeted.log, rust.log, installer-build.log, nsis-script-proof.json, nsis-payload.json, qa-bundle-proof.json, pilot-result.json, verification.log, baseline.json, artifact CI và publication.json. Bản lưu Releases/ASF-M35/ASF-0.30.0-alpha.

7 ca Rust bỏ qua cần môi trường model/workspace riêng. Live cloud, upgrade trực tiếp và ký số chưa kiểm định trong đợt này.

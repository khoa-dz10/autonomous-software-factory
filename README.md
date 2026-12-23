# Autonomous Software Factory

Autonomous Software Factory (ASF) is a Windows desktop app for building,
testing, and managing releases of small software projects.

## Install on Windows

Build the installer from this repository. Install Git, Node.js with npm,
Rust with the MSVC toolchain, Visual Studio Build Tools with the **Desktop
development with C++** workload, Microsoft Edge WebView2 Runtime, and
Python 3.12 or newer before starting.

Open PowerShell and run:

```powershell
git clone https://github.com/khoa-dz10/autonomous-software-factory.git
cd autonomous-software-factory
npm.cmd ci
npx.cmd tauri build --bundles nsis
```

Open the `*-setup.exe` installer in
`src-tauri/target/release/bundle/nsis/`. The installer installs ASF for the
current Windows user. Launch **Autonomous Software Factory** from the Start
menu. The app can create a workspace in local application data, or you can
choose an empty folder using the `STUDIO_WORKSPACE_ROOT` environment variable
before launching.

Local AI features require a compatible model and llama.cpp, supplied
separately in the workspace's `Models` and `Tools/llama.cpp` directories.

## M20 saved comparison reports catalog

Use **Refresh comparison reports** to scan `Releases/asf-comparisons` in the
current workspace. Each saved report is verified against its `ASF-COMPARISON-V1`
SHA-256 folder name. Invalid reports display an error independently of the
other entries. Temporary and unrelated names are ignored. Choose **View report**
on an intact entry to re-verify its fingerprint and read `report.txt` inside
Studio. The list refreshes after exporting a report.

## M19 export comparison report

After comparing two saved handoffs, choose **Export comparison report**. Studio
rechecks both handoff SHA-256 fingerprints under the workspace lock and saves
`comparison.json` and `report.txt` under `Releases/asf-comparisons/<report-sha256>`.
Exporting the same intact pair again verifies and reuses the saved report. If an
existing report directory has been edited, move it before exporting again.
Reports verify stored bytes against their folder fingerprints. Confirm those
fingerprints with the senders for provenance.

## M18 compare saved handoffs

In Received handoffs or Archived handoffs, choose **Set baseline** on one
handoff and **Compare with baseline** on another. Studio rechecks both
fingerprints and displays the publication evidence and exact file differences.
The baseline stays selected while you switch catalogs. Use **Clear baseline**
to reset the selection. Comparison checks content against the stored
fingerprints. Confirm those fingerprints with the senders for provenance.

## M17 archive and restore received handoffs

Choose **Archive handoff** in Received handoffs to move the whole saved
directory to Releases/asf-archived. Use **Show archived handoffs** and
**Restore handoff** to return it to Received handoffs. Both catalogs show
the current integrity of the retained bytes. A destination conflict
leaves both directories in place. If you receive an already archived
handoff again, use Restore handoff to bring it back.

## M16 received handoff catalog

Use **Refresh received handoffs** to scan the current workspace's
Releases/asf-received directory. Each saved handoff is verified against its
folder fingerprint. Invalid handoffs display an error independently of the
other entries. Temporary and unrelated names are ignored. **Use stored
details** fills the existing Verify handoff form with the saved path and
fingerprint. Confirm the fingerprint with the sender to establish its source.
The list refreshes after saving a handoff.

## M15 save a received handoff

Use **Verify and save handoff** with the local source folder and the SHA-256
received from the sender. Studio verifies the original four files again and
stores their exact bytes under Releases/asf-received in the current workspace,
using the full handoff SHA-256 as the folder name. A second save confirms an
existing intact copy. Move a modified destination before saving a new copy.
Saved handoffs remain independent of the project's active release.

## M14 verify a received handoff

After **Export run**, provide the handoff directory and share the displayed
handoff SHA-256 through a trusted channel. On the receiving computer,
enter the local folder and that SHA-256 in **Verify a received handoff**.
The check uses the four exported filenames and their exact bytes. Studio
reads the files to verify them without executing the package or accessing
the source workspace. Preserve the files as exported, including line endings.

Format V1 is SHA-256 over the ASCII prefix ASF-HANDOFF-V1 followed by a NUL.
Append the archive, manifest.json, verification.json, and README.txt in that
order. For each file append the filename byte length (unsigned 64-bit big
endian), UTF-8 filename, file byte length (same encoding), then file bytes.
The expected fingerprint must come from a trusted source.

## M13 export a published release

Choose **Export run** under **Published versions**. Studio verifies the
published archive and manifest and writes a complete handoff under the
project's release/asf-exports directory. The handoff includes the runnable
zipapp, original manifest, verification summary of the original publish
operation, and a profile-specific example command. Exporting a version
again verifies and reuses an intact handoff. If the handoff has been edited,
move the existing directory before requesting a fresh export.

## M24 inspect failed release cases

In **Release history**, choose **View results for case** on a failed case to
see the expected and actual exit code, standard output, and error output.
The values come from that release attempt and remain available after the
case is revised or archived.

## M23 revise saved expectations

Choose **Revise expectations for case** on an enabled case and update the
expected result. Saving creates an enabled replacement with the same input,
name, and origin run and archives the previous case. Earlier release and
suite results keep their original case IDs.

## M22 acceptance cases before first publish

From a build marked accepted, choose **Add acceptance case for run**. Enter
the input and expected result, then choose **Save acceptance case**. Enabled
cases apply to publish and activation for the project's profile. If a case
fails, the release history keeps its verdict. Archive an incorrect case and
save its replacement before retrying. The exported verification summary
records the first successful publish and its acceptance result.

## M12 acceptance gate for release operations

Publishing or activating a version runs the built-in qualification, followed
by every enabled acceptance case for the project's profile. The selected
cases and their expectations are captured at the start of the release
operation. All cases run against the exact qualified archive in AppContainer.
A mismatch or infrastructure error prevents publishing or changing the active
version. An application error can pass when its exit and output match the
case expectations.

Review the gate verdicts in **Release history**. Archive or restore cases
through the acceptance case list before retrying a release. Each attempt runs
fresh checks, and prior evidence remains in the operation history. If no
cases are enabled, the original qualification applies. A failed or
interrupted operation preserves the prior active version. Gate evidence is
recorded with the release operation and stored as acceptance-gate.json.

## M11 reusable acceptance cases

Choose **Preview run** on a published version, enter input, and fill in
the acceptance case name, expected exit, standard output, and error output.
**Save acceptance case** stores the input and expectations locally. Choose
**Run acceptance suite for run** on a published version to run every enabled
case for that project's profile. Each verdict links to the actual sandboxed
preview. Comparison is exact after CRLF normalization and removing at most
one final newline from each string.

Mismatch produces a failed case and the suite continues. An infrastructure
error stops the remaining cases, which are recorded as skipped. Archive a case
to exclude it from later suites; restore it to include it again. Cases and
suite evidence survive restart. A suite never changes the active release.
Up to 10 cases per profile can be enabled, with up to 50 stored cases per
project. Saved inputs and output may contain your data and remain in the
local workspace.

## M10 preview a published application

Choose **Preview run** on an integrity-verified published version in
**Automatic development**. Enter profile-specific input and select **Run in
AppContainer**. Calculator and temperature inputs are finite numeric
values; text accepts up to 2 KiB UTF-8, and CSV accepts up to 64 KiB of
pasted content including the configured header. The CSV field accepts
content instead of a local file path.

Studio validates the published archive and its accepted manifest, then runs
the exact copy in AppContainer using the embedded worker and a five-second
application deadline. Output, application exit code, version digest, input
digest, and sandbox evidence are recorded locally. Output may contain input
data. Temporary request and CSV files are removed after execution or
recovery. Preview history survives restart and leaves the active release
pointer intact. The preview requires no AI inference or cloud request.

## M9 requirements planning and approval

Select a project in **Automatic development**, then choose **Analyze project
requirements**. The local model selects a supported CLI contract from the
project goal. Its response is constrained to a small JSON grammar and
validated against the supported profiles and CSV settings.

Review the proposed contract and choose **Approve and build plan** to start
development. The approved plan is bound to the project goal and consumed
once when the engine creates its linked run. Unsupported or rejected
proposals cannot start a build through the approval workflow. The plan
history records its status and linked execution; the released package
manifest carries the approved plan provenance.

Planning and manual builds can use calculator, temperature, text and
configurable CSV report contracts.

## M8 persistent cloud budget

Under **Local AI / Cloud budget**, enter a concrete provider model, the
workspace token cap, USD cap, and verified input/output USD rates per million
tokens. Save the policy before requesting an offline quote. Amounts are
stored as integer micro-dollars. The budget is cumulative within the selected
workspace and persists across restart and policy changes.

A quote estimates input from UTF-8 bytes plus framing allowance and reserves
up to 512 output tokens. It expires after five minutes. A live request must
match the quote, policy, provider, model, and prompt and passes a durable
one-time reservation before transmission. Failed or interrupted requests
retain their reservation. Higher observed usage is accounted for
conservatively. History records status, token counts, and costs without
storing the prompt text or credentials.

Cloud networking is disabled by default. Live calls require the existing
environment configuration, API key for the selected provider, and explicit
confirmation of the exact prompt. The local estimate is a workspace spending
gate and actual provider billing can differ. Check current provider pricing
and set spending controls on the provider account.

## M7 Windows installation

The 0.3.0 NSIS installer installs Studio for the current Windows user. It
contains the desktop interface and the trusted Python workers. It requires an
existing WebView2 runtime and Python 3.12 or later. The AI model and llama.cpp
runtime are supplied separately in the workspace (`Models` and
`Tools/llama.cpp`).

Launch Studio normally to open an existing `F:\AppDevelopment` workspace, or
choose an absolute workspace explicitly with
`studio.exe --workspace "F:\ASF Workspace"`. The
`STUDIO_WORKSPACE_ROOT` environment variable is another way to choose a
workspace. If none is configured and the existing default workspace is
unavailable, Studio creates a workspace under its local application data
directory. A new workspace must be empty or previously initialized by Studio.

The installation panel displays the running Studio version, workspace,
Python readiness, and embedded worker status. The source self-test requires
the development workspace and Cargo. Generated projects, SQLite history,
lessons, and releases stay in the selected workspace, independently of the
installed executable. For upgrades and local rollbacks, close Studio and run
the desired installer. Keep the workspace outside the installation directory
when uninstalling.
When preserving a workspace under Studio's application-data directory, leave
the installer's optional **Delete app data** checkbox unchecked.

## M6 configurable CSV report versions

In **Automatic development**, select a project, enter the CSV numeric column
and decimal places, then choose **Build CSV report**. A column must begin with
an ASCII letter and contain at most 32 ASCII letters, digits, or underscores.
Decimal places may range from 0 to 4.

The engine records the specification in its plan and verification evidence.
The generated presentation follows the requested precision; the trusted CSV
reader selects the requested column and rejects missing or duplicate headers.
Each version is tested with independent numeric values and a decoy column.

Publishing and activating use the exact specification recorded when that run
was accepted. The published version list displays both settings. Existing
M4/M5 packages qualify using their original value-column, two-decimal contract.

## M5 published versions and rollback

Open a project in **Automatic development**. Accepted runs have a **Publish run**
button. The engine copies the exact recorded archive into a separate release
operation directory, checks its SHA-256, source hashes, archive members, and
trusted entrypoint, and reruns the profile's package tests plus an additional
qualification case in AppContainer.

Published versions are listed per project and profile. Publishing makes the
qualified version active. Select **Activate run** on a previous published
version to requalify and roll back the active pointer. A failed qualification or
interrupted operation leaves the previously active version selected. Every
operation is recorded in SQLite, including failure and recovery evidence.

Each published version has a standalone Python zipapp, `manifest.json` and
`qualification.json` under the project's `release/asf-operations` directory.
The published version list verifies the current archive digest. An altered
archive cannot be activated. The engine retains its original generation
history and verified lessons.

## M4 multi-module CSV reporting

Choose a project and click **Build CSV report** in **Automatic development**.
The engine stores a plan and generates analysis.py and presentation.py through
separate local model calls. Each module is validated and unit-tested in the
AppContainer; a failed module may be regenerated or repaired once while the
previously verified module is reused with its original hash.

The trusted CLI assembles the two modules, checks real CSV inputs, packages
csv-report.pyz, and independently verifies the archive in AppContainer.
Run the resulting package with `python csv-report.pyz sample.csv`. The CSV must
contain a column named `value` with finite numbers. The report prints count,
total, minimum, maximum and average. Module plans, evidence and repaired-module
knowledge persist with the project.

The AppContainer worker durably records its unique profile, runtime directory,
and active child PID before execution. The engine recovers interrupted leases
under its exclusive workspace lock, removing the exact owned profile and
staged files before another run starts.

## M3 application profiles and Windows isolation

From **Automatic development**, choose the project and click **Build Calculator CLI**,
**Build Temperature converter**, or **Build Text utility**. The engine uses the existing
local model with a profile-specific contract and test suite. It records each
attempt, the selected profile, and a verified package in the project history.

Model-generated candidate and package tests run inside a temporary Windows
AppContainer without network capabilities, with a read-only staged Python
runtime, child-process restriction, and an outer resource-limited Job Object.
The engine checks the process token and runs isolation probes before testing.
Any sandbox failure blocks execution and release.

Requires Windows and a Python 3.12 or later installation (set
`STUDIO_PYTHON_PATH` to the absolute python.exe path if necessary). AppContainer
runtime files are staged locally from that installation and removed after the
worker finishes normally. Each verified package remains under the project's
`asf-runs` directory.

## M2 automatic development

Use the desktop app to create a project with a calculator goal, then choose
**Build calculator** in the **Automatic development** panel. The local model
generates one constrained calculator function. The engine verifies the code,
runs six fixed functional tests, and tries one repair or regeneration if needed.
Accepted candidates are packaged as a Python zipapp and tested again. Project
runs and accepted repair lessons are recorded in SQLite and survive restart.

Each attempt has its own folder in the project's `asf-runs` directory. A failed
attempt leaves no accepted package. For calculator execution, Python 3.12 or
later must be available on PATH or configured by absolute `STUDIO_PYTHON_PATH`.

## Desktop build

Build the frontend with `npm.cmd test` and the Windows desktop executable with
`cargo build --locked --offline --manifest-path src-tauri/Cargo.toml -j 1`.
The executable is `src-tauri/target/debug/studio.exe`.

The default workspace is `F:\AppDevelopment`; use `STUDIO_WORKSPACE_ROOT` for an
existing alternate workspace with the same directory structure.

## M1 end-to-end calculator sample

From this directory on the configured development machine:

1. Build the harness with `cargo build --locked --offline --manifest-path eng-m1-sandbox/Cargo.toml -j 1`.
2. Run `python -B eng-m1-sandbox/e2e.py "Create a simple four operation calculator" --release`.

The existing local Qwen model supplies the calculator implementation. The runner
validates it, runs six functional tests, and produces a verified Python zipapp in
the workspace's `Releases/ASF-M1` directory. The zipapp needs Python 3.12 or later.
Verified repair knowledge is read from `Knowledge/asf-m1.sqlite3`.

The sample accepts a bounded calculator language. Cloud access is disabled by
default. The desktop app retains its separate project and workflow interface.

## Legacy browser prototype

Run `python app.py` and open http://127.0.0.1:8765.

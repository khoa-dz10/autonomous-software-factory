[Tiếng Việt](README.md) · [English](README.en.md)

# Prompt Studio

**AI contributors** must read [AGENTS.md](AGENTS.md) and the [scope restrictions](Context/FEATURE_REGISTRY.md) before editing. Prompt Studio focuses on prompts, plans, context and evaluation for external AI. Prompt Studio 0.41.0 opens on Compose. Describe an idea, generate and copy a prompt, then use Evaluate and Records. Existing utility panels are in Tools. The following describes historical Studio capabilities.

## Check short posts and JSON arrays in Prompt Studio

Enter either request in **Compose** and press Ctrl+Enter. Paste the response into **Evaluate** to compare the original with the proposed correction. You decide whether to accept it.

- Viết bài đăng giới thiệu sổ tay bìa tím dành cho sinh viên. Tối đa 16 từ. Kết thúc bằng một câu hỏi. Không thêm giá hoặc khuyến mãi.
- Return only raw JSON array. Use the numbers 19, 0, -3, 19 in that order. No Markdown.

For supported requests, Prompt Studio can form a Vietnamese question from the product and audience or restore the order, types and duplicates of a flat array. [Local evaluation](Context/Milestones/ASF-SHORT-OUTPUT-001-LOCAL-QA.md).

## Start using Prompt Studio

1. Enter an idea in **Compose**, answer any clarifying questions.
2. Review and copy the prompt to your chosen AI.
3. Paste the response in **Evaluate**, inspect criteria and proposals.
4. Accept or request changes to generate a continuation prompt. Save the record to resume later.

Historical utilities are in **Tools**.

## Plan and project context (Update 2)

- Open **Plan & context**, create a named project from the current draft, then select it to autosave and resume its session.
- Record a project summary, confirmed decisions and next action. Add plan steps or suggest an editable outline. Each step includes a deliverable, acceptance criteria, status and evidence.
- Compose for a selected step; a session checkpoint preserves the previous draft. Save and restore checkpoints, or export project JSON for backup and transfer.
- Click **?** beside editable fields for bilingual field instructions, examples and optionality.

Projects use device-local WebView storage, with a browser-dependent quota. Existing v1 records and the manually saved draft remain supported. Export project JSON for long-term backups.

## Update 3 candidate · 0.42.3

In the project plan, pin completed steps to retain their full evidence. Select **Include only pinned steps in prompt history** to omit other completed steps. Without pins this removes all completed history.

Record one status per line in confirmed decisions or completed step evidence, e.g. `GUI: untested` and `Preview: passed`. Include the report reference on the following line. Paste the original AI output in Review. A conflicting claim blocks acceptance. Verify each item against its own report.

[0.42.3 evaluation](Context/Milestones/PROMPT-STUDIO-0423-ACCEPTANCE.md). The download section below refers to the earlier public prerelease.

## Install on Windows x64

Download Prompt Studio 0.41.0 and the checksum file into one folder. If upgrading from ASF 0.39.0, install Prompt Studio, open it and verify your existing projects and records before uninstalling the old package. Keep application data during uninstall.

- [Prompt Studio 0.41.0](https://github.com/khoa-dz10/prompt-studio/releases/tag/prompt-studio-v0.41.0)
- [Prompt-Studio-0.41.0-setup.exe](https://github.com/khoa-dz10/prompt-studio/releases/download/prompt-studio-v0.41.0/Prompt-Studio-0.41.0-setup.exe)
- [SHA256SUMS.txt](https://github.com/khoa-dz10/prompt-studio/releases/download/prompt-studio-v0.41.0/SHA256SUMS.txt)

In that folder, run:

```powershell
Get-FileHash .\Prompt-Studio-0.41.0-setup.exe -Algorithm SHA256
Get-Content .\SHA256SUMS.txt
```

Compare all 64 digits before opening the installer. This unsigned alpha installs for the current Windows user. Install Microsoft Edge WebView2 Runtime and Python 3.12 or later.

Starting with M39 (0.34.0-alpha), select **Tiếng Việt** or **English** in setup. The uninstaller uses the saved installer language. Studio starts in Vietnamese on first use. At the top of the window, set **Ngôn ngữ** to **English**. Studio remembers this preference independently.

## Create and check a project

1. Enter a project name and goal, then choose **Create scaffold**. Start with a calculator that accepts two numbers and an operation.
2. Open the project, choose a profile and review the generated plan. Run the tests, inspect evidence and approve each workflow stage when it meets the requirements.
3. In **Acceptance cases**, record representative inputs and expected exit codes, standard output and error output. Run the suite and inspect failures. When revising a case, compare the old and new expectations before saving.
4. In **Published versions**, export the run and share its SHA-256 separately. Use **Verify a received handoff** to check a received package. Choose one stored handoff as the baseline to compare files and export a report.

## Choose how AI responds

1. Under **Local AI**, choose a **Workflow**, or load a project workflow and select **Prepare AI task**. The selected phase contributes guidance to the prompt. **View original skill** shows the original text.
2. Review the selected project. Select **Clear** to omit project metadata. Switching interface languages translates the suggested prompt until you edit it. Text you enter stays as written.
3. Leave **Reply language** on **Follow the prompt** to use your own instructions, or choose **Tiếng Việt** or **English** to append a reply request. The model may respond in another language. Studio preserves the exact output.
4. In M40 (0.35.0-alpha), select **Preview AI task** to review the prepared prompt, UTF-8 byte count and recommended route. Preview again if the draft changes. Preview only reads routing data.
5. In M41 (0.36.0-alpha), select **Estimate cloud cost** to inspect projected tokens, USD and remaining budget under the saved policy. This does not create a quote.
6. Starting with M42, under **Plan similar runs**, enter 1 to 100000 runs to see total cost, the limiting budget and any shortfall. Capacity includes the current task at the same prompt, model, saved rates and output limit. Editing the count recalculates locally. **Run task** runs once.
7. Select **Run task**. The router recommends cloud for complex tasks, prompts over 3,000 UTF-8 bytes, or design, planning, review and verification. Set a budget policy and select **Create offline quote** to inspect costs. To send, select **Request live API after confirmation**, then check the provider, model, reservation and full prompt in the dialog. Cancel to stop at the quote.

**Cloud accounting details (M43).** Select a recent accounting record to inspect reserved and accounted amounts, reported token usage, and provider-reported cost when available. Select **Refresh cloud accounting** to reload records.

For a local example, select **General**, clear **Complex task**, enter `List two tests for division by zero.` and select **Tiếng Việt** as the reply language. Review the route and output. Local inference requires these separately supplied workspace files:

- `Models/qwen2.5-coder-1.5b-instruct-q4_k_m.gguf`
- `Tools/llama.cpp/llama-cli.exe`

## Build and test from source

Install Git, Node.js with npm, Rust MSVC and Visual Studio Build Tools with **Desktop development with C++**. In PowerShell:

```powershell
git clone https://github.com/khoa-dz10/prompt-studio.git
cd prompt-studio
npm.cmd ci
npm.cmd test
cargo test --locked --manifest-path src-tauri/Cargo.toml -j 1 -- --test-threads=1
npx.cmd tauri build --bundles nsis
```

The current-user installer is in `src-tauri/target/release/bundle/nsis/`. Native sandbox tests require Windows. Use `STUDIO_WORKSPACE_ROOT` to select a dedicated workspace before launching Studio.

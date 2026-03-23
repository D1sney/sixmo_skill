# Sixmo Runner

`Sixmo Runner` is a local tool and skill for completing the test flow at `https://sixmo.ru/`, uploading the required file on step 2, and returning the final identifier.

It is built as:

- a deterministic local CLI
- a Codex-compatible skill wrapper
- a backend that an external agent can call through shell commands

## What It Does

- starts a sixmo flow
- keeps the session cookie, `flowKey`, and `csrfToken`
- waits for delayed steps with `pending/retryAfterMs`
- handles random field order
- uploads the required file on step 2
- returns the final `finalIdentifier`

## Requirements

- Node.js 24+
- npm
- local access to this repository

## Quick Start

```powershell
npm install
npm run smoke
```

This runs the flow with the example input and writes the result to stdout.

## Run With Your Own Input

```powershell
npm run sixmo -- --input examples/run-input.json --output run-output.json
```

Example input: [examples/run-input.json](C:/Users/ivan3/OneDrive/Desktop/sixmo/examples/run-input.json)

Important fields:

- `artifactPath`: local path to a `.txt`, `.md`, or `.json` file for step 2
- `answers`: optional overrides for text fields by field name
- `selects`: optional overrides for select fields by field name, using option label or option value

Example artifact: [artifact.txt](C:/Users/ivan3/OneDrive/Desktop/sixmo/examples/artifact.txt)

## Output

The runner always prints JSON to stdout.

If `--output <path>` is provided, the same JSON is also written to that file.

Successful output shape:

```json
{
  "ok": true,
  "mode": "api",
  "flowId": "f08681e0cd09609db68755ff",
  "finalIdentifier": "493510BF456F",
  "completedAt": "2026-03-23 06:34:40 UTC"
}
```

## Install the Codex Skill

The repo-local skill is here:

- [skills/sixmo-form-runner/SKILL.md](C:/Users/ivan3/OneDrive/Desktop/sixmo/skills/sixmo-form-runner/SKILL.md)

To install it for Codex:

```powershell
New-Item -ItemType Directory -Force "$HOME/.codex/skills" | Out-Null
Copy-Item -Recurse -Force ".\skills\sixmo-form-runner" "$HOME/.codex/skills\sixmo-form-runner"
```

Installed path:

```text
%USERPROFILE%\.codex\skills\sixmo-form-runner
```

After installation, open a new Codex session and ask it to use `$sixmo-form-runner`.

## Install the Claude Code Skill

Claude Code uses filesystem-based custom skills. According to Anthropic's documentation, Claude Code skills can be installed either:

- at user level: `~/.claude/skills/`
- at project level: `.claude/skills/`

### User-level install

```powershell
New-Item -ItemType Directory -Force "$HOME/.claude/skills" | Out-Null
Copy-Item -Recurse -Force ".\skills\sixmo-form-runner" "$HOME/.claude/skills\sixmo-form-runner"
```

### Project-level install

```powershell
New-Item -ItemType Directory -Force ".\.claude\skills" | Out-Null
Copy-Item -Recurse -Force ".\skills\sixmo-form-runner" ".\.claude\skills\sixmo-form-runner"
```

After installation, open Claude Code in the repository and ask it to use `sixmo-form-runner` to complete the sixmo flow.

## How To Add It to an Agent

### Codex

Install the skill as shown above. The skill instructs Codex to:

1. work from the repository root
2. prepare an input JSON file
3. run the local CLI
4. read the output JSON
5. return `finalIdentifier`

### Other Agents

This project is not locked to Codex.

Any agent can use it if it can:

1. run a local shell command
2. create or edit a JSON input file
3. read the JSON output

Minimal command:

```powershell
npm run sixmo -- --input <path-to-input.json> --output <path-to-output.json>
```

Because the public interface is just `JSON in -> JSON out`, it is suitable for any agent framework that can execute local commands. I verified the backend directly through repeated live runs. I did not test every third-party agent product individually, so compatibility here means command-level compatibility, not vendor-specific certification.

Claude Code fits this model in two ways:

- as a filesystem-based custom skill in `~/.claude/skills/` or `.claude/skills/`
- as a plain local CLI backend invoked from shell

## How To Verify It

Quick smoke test:

```powershell
npm install
npm run smoke
```

Full run with output file:

```powershell
npm run sixmo -- --input examples/run-input.json --output run-output.json
```

If the run succeeds, the output contains a real `finalIdentifier`.

## Logs and Artifacts

By default, the project does not create a separate persistent log file.

Current behavior:

- execution result is printed to stdout
- if `--output` is passed, result JSON is written to the specified file
- manual multi-run artifacts can be stored anywhere you choose, for example `artifacts/run-1.json`

Ignored runtime files and folders are listed in [`.gitignore`](C:/Users/ivan3/OneDrive/Desktop/sixmo/.gitignore).

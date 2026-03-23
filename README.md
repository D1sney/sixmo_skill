# Sixmo Runner

`Sixmo Runner` is an API-first tool for automatically completing the test flow at `https://sixmo.ru/`, uploading the required file on step 2, and returning the final identifier.

## What is included

- deterministic flow runner for `start -> step 1 -> step 2 -> result`
- cookie/session handling
- step polling with `pending/retryAfterMs`
- file upload support
- CLI entrypoint
- repo-local skill wrapper for agent invocation

## Quick start

```bash
npm install
npm run smoke
```

Or run with your own input:

```bash
npm run sixmo -- --input examples/run-input.json --output run-output.json
```

## Input format

See [examples/run-input.json](C:/Users/ivan3/OneDrive/Desktop/sixmo/examples/run-input.json).

Important fields:

- `artifactPath`: path to `.txt`, `.md`, or `.json` file for step 2
- `answers`: optional text field overrides by field name
- `selects`: optional select overrides by field name, either option value or option label

## Output

The runner prints JSON to stdout and can also write it to `--output`.

Successful run example:

```json
{
  "ok": true,
  "mode": "api",
  "flowId": "f08681e0cd09609db68755ff",
  "finalIdentifier": "493510BF456F",
  "completedAt": "2026-03-23 06:34:40 UTC"
}
```

## Skill

The repo-local skill lives in [skills/sixmo-form-runner/SKILL.md](C:/Users/ivan3/OneDrive/Desktop/sixmo/skills/sixmo-form-runner/SKILL.md).

## Install the Skill in Codex

To make the skill discoverable by Codex, copy the skill folder into your user skills directory.

PowerShell:

```powershell
New-Item -ItemType Directory -Force "$HOME/.codex/skills" | Out-Null
Copy-Item -Recurse -Force ".\skills\sixmo-form-runner" "$HOME/.codex/skills\sixmo-form-runner"
```

After copying, the skill will be available from:

```text
%USERPROFILE%\.codex\skills\sixmo-form-runner
```

## Verify the Installed Skill

The skill is a thin wrapper around the local CLI runner. Verify the backend directly:

```powershell
npm install
npm run smoke
```

Or with your own input file:

```powershell
npm run sixmo -- --input examples/run-input.json --output run-output.json
```

If the run succeeds, `run-output.json` will contain a real `finalIdentifier`.

## How an Agent Should Use the Skill

The installed skill tells Codex to:

1. prepare a JSON input file for the flow;
2. run the local CLI;
3. read `run-output.json`;
4. return `finalIdentifier` to the user.

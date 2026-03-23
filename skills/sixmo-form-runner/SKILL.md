---
name: sixmo-form-runner
description: Run the sixmo.ru test flow end-to-end and return the final identifier. Use when the user asks an agent to complete the sixmo test website, upload the required file on step 2, and report the resulting identifier through a callable tool or skill.
---

# Sixmo Form Runner

Use the repo CLI as the execution backend.

## Workflow

1. Work from the Sixmo Runner repository root.
2. Prepare a JSON input file matching the repo example at `examples/run-input.json`.
3. Ensure `artifactPath` points to a local `.txt`, `.md`, or `.json` file up to `50 KB`.
4. Run:

```powershell
npm install
npm run sixmo -- --input <path-to-input-json> --output run-output.json
```

5. Read `run-output.json` or stdout and return `finalIdentifier`.

## Notes

- The underlying runner is API-first.
- It handles the sixmo session cookie, flow keys, CSRF token, pending step polling, field order changes, and file upload.
- If the user only wants a quick validation, use the smoke command:

```powershell
npm run smoke
```

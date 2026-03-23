import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

import { runSixmoFlow } from "./sixmo/runner.js";
import {
  parseRunInput,
  type SixmoRunInput,
  type SixmoRunMode,
} from "./sixmo/schema.js";

type ParsedArgs = {
  command: string;
  options: Record<string, string | boolean>;
};

function parseArgs(argv: string[]): ParsedArgs {
  const [command = "help", ...rest] = argv;
  const options: Record<string, string | boolean> = {};

  for (let index = 0; index < rest.length; index += 1) {
    const current = rest[index];

    if (!current.startsWith("--")) {
      continue;
    }

    const key = current.slice(2);
    const next = rest[index + 1];
    if (!next || next.startsWith("--")) {
      options[key] = true;
      continue;
    }

    options[key] = next;
    index += 1;
  }

  return { command, options };
}

function printHelp(): void {
  const help = `
Usage:
  npm run sixmo -- --input <path> [--output <path>]
  npm run smoke

Commands:
  run     Run the sixmo flow from a JSON input file
  smoke   Run a local smoke flow using examples/artifact.txt
`;

  process.stdout.write(help.trimStart());
}

async function loadInputFromFile(inputPath: string): Promise<SixmoRunInput> {
  const absolutePath = path.resolve(process.cwd(), inputPath);
  const raw = await readFile(absolutePath, "utf8");
  return parseRunInput(JSON.parse(raw));
}

function createSmokeInput(artifactPath: string, mode: SixmoRunMode): SixmoRunInput {
  return parseRunInput({
    mode,
    artifactPath,
    answers: {
      logic_mode: "Букля",
      favorite_color: "Гриффиндор",
      shape_signal: "Платформа 9 3/4",
    },
    selects: {
      orbital_path: "Хогвартс",
      tempo_choice: "Снитч",
    },
  });
}

async function writeOutputIfNeeded(
  outputPath: string | undefined,
  payload: unknown,
): Promise<void> {
  if (!outputPath) {
    return;
  }

  const absolutePath = path.resolve(process.cwd(), outputPath);
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
}

async function main(): Promise<void> {
  const { command, options } = parseArgs(process.argv.slice(2));

  if (command === "help" || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  const outputPath =
    typeof options.output === "string" ? String(options.output) : undefined;
  const mode =
    typeof options.mode === "string" ? (String(options.mode) as SixmoRunMode) : "auto";

  if (command === "run") {
    if (typeof options.input !== "string") {
      throw new Error("Missing required --input <path>.");
    }

    const input = await loadInputFromFile(String(options.input));
    const result = await runSixmoFlow(input);
    await writeOutputIfNeeded(outputPath, result);
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return;
  }

  if (command === "smoke") {
    const artifact =
      typeof options.artifact === "string"
        ? String(options.artifact)
        : "examples/artifact.txt";
    const input = createSmokeInput(artifact, mode);
    const result = await runSixmoFlow(input);
    await writeOutputIfNeeded(outputPath, result);
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return;
  }

  throw new Error(`Unknown command: ${command}`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
});

import { basename, extname, resolve } from "node:path";
import { readFile, stat } from "node:fs/promises";

import { buildDefaultFingerprint } from "./fingerprint.js";
import type { SixmoRunInput } from "./schema.js";
import { parseRunInput } from "./schema.js";
import { SixmoApiClient } from "./client.js";
import type {
  FileField,
  ReadyStepResponse,
  ResultResponse,
  SelectField,
  SelectOption,
  SixmoRunResult,
  SixmoSession,
  StepData,
  StepField,
  Telemetry,
  TextField,
} from "./types.js";

const DEFAULT_BASE_URL = "https://sixmo.ru/api";
const ALLOWED_FILE_EXTENSIONS = new Set([".txt", ".md", ".json"]);
const MAX_ARTIFACT_SIZE_BYTES = 50 * 1024;

function assertApiMode(mode: SixmoRunInput["mode"]): asserts mode is "auto" | "api" {
  if (mode !== "auto" && mode !== "api") {
    throw new Error(`Unsupported mode: ${mode}`);
  }
}

function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function variance(values: number[], mean: number): number {
  if (values.length === 0) {
    return 0;
  }

  return (
    values.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / values.length
  );
}

function createTelemetry(stepData: StepData, userAgent: string): Telemetry {
  const keyIntervals = stepData.fields.map((_, index) => 90 + index * 17);
  const averageKeyInterval = average(keyIntervals);

  return {
    dwellMs: 1100 + stepData.fields.length * 350,
    keyIntervals,
    averageKeyInterval,
    intervalVariance: variance(keyIntervals, averageKeyInterval),
    mouseMoves: 6 + stepData.fields.length * 3,
    scrollCount: Math.max(1, stepData.fields.length - 1),
    clicks: stepData.fields.length + 1,
    displayedFields: stepData.fields.map((field) => field.name),
    fieldSequence: stepData.fields.map((field) => field.name),
    focusSequence: stepData.fields.map((field) => field.name),
    userAgent,
    webdriver: false,
    hasPlaywrightBinding: false,
  };
}

function resolveTextValue(field: TextField, input: SixmoRunInput): string {
  const explicit = input.answers[field.name];
  if (explicit) {
    return explicit;
  }

  if (field.placeholder && field.placeholder.trim().length >= 2) {
    return field.placeholder.trim();
  }

  return "Тестовое значение";
}

function resolveSelectOption(
  field: SelectField,
  desiredValue: string | undefined,
): SelectOption {
  if (!desiredValue) {
    return field.options[0];
  }

  const matched = field.options.find(
    (option) => option.value === desiredValue || option.label === desiredValue,
  );
  if (matched) {
    return matched;
  }

  return field.options[0];
}

async function createArtifactFile(artifactPath: string): Promise<File> {
  const absolutePath = resolve(process.cwd(), artifactPath);
  const artifactStats = await stat(absolutePath);
  const extension = extname(absolutePath).toLowerCase();

  if (!ALLOWED_FILE_EXTENSIONS.has(extension)) {
    throw new Error(
      `Artifact extension ${extension || "<none>"} is not supported. Use .txt, .md, or .json.`,
    );
  }

  if (artifactStats.size > MAX_ARTIFACT_SIZE_BYTES) {
    throw new Error(
      `Artifact is too large: ${artifactStats.size} bytes. Max supported size is ${MAX_ARTIFACT_SIZE_BYTES} bytes.`,
    );
  }

  const content = await readFile(absolutePath);
  const mimeType =
    extension === ".json"
      ? "application/json"
      : extension === ".md"
        ? "text/markdown"
        : "text/plain";

  return new File([content], basename(absolutePath), { type: mimeType });
}

async function appendFieldValue(
  formData: FormData,
  field: StepField,
  input: SixmoRunInput,
): Promise<void> {
  if (field.type === "file") {
    const file = await createArtifactFile(input.artifactPath);
    formData.append(field.name, file);
    return;
  }

  if (field.type === "select") {
    const option = resolveSelectOption(field, input.selects[field.name]);
    formData.append(field.name, option.value);
    return;
  }

  formData.append(field.name, resolveTextValue(field, input));
}

async function buildStepFormData(
  session: SixmoSession,
  stepData: StepData,
  input: SixmoRunInput,
  userAgent: string,
): Promise<FormData> {
  const formData = new FormData();
  formData.append("flow_id", session.flowId);
  formData.append("step", String(stepData.step));
  formData.append("step_token", stepData.stepToken);
  formData.append("telemetry", JSON.stringify(createTelemetry(stepData, userAgent)));

  for (const field of stepData.fields) {
    await appendFieldValue(formData, field, input);
  }

  return formData;
}

async function waitForStep(
  client: SixmoApiClient,
  session: SixmoSession,
  step: number,
): Promise<ReadyStepResponse> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const response = await client.getStep(session, step);
    if (response.status === "ready") {
      return response;
    }

    const delayMs = Math.max(350, response.retryAfterMs || 500);
    await new Promise((resolveDelay) => setTimeout(resolveDelay, delayMs));
  }

  throw new Error(`Step ${step} stayed pending for too long.`);
}

async function runApiFlow(input: SixmoRunInput): Promise<SixmoRunResult> {
  const client = new SixmoApiClient({
    baseUrl: input.baseUrl || DEFAULT_BASE_URL,
    timeoutMs: input.timeoutMs,
  });
  const fingerprint = buildDefaultFingerprint(input.fingerprint);
  const session = await client.startFlow(fingerprint);
  const stepOrder: SixmoRunResult["stepOrder"] = [];

  const step1 = await waitForStep(client, session, 1);
  stepOrder.push({
    step: 1,
    fields: step1.stepData.fields.map((field) => field.name),
  });
  const step1Form = await buildStepFormData(session, step1.stepData, input, fingerprint.userAgent);
  const step1Submit = await client.submitStep(session, step1Form);
  if (step1Submit.next !== "step" || step1Submit.nextStep !== 2) {
    throw new Error("Unexpected step 1 transition.");
  }

  const step2 = await waitForStep(client, session, 2);
  stepOrder.push({
    step: 2,
    fields: step2.stepData.fields.map((field) => field.name),
  });
  const step2Form = await buildStepFormData(session, step2.stepData, input, fingerprint.userAgent);
  const step2Submit = await client.submitStep(session, step2Form);
  if (step2Submit.next !== "result") {
    throw new Error("Unexpected step 2 transition.");
  }

  const result: ResultResponse = await client.getResult(session);
  return {
    ok: true,
    mode: "api",
    flowId: result.flowId,
    finalIdentifier: result.finalIdentifier,
    completedAt: result.completedAt,
    stepOrder,
  };
}

export async function runSixmoFlow(rawInput: unknown): Promise<SixmoRunResult> {
  const input = parseRunInput(rawInput);
  assertApiMode(input.mode);
  return runApiFlow(input);
}

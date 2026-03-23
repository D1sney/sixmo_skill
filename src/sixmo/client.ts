import type {
  BrowserFingerprint,
  ResultResponse,
  SixmoSession,
  StartFlowResponse,
  StepResponse,
  SubmitResponse,
} from "./types.js";

type SixmoClientOptions = {
  baseUrl: string;
  timeoutMs: number;
};

type RequestOptions = {
  method?: string;
  headers?: HeadersInit;
  body?: BodyInit | null;
  session?: SixmoSession;
};

type ApiErrorPayload = {
  ok?: false;
  error?: string;
};

function getApiErrorMessage(payload: unknown): string | undefined {
  if (!payload || typeof payload !== "object") {
    return undefined;
  }

  const maybeError = (payload as ApiErrorPayload).error;
  return typeof maybeError === "string" ? maybeError : undefined;
}

function extractSessionCookie(rawValue: string | null): string {
  if (!rawValue) {
    throw new Error("Missing challenge_session cookie from start response.");
  }

  const cookie = rawValue.split(",").find((part) => part.includes("challenge_session="));
  if (!cookie) {
    throw new Error("challenge_session cookie was not found.");
  }

  return cookie.split(";")[0].trim();
}

export class SixmoApiClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(options: SixmoClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, "");
    this.timeoutMs = options.timeoutMs;
  }

  async startFlow(fingerprint: BrowserFingerprint): Promise<SixmoSession> {
    const response = await fetch(`${this.baseUrl}/start.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fingerprint }),
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    const payload = (await this.parseJson<StartFlowResponse | ApiErrorPayload>(response)) as
      | StartFlowResponse
      | ApiErrorPayload;

    if (!response.ok || !("flowId" in payload)) {
      throw new Error(
        getApiErrorMessage(payload) || `Start flow failed with status ${response.status}.`,
      );
    }

    return {
      ...payload,
      cookie: extractSessionCookie(response.headers.get("set-cookie")),
    };
  }

  async getStep(session: SixmoSession, step: number): Promise<StepResponse> {
    return this.requestJson<StepResponse>(
      `/step.php?flow_id=${encodeURIComponent(session.flowId)}&step=${step}`,
      { session },
    );
  }

  async submitStep(session: SixmoSession, form: FormData): Promise<SubmitResponse> {
    return this.requestJson<SubmitResponse>("/submit.php", {
      method: "POST",
      body: form,
      session,
    });
  }

  async getResult(session: SixmoSession): Promise<ResultResponse> {
    return this.requestJson<ResultResponse>(
      `/result.php?flow_id=${encodeURIComponent(session.flowId)}`,
      { session },
    );
  }

  private async requestJson<T>(path: string, options: RequestOptions): Promise<T> {
    const headers = new Headers(options.headers);
    if (options.session) {
      headers.set("X-Flow-Key", options.session.flowKey);
      headers.set("X-CSRF-Token", options.session.csrfToken);
      headers.set("Cookie", options.session.cookie);
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      method: options.method || "GET",
      headers,
      body: options.body,
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    const payload = await this.parseJson<T | ApiErrorPayload>(response);
    const apiErrorMessage = getApiErrorMessage(payload);
    if (!response.ok || (payload as ApiErrorPayload).ok === false) {
      throw new Error(apiErrorMessage || `Request ${path} failed with status ${response.status}.`);
    }

    return payload as T;
  }

  private async parseJson<T>(response: Response): Promise<T> {
    try {
      return (await response.json()) as T;
    } catch {
      throw new Error(`Server returned a non-JSON response for ${response.url}.`);
    }
  }
}

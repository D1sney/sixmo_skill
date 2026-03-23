export type BrowserFingerprint = {
  visitorId: string;
  confidence: number;
  userAgent: string;
  webdriver: boolean;
  languages: string[];
  platform: string;
  pluginsLength: number;
  hardwareConcurrency: number;
  deviceMemory: number;
  screen: {
    width: number;
    height: number;
    colorDepth: number;
  };
  timezone: string;
  touchPoints: number;
  hasPlaywrightBinding: boolean;
  hasChromeRuntime: boolean;
  hasChromeObject: boolean;
  vendor: string;
  notificationPermission: string;
  webgl: {
    vendor: string;
    renderer: string;
  };
  screenConsistency: {
    innerWidth: number;
    innerHeight: number;
    outerWidth: number;
    outerHeight: number;
  };
  colorDepth: number;
  fpComponents: string[];
};

export type StartFlowResponse = {
  ok: true;
  flowId: string;
  flowKey: string;
  csrfToken: string;
};

export type SelectOption = {
  value: string;
  label: string;
};

export type BaseField = {
  name: string;
  label: string;
  helper?: string;
  positionHint?: string;
  domClass?: string;
  inputId?: string;
  inputClass?: string;
};

export type TextField = BaseField & {
  type: "text";
  placeholder?: string;
};

export type SelectField = BaseField & {
  type: "select";
  options: SelectOption[];
};

export type FileField = BaseField & {
  type: "file";
  accept?: string;
};

export type StepField = TextField | SelectField | FileField;

export type StepData = {
  step: number;
  title: string;
  description: string;
  fields: StepField[];
  domSeed?: string;
  stepToken: string;
};

export type PendingStepResponse = {
  ok: true;
  status: "pending";
  retryAfterMs: number;
  message?: string;
};

export type ReadyStepResponse = {
  ok: true;
  status: "ready";
  stepData: StepData;
};

export type StepResponse = PendingStepResponse | ReadyStepResponse;

export type SubmitResponse =
  | {
      ok: true;
      next: "step";
      nextStep: number;
    }
  | {
      ok: true;
      next: "result";
    };

export type ResultResponse = {
  ok: true;
  flowId: string;
  finalIdentifier: string;
  completedAt: string;
};

export type SixmoSession = StartFlowResponse & {
  cookie: string;
};

export type Telemetry = {
  dwellMs: number;
  keyIntervals: number[];
  averageKeyInterval: number;
  intervalVariance: number;
  mouseMoves: number;
  scrollCount: number;
  clicks: number;
  displayedFields: string[];
  fieldSequence: string[];
  focusSequence: string[];
  userAgent: string;
  webdriver: boolean;
  hasPlaywrightBinding: boolean;
};

export type SixmoRunResult = {
  ok: true;
  mode: "api";
  flowId: string;
  finalIdentifier: string;
  completedAt: string;
  stepOrder: Array<{
    step: number;
    fields: string[];
  }>;
};

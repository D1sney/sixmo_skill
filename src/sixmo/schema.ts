import { z } from "zod";

const sixmoRunModeSchema = z.enum(["auto", "api"]);

const browserFingerprintSchema = z.object({
  visitorId: z.string().min(1).optional(),
  confidence: z.number().min(0).max(1).optional(),
  userAgent: z.string().min(1).optional(),
  webdriver: z.boolean().optional(),
  languages: z.array(z.string()).min(1).optional(),
  platform: z.string().min(1).optional(),
  pluginsLength: z.number().int().min(0).optional(),
  hardwareConcurrency: z.number().int().min(1).optional(),
  deviceMemory: z.number().int().min(1).optional(),
  screen: z
    .object({
      width: z.number().int().min(1),
      height: z.number().int().min(1),
      colorDepth: z.number().int().min(1),
    })
    .optional(),
  timezone: z.string().min(1).optional(),
  touchPoints: z.number().int().min(0).optional(),
  hasPlaywrightBinding: z.boolean().optional(),
  hasChromeRuntime: z.boolean().optional(),
  hasChromeObject: z.boolean().optional(),
  vendor: z.string().min(1).optional(),
  notificationPermission: z.string().min(1).optional(),
  webgl: z
    .object({
      vendor: z.string().min(1),
      renderer: z.string().min(1),
    })
    .optional(),
  screenConsistency: z
    .object({
      innerWidth: z.number().int().min(1),
      innerHeight: z.number().int().min(1),
      outerWidth: z.number().int().min(1),
      outerHeight: z.number().int().min(1),
    })
    .optional(),
  colorDepth: z.number().int().min(1).optional(),
  fpComponents: z.array(z.string()).min(1).optional(),
});

export const sixmoRunInputSchema = z.object({
  mode: sixmoRunModeSchema.default("auto"),
  artifactPath: z.string().min(1, "artifactPath is required."),
  baseUrl: z.string().url().optional(),
  timeoutMs: z.number().int().min(1_000).max(300_000).default(30_000),
  answers: z.record(z.string(), z.string()).default({}),
  selects: z.record(z.string(), z.string()).default({}),
  fingerprint: browserFingerprintSchema.default({}),
});

export type SixmoRunInput = z.infer<typeof sixmoRunInputSchema>;
export type SixmoRunMode = z.infer<typeof sixmoRunModeSchema>;
export type BrowserFingerprintInput = z.infer<typeof browserFingerprintSchema>;

export function parseRunInput(input: unknown): SixmoRunInput {
  return sixmoRunInputSchema.parse(input);
}

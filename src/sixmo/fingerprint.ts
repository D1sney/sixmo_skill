import os from "node:os";

import type { BrowserFingerprint } from "./types.js";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36";

function inferTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function buildDefaultFingerprint(
  overrides: Partial<BrowserFingerprint> = {},
): BrowserFingerprint {
  const hardwareConcurrency = Math.max(4, os.cpus().length || 4);
  const totalMemoryGb = Math.max(4, Math.round(os.totalmem() / 1024 / 1024 / 1024));

  return {
    visitorId: "sixmo-runner-default",
    confidence: 0.6,
    userAgent: DEFAULT_USER_AGENT,
    webdriver: false,
    languages: ["ru-RU", "ru", "en-US", "en"],
    platform: "Win32",
    pluginsLength: 5,
    hardwareConcurrency,
    deviceMemory: totalMemoryGb,
    screen: {
      width: 1920,
      height: 1080,
      colorDepth: 24,
    },
    timezone: inferTimeZone(),
    touchPoints: 0,
    hasPlaywrightBinding: false,
    hasChromeRuntime: true,
    hasChromeObject: true,
    vendor: "Google Inc.",
    notificationPermission: "default",
    webgl: {
      vendor: "Google Inc. (Intel)",
      renderer: "ANGLE (Intel, Intel(R) UHD Graphics Direct3D11 vs_5_0 ps_5_0)",
    },
    screenConsistency: {
      innerWidth: 1280,
      innerHeight: 720,
      outerWidth: 1280,
      outerHeight: 800,
    },
    colorDepth: 24,
    fpComponents: ["fonts", "canvas", "webGlBasics", "languages"],
    ...overrides,
  };
}

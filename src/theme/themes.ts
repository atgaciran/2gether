export interface ThemePalette {
  bgApp: string;
  bgSurface: string;
  bgInput: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  bubbleMeBg: string;
  bubbleMeText: string;
  bubblePartnerBg: string;
  bubblePartnerText: string;
  borderSubtle: string;
}

export type BackgroundMode = "solid" | "gradient";
export type BackgroundPattern =
  | "none"
  | "dots"
  | "grid"
  | "hearts"
  | "stars"
  | "diagonal";
export type BubbleStyle = "classic" | "rounded" | "outlined";
export type ChatDensity = "compact" | "comfortable" | "spacious";
export type FontChoice = "system" | "geometric" | "rounded" | "serif" | "mono";

export interface ThemeAppearance {
  backgroundMode: BackgroundMode;
  gradientFrom: string;
  gradientTo: string;
  gradientAngle: number;
  pattern: BackgroundPattern;
  patternOpacity: number; // 0 to 0.35
  bubbleRadius: number; // 4 to 24 px
  bubbleStyle: BubbleStyle;
  density: ChatDensity;
  fontFamily: FontChoice;
  fontSize: number; // 12 to 18 px
  showTimestamps: boolean;
}

export interface ThemeConfig {
  palette: ThemePalette;
  appearance: ThemeAppearance;
}

export interface ThemePreset {
  id: string;
  name: string;
  config: ThemeConfig;
}

export const DEFAULT_APPEARANCE: ThemeAppearance = {
  backgroundMode: "solid",
  gradientFrom: "#0f1117",
  gradientTo: "#1e1b2e",
  gradientAngle: 135,
  pattern: "none",
  patternOpacity: 0.08,
  bubbleRadius: 16,
  bubbleStyle: "classic",
  density: "comfortable",
  fontFamily: "system",
  fontSize: 14,
  showTimestamps: true,
};

export const FONT_STACKS: Record<FontChoice, { label: string; css: string }> = {
  system: {
    label: "Sistem Sans",
    css: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  geometric: {
    label: "Geometrik",
    css: '"Segoe UI Variable", "Inter", "Helvetica Neue", Arial, sans-serif',
  },
  rounded: {
    label: "Yumuşak",
    css: '"Trebuchet MS", "Nunito", ui-rounded, "Segoe UI", sans-serif',
  },
  serif: {
    label: "Zarif Serif",
    css: 'Georgia, Cambria, "Times New Roman", Times, serif',
  },
  mono: {
    label: "Monospace",
    css: '"Cascadia Code", "Fira Code", Consolas, ui-monospace, monospace',
  },
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "partner-a-pink",
    name: "Partner A · Pembe",
    config: {
      palette: {
        bgApp: "#0d0e11",
        bgSurface: "#15171b",
        bgInput: "#1e2026",
        textPrimary: "#f4f5f7",
        textMuted: "#989da8",
        accent: "#f06299",
        bubbleMeBg: "#dc4d84",
        bubbleMeText: "#ffffff",
        bubblePartnerBg: "#1c91c9",
        bubblePartnerText: "#ffffff",
        borderSubtle: "#2a2d35",
      },
      appearance: {
        ...DEFAULT_APPEARANCE,
        backgroundMode: "solid",
        gradientFrom: "#0d0e11",
        gradientTo: "#181a20",
        pattern: "none",
        patternOpacity: 0.05,
      },
    },
  },
  {
    id: "partner-b-cyan",
    name: "Partner B · Turkuaz",
    config: {
      palette: {
        bgApp: "#0d0e11",
        bgSurface: "#15171b",
        bgInput: "#1e2026",
        textPrimary: "#f4f5f7",
        textMuted: "#989da8",
        accent: "#4dc4f7",
        bubbleMeBg: "#1c91c9",
        bubbleMeText: "#ffffff",
        bubblePartnerBg: "#dc4d84",
        bubblePartnerText: "#ffffff",
        borderSubtle: "#2a2d35",
      },
      appearance: {
        ...DEFAULT_APPEARANCE,
        backgroundMode: "solid",
        gradientFrom: "#0d0e11",
        gradientTo: "#181a20",
        pattern: "none",
        patternOpacity: 0.05,
      },
    },
  },
  {
    id: "midnight",
    name: "Midnight",
    config: {
      palette: {
        bgApp: "#0f1117",
        bgSurface: "#181b24",
        bgInput: "#222634",
        textPrimary: "#f3f4f6",
        textMuted: "#9ca3af",
        accent: "#c96a84",
        bubbleMeBg: "#c96a84",
        bubbleMeText: "#ffffff",
        bubblePartnerBg: "#262b3b",
        bubblePartnerText: "#f3f4f6",
        borderSubtle: "#2e3446",
      },
      appearance: {
        ...DEFAULT_APPEARANCE,
        gradientFrom: "#0f1117",
        gradientTo: "#1f1224",
      },
    },
  },
  {
    id: "rose-quartz",
    name: "Rose Quartz",
    config: {
      palette: {
        bgApp: "#1a1216",
        bgSurface: "#261a20",
        bgInput: "#33222b",
        textPrimary: "#fdf2f8",
        textMuted: "#d4a5be",
        accent: "#ec4899",
        bubbleMeBg: "#db2777",
        bubbleMeText: "#ffffff",
        bubblePartnerBg: "#3b2631",
        bubblePartnerText: "#fdf2f8",
        borderSubtle: "#4a303e",
      },
      appearance: {
        ...DEFAULT_APPEARANCE,
        backgroundMode: "gradient",
        gradientFrom: "#1a1216",
        gradientTo: "#2d1424",
        pattern: "hearts",
        patternOpacity: 0.06,
      },
    },
  },
  {
    id: "forest",
    name: "Forest",
    config: {
      palette: {
        bgApp: "#0d1512",
        bgSurface: "#14211c",
        bgInput: "#1d2e27",
        textPrimary: "#ecfdf5",
        textMuted: "#8fb3a4",
        accent: "#10b981",
        bubbleMeBg: "#059669",
        bubbleMeText: "#ffffff",
        bubblePartnerBg: "#1f332b",
        bubblePartnerText: "#ecfdf5",
        borderSubtle: "#2a4439",
      },
      appearance: {
        ...DEFAULT_APPEARANCE,
        gradientFrom: "#0d1512",
        gradientTo: "#102820",
        pattern: "dots",
        patternOpacity: 0.07,
      },
    },
  },
  {
    id: "ocean",
    name: "Ocean",
    config: {
      palette: {
        bgApp: "#0b1320",
        bgSurface: "#111d30",
        bgInput: "#192942",
        textPrimary: "#f0f9ff",
        textMuted: "#8da9c4",
        accent: "#0ea5e9",
        bubbleMeBg: "#0284c7",
        bubbleMeText: "#ffffff",
        bubblePartnerBg: "#1b2e4b",
        bubblePartnerText: "#f0f9ff",
        borderSubtle: "#243b5e",
      },
      appearance: {
        ...DEFAULT_APPEARANCE,
        backgroundMode: "gradient",
        gradientFrom: "#0b1320",
        gradientTo: "#0c233c",
        pattern: "stars",
        patternOpacity: 0.07,
      },
    },
  },
  {
    id: "minimal-light",
    name: "Minimal Light",
    config: {
      palette: {
        bgApp: "#f8fafc",
        bgSurface: "#ffffff",
        bgInput: "#f1f5f9",
        textPrimary: "#0f172a",
        textMuted: "#64748b",
        accent: "#2563eb",
        bubbleMeBg: "#2563eb",
        bubbleMeText: "#ffffff",
        bubblePartnerBg: "#e2e8f0",
        bubblePartnerText: "#0f172a",
        borderSubtle: "#cbd5e1",
      },
      appearance: {
        ...DEFAULT_APPEARANCE,
        gradientFrom: "#f8fafc",
        gradientTo: "#e2e8f0",
      },
    },
  },
  {
    id: "amoled",
    name: "AMOLED Black",
    config: {
      palette: {
        bgApp: "#000000",
        bgSurface: "#0a0a0a",
        bgInput: "#141414",
        textPrimary: "#fafafa",
        textMuted: "#888888",
        accent: "#a855f7",
        bubbleMeBg: "#9333ea",
        bubbleMeText: "#ffffff",
        bubblePartnerBg: "#1c1c1c",
        bubblePartnerText: "#fafafa",
        borderSubtle: "#262626",
      },
      appearance: {
        ...DEFAULT_APPEARANCE,
        gradientFrom: "#000000",
        gradientTo: "#140821",
      },
    },
  },
];

export function getDefaultPresetForRole(
  role: "partner_a" | "partner_b"
): ThemePreset {
  const targetId = role === "partner_a" ? "partner-a-pink" : "partner-b-cyan";
  return THEME_PRESETS.find((t) => t.id === targetId) ?? THEME_PRESETS[0];
}

export function buildPatternDataUri(
  pattern: BackgroundPattern,
  colorHex: string,
  opacity: number
): string {
  if (pattern === "none" || opacity <= 0) return "none";

  const safeColor = encodeURIComponent(colorHex);
  const alpha = Math.max(0, Math.min(0.4, opacity)).toFixed(2);

  let svg = "";
  switch (pattern) {
    case "dots":
      svg = `<svg xmlns='http://www.w3.org/2000/svg' width='22' height='22'><circle cx='4' cy='4' r='1.5' fill='${safeColor}' fill-opacity='${alpha}'/></svg>`;
      break;
    case "grid":
      svg = `<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28'><path d='M 28 0 L 0 0 0 28' fill='none' stroke='${safeColor}' stroke-opacity='${alpha}' stroke-width='1'/></svg>`;
      break;
    case "diagonal":
      svg = `<svg xmlns='http://www.w3.org/2000/svg' width='18' height='18'><path d='M-2,2 l4,-4 M0,18 l18,-18 M16,20 l4,-4' stroke='${safeColor}' stroke-opacity='${alpha}' stroke-width='1'/></svg>`;
      break;
    case "hearts":
      svg = `<svg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'><path d='M18 24.5l-1.1-1C13 20 10.5 17.7 10.5 14.9c0-2.3 1.8-4.1 4.1-4.1 1.3 0 2.5.6 3.4 1.6.9-1 2.1-1.6 3.4-1.6 2.3 0 4.1 1.8 4.1 4.1 0 2.8-2.5 5.1-6.4 8.6l-1.1 1z' fill='${safeColor}' fill-opacity='${alpha}'/></svg>`;
      break;
    case "stars":
      svg = `<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'><path d='M20 8l1.8 4.8L26.5 14l-4.7 1.2L20 20l-1.8-4.8L13.5 14l4.7-1.2z' fill='${safeColor}' fill-opacity='${alpha}'/><circle cx='7' cy='31' r='1.2' fill='${safeColor}' fill-opacity='${alpha}'/></svg>`;
      break;
  }

  return `url("data:image/svg+xml,${svg}")`;
}

export function applyThemeConfig(config: ThemeConfig): void {
  const { palette, appearance } = config;
  const root = document.documentElement;

  root.style.setProperty("--bg-app", palette.bgApp);
  root.style.setProperty("--bg-surface", palette.bgSurface);
  root.style.setProperty("--bg-input", palette.bgInput);
  root.style.setProperty("--text-primary", palette.textPrimary);
  root.style.setProperty("--text-muted", palette.textMuted);
  root.style.setProperty("--accent", palette.accent);
  root.style.setProperty("--bubble-me-bg", palette.bubbleMeBg);
  root.style.setProperty("--bubble-me-text", palette.bubbleMeText);
  root.style.setProperty("--bubble-partner-bg", palette.bubblePartnerBg);
  root.style.setProperty("--bubble-partner-text", palette.bubblePartnerText);
  root.style.setProperty("--border-subtle", palette.borderSubtle);

  const fontCss =
    FONT_STACKS[appearance.fontFamily]?.css ?? FONT_STACKS.system.css;
  root.style.setProperty("--app-font", fontCss);
  root.style.setProperty("--chat-font-size", `${appearance.fontSize}px`);
  root.style.setProperty("--bubble-radius", `${appearance.bubbleRadius}px`);

  const chatBg =
    appearance.backgroundMode === "gradient"
      ? `linear-gradient(${appearance.gradientAngle}deg, ${appearance.gradientFrom}, ${appearance.gradientTo})`
      : palette.bgApp;
  root.style.setProperty("--chat-bg", chatBg);

  const patternUri = buildPatternDataUri(
    appearance.pattern,
    palette.textPrimary,
    appearance.patternOpacity
  );
  root.style.setProperty("--chat-pattern", patternUri);
}

// Relative luminance & WCAG contrast ratio helper
function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function luminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function getContrastRatio(hex1: string, hex2: string): number | null {
  const rgb1 = hexToRgb(hex1);
  const rgb2 = hexToRgb(hex2);
  if (!rgb1 || !rgb2) return null;
  const l1 = luminance(...rgb1);
  const l2 = luminance(...rgb2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

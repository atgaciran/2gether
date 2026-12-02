import type { PartnerRole, RoomConfig } from "./supabase";
import {
  DEFAULT_APPEARANCE,
  THEME_PRESETS,
  type ThemeAppearance,
  type ThemeConfig,
  type ThemePalette,
  type ThemePreset,
} from "../theme/themes";

export interface AppSettings {
  role: PartnerRole | null;
  pinHash: string | null;
  runtimeRoomConfig: RoomConfig | null;
  themeId: string;
  palette: ThemePalette;
  appearance: ThemeAppearance;
  customThemes: ThemePreset[];
  autoLockMinutes: number; // 0 = off
}

const SETTINGS_KEY = "2gether_settings_v1";
const STORE_FILENAME = "settings.json";

export const DEFAULT_SETTINGS: AppSettings = {
  role: null,
  pinHash: null,
  runtimeRoomConfig: null,
  themeId: THEME_PRESETS[0].id,
  palette: THEME_PRESETS[0].config.palette,
  appearance: THEME_PRESETS[0].config.appearance,
  customThemes: [],
  autoLockMinutes: 5,
};

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function hydrateSettings(saved: Partial<AppSettings>): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    palette: { ...DEFAULT_SETTINGS.palette, ...(saved.palette ?? {}) },
    appearance: {
      ...DEFAULT_APPEARANCE,
      ...(saved.appearance ?? {}),
    },
    customThemes: Array.isArray(saved.customThemes) ? saved.customThemes : [],
  };
}

export function getThemeConfig(settings: AppSettings): ThemeConfig {
  return {
    palette: settings.palette,
    appearance: settings.appearance,
  };
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    if (isTauriRuntime()) {
      const { load } = await import("@tauri-apps/plugin-store");
      const store = await load(STORE_FILENAME, { autoSave: true });
      const saved = await store.get<Partial<AppSettings>>(SETTINGS_KEY);
      return saved ? hydrateSettings(saved) : DEFAULT_SETTINGS;
    }

    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return hydrateSettings(JSON.parse(raw) as Partial<AppSettings>);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  if (isTauriRuntime()) {
    const { load } = await import("@tauri-apps/plugin-store");
    const store = await load(STORE_FILENAME, { autoSave: true });
    await store.set(SETTINGS_KEY, settings);
    await store.save();
    return;
  }

  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export async function resetSettings(): Promise<void> {
  if (isTauriRuntime()) {
    const { load } = await import("@tauri-apps/plugin-store");
    const store = await load(STORE_FILENAME, { autoSave: true });
    await store.delete(SETTINGS_KEY);
    await store.save();
    return;
  }

  localStorage.removeItem(SETTINGS_KEY);
}

import { useEffect, useState } from "react";
import { ChatView } from "./components/ChatView";
import { LockScreen } from "./components/LockScreen";
import { OnboardingScreen } from "./components/OnboardingScreen";
import { ThemeDrawer } from "./components/ThemeDrawer";
import {
  DEFAULT_SETTINGS,
  getThemeConfig,
  loadSettings,
  resetSettings,
  saveSettings,
  type AppSettings,
} from "./lib/storage";
import { getBuildTimeConfig } from "./lib/supabase";
import {
  applyThemeConfig,
  type ThemeAppearance,
  type ThemeConfig,
  type ThemePalette,
} from "./theme/themes";

export function App() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [cryptoKey, setCryptoKey] = useState<CryptoKey | null>(null);
  const [lockReason, setLockReason] = useState<string | null>(null);
  const [themeDrawerOpen, setThemeDrawerOpen] = useState(false);

  const buildTimeConfig = getBuildTimeConfig();
  const activeRoomConfig = buildTimeConfig ?? settings.runtimeRoomConfig;

  useEffect(() => {
    void (async () => {
      const loaded = await loadSettings();
      setSettings(loaded);
      applyThemeConfig(getThemeConfig(loaded));
      setSettingsLoaded(true);
    })();
  }, []);

  useEffect(() => {
    applyThemeConfig(getThemeConfig(settings));
  }, [settings]);

  // Global quick-lock shortcut: Ctrl+L
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
        e.preventDefault();
        setCryptoKey(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function updateAndSave(next: AppSettings) {
    setSettings(next);
    await saveSettings(next);
  }

  function handleApplyPreset(id: string, config: ThemeConfig) {
    void updateAndSave({
      ...settings,
      themeId: id,
      palette: config.palette,
      appearance: config.appearance,
    });
  }

  function handleChangeColor(key: keyof ThemePalette, value: string) {
    void updateAndSave({
      ...settings,
      palette: { ...settings.palette, [key]: value },
    });
  }

  function handleChangeAppearance<K extends keyof ThemeAppearance>(
    key: K,
    value: ThemeAppearance[K]
  ) {
    void updateAndSave({
      ...settings,
      appearance: { ...settings.appearance, [key]: value },
    });
  }

  function handleSaveCustomTheme(name: string) {
    const id = `custom-${Date.now()}`;
    const newPreset = {
      id,
      name,
      config: {
        palette: { ...settings.palette },
        appearance: { ...settings.appearance },
      },
    };
    void updateAndSave({
      ...settings,
      themeId: id,
      customThemes: [...settings.customThemes, newPreset],
    });
  }

  function handleDeleteCustomTheme(id: string) {
    void updateAndSave({
      ...settings,
      customThemes: settings.customThemes.filter((t) => t.id !== id),
    });
  }

  function handleImportThemeConfig(config: ThemeConfig) {
    void updateAndSave({
      ...settings,
      themeId: "imported",
      palette: config.palette,
      appearance: config.appearance,
    });
  }

  async function handleResetDevice() {
    await resetSettings();
    setCryptoKey(null);
    setSettings(DEFAULT_SETTINGS);
  }

  if (!settingsLoaded) {
    return (
      <div
        className="flex h-full items-center justify-center text-xs"
        style={{ backgroundColor: "var(--bg-app)", color: "var(--text-muted)" }}
      >
        Yükleniyor...
      </div>
    );
  }

  const needsOnboarding = !settings.role || !activeRoomConfig;

  return (
    <>
      {needsOnboarding ? (
        <OnboardingScreen
          buildTimeConfig={buildTimeConfig}
          onComplete={({ role, pinHash, runtimeRoomConfig, cryptoKey: key }) => {
            void updateAndSave({
              ...settings,
              role,
              pinHash,
              runtimeRoomConfig,
            });
            setCryptoKey(key);
          }}
        />
      ) : !cryptoKey ? (
        <LockScreen
          role={settings.role!}
          pinHash={settings.pinHash}
          reason={lockReason}
          onUnlock={(key) => {
            setLockReason(null);
            setCryptoKey(key);
          }}
          onResetDevice={() => void handleResetDevice()}
        />
      ) : (
        <ChatView
          roomConfig={activeRoomConfig}
          role={settings.role!}
          cryptoKey={cryptoKey}
          appearance={settings.appearance}
          autoLockMinutes={settings.autoLockMinutes}
          onChangeAutoLock={(minutes) =>
            void updateAndSave({ ...settings, autoLockMinutes: minutes })
          }
          onOpenThemes={() => setThemeDrawerOpen(true)}
          onLock={(reason) => {
            setLockReason(reason ?? null);
            setCryptoKey(null);
          }}
        />
      )}

      <ThemeDrawer
        open={themeDrawerOpen}
        onClose={() => setThemeDrawerOpen(false)}
        themeId={settings.themeId}
        palette={settings.palette}
        appearance={settings.appearance}
        customThemes={settings.customThemes}
        onApplyPreset={handleApplyPreset}
        onChangeColor={handleChangeColor}
        onChangeAppearance={handleChangeAppearance}
        onSaveCustomTheme={handleSaveCustomTheme}
        onDeleteCustomTheme={handleDeleteCustomTheme}
        onImportThemeConfig={handleImportThemeConfig}
      />
    </>
  );
}

export default App;

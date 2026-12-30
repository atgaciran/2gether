import { useEffect, useState } from "react";
import { ChatView } from "./components/ChatView";
import { LockScreen } from "./components/LockScreen";
import { OnboardingScreen } from "./components/OnboardingScreen";
import { ThemeDrawer } from "./components/ThemeDrawer";
import {
  DEFAULT_SETTINGS,
  getThemeConfig,
  loadSettings,
  saveSettings,
  type AppSettings,
} from "./lib/storage";
import { getRoomConfig } from "./lib/supabase";
import {
  applyThemeConfig,
  getDefaultPresetForRole,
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
  const [userCustomizedTheme, setUserCustomizedTheme] = useState(false);

  const roomConfig = getRoomConfig();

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
    setUserCustomizedTheme(true);
    void updateAndSave({
      ...settings,
      themeId: id,
      palette: config.palette,
      appearance: config.appearance,
    });
  }

  function handleChangeColor(key: keyof ThemePalette, value: string) {
    setUserCustomizedTheme(true);
    void updateAndSave({
      ...settings,
      palette: { ...settings.palette, [key]: value },
    });
  }

  function handleChangeAppearance<K extends keyof ThemeAppearance>(
    key: K,
    value: ThemeAppearance[K]
  ) {
    setUserCustomizedTheme(true);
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
    const next: AppSettings = {
      ...DEFAULT_SETTINGS,
      customThemes: settings.customThemes,
    };
    setCryptoKey(null);
    setLockReason(null);
    setUserCustomizedTheme(false);
    await updateAndSave(next);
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

  const needsOnboarding = !settings.role;

  return (
    <>
      {needsOnboarding ? (
        <OnboardingScreen
          onOpenThemes={() => setThemeDrawerOpen(true)}
          onSelectRole={(selectedRole) => {
            setUserCustomizedTheme(false);
            const preset = getDefaultPresetForRole(selectedRole);
            void updateAndSave({
              ...settings,
              themeId: preset.id,
              palette: preset.config.palette,
              appearance: preset.config.appearance,
            });
          }}
          onComplete={({ role, passphraseHash, cryptoKey: key }) => {
            const rolePreset = !userCustomizedTheme
              ? getDefaultPresetForRole(role)
              : null;
            void updateAndSave({
              ...settings,
              role,
              passphraseHash,
              ...(rolePreset
                ? {
                    themeId: rolePreset.id,
                    palette: rolePreset.config.palette,
                    appearance: rolePreset.config.appearance,
                  }
                : {}),
            });
            setCryptoKey(key);
          }}
        />
      ) : !cryptoKey ? (
        <LockScreen
          role={settings.role!}
          passphraseHash={settings.passphraseHash}
          reason={lockReason}
          onOpenThemes={() => setThemeDrawerOpen(true)}
          onUnlock={(key) => {
            setLockReason(null);
            setCryptoKey(key);
          }}
          onResetDevice={() => void handleResetDevice()}
        />
      ) : (
        <ChatView
          roomConfig={roomConfig}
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

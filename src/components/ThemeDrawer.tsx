import { useState } from "react";
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  Image,
  Palette,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
  Type,
  X,
} from "lucide-react";
import {
  DEFAULT_APPEARANCE,
  FONT_STACKS,
  THEME_PRESETS,
  getContrastRatio,
  type BackgroundPattern,
  type BubbleStyle,
  type ChatDensity,
  type FontChoice,
  type ThemeAppearance,
  type ThemeConfig,
  type ThemePalette,
  type ThemePreset,
} from "../theme/themes";

interface ThemeDrawerProps {
  open: boolean;
  onClose: () => void;
  themeId: string;
  palette: ThemePalette;
  appearance: ThemeAppearance;
  customThemes: ThemePreset[];
  onApplyPreset: (id: string, config: ThemeConfig) => void;
  onChangeColor: (key: keyof ThemePalette, value: string) => void;
  onChangeAppearance: <K extends keyof ThemeAppearance>(
    key: K,
    value: ThemeAppearance[K]
  ) => void;
  onSaveCustomTheme: (name: string) => void;
  onDeleteCustomTheme: (id: string) => void;
  onImportThemeConfig: (config: ThemeConfig) => void;
}

type StudioTab = "presets" | "colors" | "background" | "style" | "share";

const COLOR_FIELDS: { key: keyof ThemePalette; label: string }[] = [
  { key: "bgApp", label: "Uygulama Arka Planı" },
  { key: "bgSurface", label: "Üst Bar & Paneller" },
  { key: "bgInput", label: "Giriş Kutuları" },
  { key: "accent", label: "Vurgu Rengi" },
  { key: "bubbleMeBg", label: "Benim Mesaj Balonum" },
  { key: "bubbleMeText", label: "Benim Mesaj Yazım" },
  { key: "bubblePartnerBg", label: "Partner Mesaj Balonu" },
  { key: "bubblePartnerText", label: "Partner Mesaj Yazısı" },
  { key: "textPrimary", label: "Ana Metin" },
  { key: "textMuted", label: "İkincil Metin" },
  { key: "borderSubtle", label: "Kenarlıklar" },
];

const PATTERNS: { value: BackgroundPattern; label: string }[] = [
  { value: "none", label: "Desen Yok" },
  { value: "dots", label: "Noktalar" },
  { value: "grid", label: "Izgara" },
  { value: "hearts", label: "Kalpler" },
  { value: "stars", label: "Yıldızlar" },
  { value: "diagonal", label: "Çapraz" },
];

const BUBBLE_STYLES: { value: BubbleStyle; label: string }[] = [
  { value: "classic", label: "Klasik" },
  { value: "rounded", label: "Tam Yuvarlak" },
  { value: "outlined", label: "Çerçeveli" },
];

const DENSITIES: { value: ChatDensity; label: string }[] = [
  { value: "compact", label: "Sıkı" },
  { value: "comfortable", label: "Dengeli" },
  { value: "spacious", label: "Ferah" },
];

const TABS: { id: StudioTab; label: string; icon: typeof Palette }[] = [
  { id: "presets", label: "Temalar", icon: Sparkles },
  { id: "colors", label: "Renkler", icon: Palette },
  { id: "background", label: "Arka Plan", icon: Image },
  { id: "style", label: "Stil", icon: Type },
  { id: "share", label: "Paylaş", icon: Share2 },
];

export function ThemeDrawer({
  open,
  onClose,
  themeId,
  palette,
  appearance,
  customThemes,
  onApplyPreset,
  onChangeColor,
  onChangeAppearance,
  onSaveCustomTheme,
  onDeleteCustomTheme,
  onImportThemeConfig,
}: ThemeDrawerProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>("presets");
  const [newThemeName, setNewThemeName] = useState("");
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState("");
  const [importFeedback, setImportFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  if (!open) return null;

  const allPresets = [...THEME_PRESETS, ...customThemes];
  const currentPreset =
    allPresets.find((t) => t.id === themeId) ?? THEME_PRESETS[0];

  const myBubbleContrast = getContrastRatio(
    palette.bubbleMeBg,
    palette.bubbleMeText
  );
  const partnerBubbleContrast = getContrastRatio(
    palette.bubblePartnerBg,
    palette.bubblePartnerText
  );
  const lowContrast =
    (myBubbleContrast !== null && myBubbleContrast < 3.5) ||
    (partnerBubbleContrast !== null && partnerBubbleContrast < 3.5);

  const exportJson = JSON.stringify({ palette, appearance }, null, 2);

  function handleSaveCustom() {
    const trimmed = newThemeName.trim();
    if (!trimmed) return;
    onSaveCustomTheme(trimmed);
    setNewThemeName("");
  }

  async function handleCopyTheme() {
    try {
      await navigator.clipboard.writeText(exportJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  }

  function handleImport() {
    setImportFeedback(null);
    try {
      const parsed = JSON.parse(importText) as Partial<ThemeConfig>;
      if (!parsed.palette || typeof parsed.palette !== "object") {
        throw new Error("Geçersiz tema formatı");
      }
      const merged: ThemeConfig = {
        palette: { ...THEME_PRESETS[0].config.palette, ...parsed.palette },
        appearance: { ...DEFAULT_APPEARANCE, ...(parsed.appearance ?? {}) },
      };
      onImportThemeConfig(merged);
      setImportText("");
      setImportFeedback({ type: "ok", msg: "Tema başarıyla uygulandı!" });
    } catch {
      setImportFeedback({
        type: "err",
        msg: "Geçersiz tema kodu. Lütfen geçerli bir JSON tema kodu yapıştırın.",
      });
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div
        className="flex h-full w-full max-w-md flex-col border-l shadow-2xl"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          color: "var(--text-primary)",
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div>
            <h2 className="text-base font-semibold">Tema Stüdyosu</h2>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Her ayrıntıyı canlı özelleştir — anında kaydedilir
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onApplyPreset(currentPreset.id, currentPreset.config)
              }
              title="Seçili temayı varsayılana sıfırla"
              className="cursor-pointer rounded-lg p-1.5 transition hover:opacity-80"
              style={{ backgroundColor: "var(--bg-input)" }}
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg p-1.5 transition hover:opacity-80"
              style={{ backgroundColor: "var(--bg-input)" }}
              aria-label="Kapat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          className="grid grid-cols-5 border-b px-2 pt-2"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className="flex cursor-pointer flex-col items-center gap-1 border-b-2 px-1 pb-2.5 pt-1 text-[11px] font-medium transition"
                style={{
                  borderColor: active ? "var(--accent)" : "transparent",
                  color: active ? "var(--text-primary)" : "var(--text-muted)",
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* TAB 1: PRESETS */}
          {activeTab === "presets" && (
            <>
              <div className="space-y-2.5">
                <div
                  className="text-xs font-medium uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  Hazır Temalar
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {THEME_PRESETS.map((preset) => {
                    const active = preset.id === themeId;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onApplyPreset(preset.id, preset.config)}
                        className="flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition"
                        style={{
                          backgroundColor: active
                            ? "var(--bg-input)"
                            : "var(--bg-app)",
                          borderColor: active
                            ? "var(--accent)"
                            : "var(--border-subtle)",
                        }}
                      >
                        <span className="truncate">{preset.name}</span>
                        <div className="flex shrink-0 items-center -space-x-1">
                          <span
                            className="h-3.5 w-3.5 rounded-full border"
                            style={{
                              backgroundColor: preset.config.palette.bgApp,
                              borderColor: preset.config.palette.borderSubtle,
                            }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border"
                            style={{
                              backgroundColor: preset.config.palette.accent,
                              borderColor: preset.config.palette.borderSubtle,
                            }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Save current theme */}
              <div
                className="space-y-2.5 rounded-xl border p-3.5"
                style={{
                  backgroundColor: "var(--bg-app)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div
                  className="text-xs font-medium"
                  style={{ color: "var(--text-muted)" }}
                >
                  Mevcut Özelleştirmeyi Tema Olarak Kaydet
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newThemeName}
                    onChange={(e) => setNewThemeName(e.target.value)}
                    placeholder="Örn. Gece Pembe"
                    className="flex-1 rounded-lg border px-3 py-1.5 text-xs outline-none"
                    style={{
                      backgroundColor: "var(--bg-input)",
                      borderColor: "var(--border-subtle)",
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleSaveCustom}
                    disabled={!newThemeName.trim()}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-40"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    Kaydet
                  </button>
                </div>
              </div>

              {/* Custom saved themes */}
              {customThemes.length > 0 && (
                <div className="space-y-2">
                  <div
                    className="text-xs font-medium uppercase tracking-wider"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Kayıtlı Temalarım
                  </div>
                  <div className="space-y-2">
                    {customThemes.map((preset) => {
                      const active = preset.id === themeId;
                      return (
                        <div
                          key={preset.id}
                          className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs"
                          style={{
                            backgroundColor: active
                              ? "var(--bg-input)"
                              : "var(--bg-app)",
                            borderColor: active
                              ? "var(--accent)"
                              : "var(--border-subtle)",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              onApplyPreset(preset.id, preset.config)
                            }
                            className="flex flex-1 cursor-pointer items-center gap-2 text-left font-medium"
                          >
                            <span
                              className="h-3.5 w-3.5 rounded-full"
                              style={{
                                backgroundColor: preset.config.palette.accent,
                              }}
                            />
                            <span>{preset.name}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCustomTheme(preset.id)}
                            className="cursor-pointer rounded p-1 text-red-400 hover:bg-red-500/10"
                            title="Temayı sil"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 2: COLORS */}
          {activeTab === "colors" && (
            <div className="space-y-3">
              {lowContrast && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-300">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Bazı mesaj balonlarında yazı ile arka plan kontrastı düşük.
                    Okunabilirlik için yazı rengini açmayı veya koyulaştırmayı
                    deneyin.
                  </span>
                </div>
              )}

              <div className="space-y-2">
                {COLOR_FIELDS.map(({ key, label }) => (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs"
                    style={{
                      backgroundColor: "var(--bg-app)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span>{label}</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={palette[key]}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (/^#[0-9a-fA-F]{0,6}$/.test(val)) {
                            onChangeColor(key, val);
                          }
                        }}
                        maxLength={7}
                        className="w-20 rounded border px-1.5 py-0.5 text-center font-mono text-[11px] uppercase outline-none"
                        style={{
                          backgroundColor: "var(--bg-input)",
                          borderColor: "var(--border-subtle)",
                        }}
                      />
                      <input
                        type="color"
                        value={
                          /^#[0-9a-fA-F]{6}$/.test(palette[key])
                            ? palette[key]
                            : "#000000"
                        }
                        onChange={(e) => onChangeColor(key, e.target.value)}
                        className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: BACKGROUND */}
          {activeTab === "background" && (
            <div className="space-y-5">
              {/* Solid vs Gradient */}
              <div className="space-y-2">
                <div
                  className="text-xs font-medium uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  Sohbet Arka Plan Türü
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { value: "solid", label: "Düz Renk" },
                      { value: "gradient", label: "Gradyan" },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.value}
                      type="button"
                      onClick={() =>
                        onChangeAppearance("backgroundMode", mode.value)
                      }
                      className="cursor-pointer rounded-xl border py-2 text-xs font-medium transition"
                      style={{
                        backgroundColor:
                          appearance.backgroundMode === mode.value
                            ? "var(--accent)"
                            : "var(--bg-app)",
                        color:
                          appearance.backgroundMode === mode.value
                            ? "#ffffff"
                            : "var(--text-primary)",
                        borderColor:
                          appearance.backgroundMode === mode.value
                            ? "var(--accent)"
                            : "var(--border-subtle)",
                      }}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {appearance.backgroundMode === "gradient" && (
                <div
                  className="space-y-3 rounded-xl border p-3.5"
                  style={{
                    backgroundColor: "var(--bg-app)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span>Başlangıç Rengi</span>
                    <input
                      type="color"
                      value={appearance.gradientFrom}
                      onChange={(e) =>
                        onChangeAppearance("gradientFrom", e.target.value)
                      }
                      className="h-6 w-10 cursor-pointer rounded border-0 bg-transparent"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span>Bitiş Rengi</span>
                    <input
                      type="color"
                      value={appearance.gradientTo}
                      onChange={(e) =>
                        onChangeAppearance("gradientTo", e.target.value)
                      }
                      className="h-6 w-10 cursor-pointer rounded border-0 bg-transparent"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>Gradyan Açısı</span>
                      <span
                        className="font-mono"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {appearance.gradientAngle}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={15}
                      value={appearance.gradientAngle}
                      onChange={(e) =>
                        onChangeAppearance(
                          "gradientAngle",
                          Number(e.target.value)
                        )
                      }
                      className="w-full accent-[var(--accent)]"
                    />
                  </div>
                </div>
              )}

              {/* Pattern */}
              <div className="space-y-2.5">
                <div
                  className="text-xs font-medium uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  Arka Plan Deseni
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {PATTERNS.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => onChangeAppearance("pattern", p.value)}
                      className="cursor-pointer rounded-xl border py-2 text-xs font-medium transition"
                      style={{
                        backgroundColor:
                          appearance.pattern === p.value
                            ? "var(--accent)"
                            : "var(--bg-app)",
                        color:
                          appearance.pattern === p.value
                            ? "#ffffff"
                            : "var(--text-primary)",
                        borderColor:
                          appearance.pattern === p.value
                            ? "var(--accent)"
                            : "var(--border-subtle)",
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {appearance.pattern !== "none" && (
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-xs">
                      <span>Desen Yoğunluğu</span>
                      <span
                        className="font-mono"
                        style={{ color: "var(--text-muted)" }}
                      >
                        %{Math.round(appearance.patternOpacity * 100)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.02}
                      max={0.3}
                      step={0.01}
                      value={appearance.patternOpacity}
                      onChange={(e) =>
                        onChangeAppearance(
                          "patternOpacity",
                          Number(e.target.value)
                        )
                      }
                      className="w-full accent-[var(--accent)]"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: TYPOGRAPHY & BUBBLES */}
          {activeTab === "style" && (
            <div className="space-y-5">
              {/* Font family */}
              <div className="space-y-2">
                <div
                  className="text-xs font-medium uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  Yazı Tipi
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(FONT_STACKS) as FontChoice[]).map((fk) => (
                    <button
                      key={fk}
                      type="button"
                      onClick={() => onChangeAppearance("fontFamily", fk)}
                      className="cursor-pointer rounded-xl border px-3 py-2 text-xs font-medium transition"
                      style={{
                        fontFamily: FONT_STACKS[fk].css,
                        backgroundColor:
                          appearance.fontFamily === fk
                            ? "var(--accent)"
                            : "var(--bg-app)",
                        color:
                          appearance.fontFamily === fk
                            ? "#ffffff"
                            : "var(--text-primary)",
                        borderColor:
                          appearance.fontFamily === fk
                            ? "var(--accent)"
                            : "var(--border-subtle)",
                      }}
                    >
                      {FONT_STACKS[fk].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font size */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span>Yazı Boyutu</span>
                  <span
                    className="font-mono"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {appearance.fontSize}px
                  </span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={18}
                  step={1}
                  value={appearance.fontSize}
                  onChange={(e) =>
                    onChangeAppearance("fontSize", Number(e.target.value))
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              {/* Bubble radius */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span>Balon Köşe Yuvarlaklığı</span>
                  <span
                    className="font-mono"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {appearance.bubbleRadius}px
                  </span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={24}
                  step={2}
                  value={appearance.bubbleRadius}
                  onChange={(e) =>
                    onChangeAppearance("bubbleRadius", Number(e.target.value))
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              {/* Bubble style */}
              <div className="space-y-2">
                <div
                  className="text-xs font-medium uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  Balon Tarzı
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {BUBBLE_STYLES.map((bs) => (
                    <button
                      key={bs.value}
                      type="button"
                      onClick={() =>
                        onChangeAppearance("bubbleStyle", bs.value)
                      }
                      className="cursor-pointer rounded-xl border py-2 text-xs font-medium transition"
                      style={{
                        backgroundColor:
                          appearance.bubbleStyle === bs.value
                            ? "var(--accent)"
                            : "var(--bg-app)",
                        color:
                          appearance.bubbleStyle === bs.value
                            ? "#ffffff"
                            : "var(--text-primary)",
                        borderColor:
                          appearance.bubbleStyle === bs.value
                            ? "var(--accent)"
                            : "var(--border-subtle)",
                      }}
                    >
                      {bs.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Density */}
              <div className="space-y-2">
                <div
                  className="text-xs font-medium uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  Mesaj Aralığı
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {DENSITIES.map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => onChangeAppearance("density", d.value)}
                      className="cursor-pointer rounded-xl border py-2 text-xs font-medium transition"
                      style={{
                        backgroundColor:
                          appearance.density === d.value
                            ? "var(--accent)"
                            : "var(--bg-app)",
                        color:
                          appearance.density === d.value
                            ? "#ffffff"
                            : "var(--text-primary)",
                        borderColor:
                          appearance.density === d.value
                            ? "var(--accent)"
                            : "var(--border-subtle)",
                      }}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Show timestamps toggle */}
              <label
                className="flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
                style={{
                  backgroundColor: "var(--bg-app)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <span>Saat & Görüldü Bilgisini Göster</span>
                <input
                  type="checkbox"
                  checked={appearance.showTimestamps}
                  onChange={(e) =>
                    onChangeAppearance("showTimestamps", e.target.checked)
                  }
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
            </div>
          )}

          {/* TAB 5: SHARE / IMPORT */}
          {activeTab === "share" && (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span
                    className="text-xs font-medium uppercase tracking-wider"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Temanı Paylaş (JSON)
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyTheme()}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-white transition hover:opacity-90"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Kopyalandı
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Kopyala
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  readOnly
                  rows={6}
                  value={exportJson}
                  className="w-full rounded-xl border p-3 font-mono text-[11px] outline-none"
                  style={{
                    backgroundColor: "var(--bg-app)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-muted)",
                  }}
                />
              </div>

              <div className="space-y-2">
                <div
                  className="text-xs font-medium uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  Tema Kodu İçe Aktar
                </div>
                <textarea
                  rows={5}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder='Partnerinin gönderdiği {"palette": ...} tema kodunu buraya yapıştır...'
                  className="w-full rounded-xl border p-3 font-mono text-[11px] outline-none"
                  style={{
                    backgroundColor: "var(--bg-input)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
                {importFeedback && (
                  <div
                    className={`rounded-lg px-3 py-2 text-xs ${
                      importFeedback.type === "ok"
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-red-500/15 text-red-400"
                    }`}
                  >
                    {importFeedback.msg}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleImport}
                  disabled={!importText.trim()}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <Download className="h-3.5 w-3.5" />
                  Temayı Uygula
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

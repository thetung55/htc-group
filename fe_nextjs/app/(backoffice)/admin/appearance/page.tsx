"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, FieldLabel, Panel, RequirePermission, boxInput } from "@/components/admin/admin-ui";
import { MediaField } from "@/components/admin/media-picker";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage, extractFieldErrors } from "@/lib/error";
import {
  DEFAULT_SITE_APPEARANCE,
  SITE_THEME_PRESETS,
  SUPPORTED_SITE_FONTS,
  isValidHexColor,
  resolveSiteFontStack,
} from "@/lib/site-theme";
import { siteAppearanceAdmin } from "@/services/content-admin.service";
import type { AdminSiteAppearance } from "@/types/admin-content";

export default function AppearancePage() {
  return (
    <RequirePermission code={P.siteAppearance.get}>
      <AppearanceForm />
    </RequirePermission>
  );
}

function ColorInput({
  id,
  label,
  value,
  onChange,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  const pickerVal = isValidHexColor(value) ? value : "#000000";
  return (
    <div>
      <FieldLabel htmlFor={id} required>{label}</FieldLabel>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`Chọn ${label}`}
          value={pickerVal}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-rim bg-void p-1"
        />
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={7}
          placeholder="#00cdff"
          className={`${boxInput} font-mono ${error ? "border-danger" : ""}`}
        />
      </div>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

function AppearanceForm() {
  const can = useCan();
  const canEdit = can(P.siteAppearance.update);
  const { data, loading, error, reload } = useApi<AdminSiteAppearance>("site-appearance", () => siteAppearanceAdmin.get());

  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({
    lightLogoMediaId: DEFAULT_SITE_APPEARANCE.lightLogoMediaId,
    lightLogoUrl: DEFAULT_SITE_APPEARANCE.lightLogoUrl,
    darkLogoMediaId: DEFAULT_SITE_APPEARANCE.darkLogoMediaId,
    darkLogoUrl: DEFAULT_SITE_APPEARANCE.darkLogoUrl,
    fontFamily: DEFAULT_SITE_APPEARANCE.fontFamily,
    lightPrimaryColor: DEFAULT_SITE_APPEARANCE.lightPrimaryColor,
    lightBackgroundColor: DEFAULT_SITE_APPEARANCE.lightBackgroundColor,
    lightTextColor: DEFAULT_SITE_APPEARANCE.lightTextColor,
    darkPrimaryColor: DEFAULT_SITE_APPEARANCE.darkPrimaryColor,
    darkBackgroundColor: DEFAULT_SITE_APPEARANCE.darkBackgroundColor,
    darkTextColor: DEFAULT_SITE_APPEARANCE.darkTextColor,
  });

  useEffect(() => {
    if (!data) return;
    setF({
      lightLogoMediaId: data.lightLogoMediaId,
      lightLogoUrl: data.lightLogoUrl,
      darkLogoMediaId: data.darkLogoMediaId,
      darkLogoUrl: data.darkLogoUrl,
      fontFamily: data.fontFamily,
      lightPrimaryColor: data.lightPrimaryColor,
      lightBackgroundColor: data.lightBackgroundColor,
      lightTextColor: data.lightTextColor,
      darkPrimaryColor: data.darkPrimaryColor,
      darkBackgroundColor: data.darkBackgroundColor,
      darkTextColor: data.darkTextColor,
    });
  }, [data]);

  const fonts = data?.supportedFonts?.length ? data.supportedFonts : Object.keys(SUPPORTED_SITE_FONTS);

  const resetColorsAndFont = () => {
    setF((prev) => ({
      ...prev,
      fontFamily: DEFAULT_SITE_APPEARANCE.fontFamily,
      lightPrimaryColor: DEFAULT_SITE_APPEARANCE.lightPrimaryColor,
      lightBackgroundColor: DEFAULT_SITE_APPEARANCE.lightBackgroundColor,
      lightTextColor: DEFAULT_SITE_APPEARANCE.lightTextColor,
      darkPrimaryColor: DEFAULT_SITE_APPEARANCE.darkPrimaryColor,
      darkBackgroundColor: DEFAULT_SITE_APPEARANCE.darkBackgroundColor,
      darkTextColor: DEFAULT_SITE_APPEARANCE.darkTextColor,
    }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    const errs: Record<string, string> = {};
    const colorFields: (keyof typeof f)[] = [
      "lightPrimaryColor",
      "lightBackgroundColor",
      "lightTextColor",
      "darkPrimaryColor",
      "darkBackgroundColor",
      "darkTextColor",
    ];
    for (const k of colorFields) {
      if (!isValidHexColor(f[k] as string)) errs[k] = "Mã màu phải theo định dạng #RRGGBB";
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const r = await siteAppearanceAdmin.update({
        lightLogoMediaId: f.lightLogoMediaId,
        darkLogoMediaId: f.darkLogoMediaId,
        fontFamily: f.fontFamily,
        lightPrimaryColor: f.lightPrimaryColor.trim(),
        lightBackgroundColor: f.lightBackgroundColor.trim(),
        lightTextColor: f.lightTextColor.trim(),
        darkPrimaryColor: f.darkPrimaryColor.trim(),
        darkBackgroundColor: f.darkBackgroundColor.trim(),
        darkTextColor: f.darkTextColor.trim(),
      });
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã lưu cấu hình giao diện");
      reload();
    } catch (err) {
      setErrors(extractFieldErrors(err));
      toast.error(extractErrorMessage(err));
    } finally { setSaving(false); }
  };

  const previewFont = resolveSiteFontStack(f.fontFamily);
  const previewLightLogo = f.lightLogoUrl || f.darkLogoUrl;
  const previewDarkLogo = f.darkLogoUrl || f.lightLogoUrl;

  return (
    <AdminPage
      title="Cấu hình giao diện"
      subtitle="Trang chủ"
      actions={
        canEdit && (
          <Button type="button" size="sm" variant="secondary" onClick={resetColorsAndFont}>
            <RotateCcw className="h-3.5 w-3.5" /> Khôi phục màu &amp; font mặc định
          </Button>
        )
      }
    >
      <p className="mb-6 text-xs text-dim">
        Thiết lập logo, font hỗ trợ tiếng Việt và bảng màu cho hai chế độ Sáng / Tối trên toàn bộ website công khai.
      </p>
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}
      {loading && !data ? (
        <p className="text-sm text-dim">Đang tải cấu hình…</p>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-6">
          {canEdit && (
            <Panel title="Bộ màu gợi ý nhanh">
              <div className="grid gap-3 md:grid-cols-3">
                {SITE_THEME_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setF((prev) => ({
                        ...prev,
                        lightPrimaryColor: preset.lightPrimaryColor,
                        lightBackgroundColor: preset.lightBackgroundColor,
                        lightTextColor: preset.lightTextColor,
                        darkPrimaryColor: preset.darkPrimaryColor,
                        darkBackgroundColor: preset.darkBackgroundColor,
                        darkTextColor: preset.darkTextColor,
                      }))
                    }
                    className="group flex cursor-pointer flex-col items-start gap-2 rounded-xl border border-rim bg-void/80 p-4 text-left transition-all hover:border-gold/60 hover:bg-surface-hi"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-4 w-4 rounded-full border border-white/20"
                        style={{ backgroundColor: preset.darkPrimaryColor }}
                        aria-hidden
                      />
                      <span
                        className="h-4 w-4 rounded-full border border-white/20"
                        style={{ backgroundColor: preset.lightPrimaryColor }}
                        aria-hidden
                      />
                      <span className="text-xs font-semibold text-chalk group-hover:text-gold">{preset.label}</span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-dim">{preset.description}</p>
                  </button>
                ))}
              </div>
            </Panel>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Logo & Font chữ">
              <div className="space-y-5">
                <div>
                  <FieldLabel>Logo chế độ Sáng</FieldLabel>
                  <MediaField
                    value={f.lightLogoMediaId}
                    url={f.lightLogoUrl}
                    onChange={(id, m) => setF({ ...f, lightLogoMediaId: id, lightLogoUrl: m?.url ?? null })}
                  />
                  <p className="mt-1 text-xs text-dim">Hiển thị trên nền sáng. Nếu bỏ trống sẽ dùng logo chế độ Tối hoặc chữ RAVEN BLACK.</p>
                </div>
                <div>
                  <FieldLabel>Logo chế độ Tối</FieldLabel>
                  <MediaField
                    value={f.darkLogoMediaId}
                    url={f.darkLogoUrl}
                    onChange={(id, m) => setF({ ...f, darkLogoMediaId: id, darkLogoUrl: m?.url ?? null })}
                  />
                  <p className="mt-1 text-xs text-dim">Hiển thị trên nền tối. Nếu bỏ trống sẽ dùng logo chế độ Sáng hoặc chữ RAVEN BLACK.</p>
                </div>
                <div>
                  <FieldLabel htmlFor="sa-font" required>Font chữ website (hỗ trợ tiếng Việt)</FieldLabel>
                  <select
                    id="sa-font"
                    className={boxInput}
                    value={f.fontFamily}
                    onChange={(e) => setF({ ...f, fontFamily: e.target.value })}
                    disabled={!canEdit}
                  >
                    {fonts.map((font) => (
                      <option key={font} value={font}>{font}</option>
                    ))}
                  </select>
                  {errors.fontFamily && <p className="mt-1 text-xs text-danger">{errors.fontFamily}</p>}
                </div>
              </div>
            </Panel>

            <Panel title="Xem trước nhanh">
              <div className="space-y-4" style={{ fontFamily: previewFont }}>
                <div
                  className="rounded border p-5"
                  style={{
                    backgroundColor: isValidHexColor(f.lightBackgroundColor) ? f.lightBackgroundColor : "#ffffff",
                    color: isValidHexColor(f.lightTextColor) ? f.lightTextColor : "#141414",
                    borderColor: "rgba(128,128,128,0.3)",
                  }}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wider opacity-70">Chế độ Sáng</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {previewLightLogo ? <img src={previewLightLogo} alt="Logo sáng" className="h-8 w-auto object-contain" /> : <strong style={{ color: f.lightPrimaryColor }}>RAVEN BLACK</strong>}
                  </div>
                  <p className="text-lg font-bold" style={{ color: f.lightPrimaryColor }}>Thiết kế không gian Bar &amp; Beer Garden</p>
                  <p className="mt-1 text-xs opacity-80">Thiết kế &amp; thi công không gian quán bar, tiệc, beer garden và hệ thống ánh sáng chuyên nghiệp.</p>
                </div>

                <div
                  className="rounded border p-5"
                  style={{
                    backgroundColor: isValidHexColor(f.darkBackgroundColor) ? f.darkBackgroundColor : "#06090f",
                    color: isValidHexColor(f.darkTextColor) ? f.darkTextColor : "#f3f7fa",
                    borderColor: "rgba(128,128,128,0.3)",
                  }}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wider opacity-70">Chế độ Tối</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {previewDarkLogo ? <img src={previewDarkLogo} alt="Logo tối" className="h-8 w-auto object-contain" /> : <strong style={{ color: f.darkPrimaryColor }}>RAVEN BLACK</strong>}
                  </div>
                  <p className="text-lg font-bold" style={{ color: f.darkPrimaryColor }}>Thiết kế không gian Bar &amp; Beer Garden</p>
                  <p className="mt-1 text-xs opacity-80">Thiết kế &amp; thi công không gian quán bar, tiệc, beer garden và hệ thống ánh sáng chuyên nghiệp.</p>
                </div>
              </div>
            </Panel>
          </div>

          {canEdit && (
            <Panel title="Bộ màu gợi ý nhanh">
              <div className="grid gap-3 md:grid-cols-3">
                {SITE_THEME_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setF((prev) => ({
                        ...prev,
                        lightPrimaryColor: preset.lightPrimaryColor,
                        lightBackgroundColor: preset.lightBackgroundColor,
                        lightTextColor: preset.lightTextColor,
                        darkPrimaryColor: preset.darkPrimaryColor,
                        darkBackgroundColor: preset.darkBackgroundColor,
                        darkTextColor: preset.darkTextColor,
                      }))
                    }
                    className="group flex cursor-pointer flex-col items-start gap-2 rounded-xl border border-rim bg-void/80 p-4 text-left transition-all hover:border-gold/60 hover:bg-surface-hi"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-4 w-4 rounded-full border border-white/20"
                        style={{ backgroundColor: preset.darkPrimaryColor }}
                        aria-hidden
                      />
                      <span
                        className="h-4 w-4 rounded-full border border-white/20"
                        style={{ backgroundColor: preset.lightPrimaryColor }}
                        aria-hidden
                      />
                      <span className="text-xs font-semibold text-chalk group-hover:text-gold">{preset.label}</span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-dim">{preset.description}</p>
                  </button>
                ))}
              </div>
            </Panel>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Bảng màu chế độ Sáng (Light)">
              <div className="grid gap-4 sm:grid-cols-3">
                <ColorInput id="l-primary" label="Màu chủ đạo" value={f.lightPrimaryColor} onChange={(v) => setF({ ...f, lightPrimaryColor: v })} error={errors.lightPrimaryColor} />
                <ColorInput id="l-bg" label="Màu nền" value={f.lightBackgroundColor} onChange={(v) => setF({ ...f, lightBackgroundColor: v })} error={errors.lightBackgroundColor} />
                <ColorInput id="l-text" label="Màu chữ" value={f.lightTextColor} onChange={(v) => setF({ ...f, lightTextColor: v })} error={errors.lightTextColor} />
              </div>
            </Panel>

            <Panel title="Bảng màu chế độ Tối (Dark)">
              <div className="grid gap-4 sm:grid-cols-3">
                <ColorInput id="d-primary" label="Màu chủ đạo" value={f.darkPrimaryColor} onChange={(v) => setF({ ...f, darkPrimaryColor: v })} error={errors.darkPrimaryColor} />
                <ColorInput id="d-bg" label="Màu nền" value={f.darkBackgroundColor} onChange={(v) => setF({ ...f, darkBackgroundColor: v })} error={errors.darkBackgroundColor} />
                <ColorInput id="d-text" label="Màu chữ" value={f.darkTextColor} onChange={(v) => setF({ ...f, darkTextColor: v })} error={errors.darkTextColor} />
              </div>
            </Panel>
          </div>

          {canEdit && (
            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" /> {saving ? "Đang lưu…" : "Lưu cấu hình"}
              </Button>
            </div>
          )}
        </form>
      )}
    </AdminPage>
  );
}

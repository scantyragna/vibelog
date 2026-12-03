"use client";

import { useActionState, useEffect, useState } from "react";
import { saveSettingsAction } from "@/app/actions/admin-settings";
import { CURRENCIES, formatMoneyInput } from "@/lib/money";
import type { ActionState, Settings } from "@/lib/types";
import { FlashMessage } from "@/components/flash-message";
import { SubmitButton } from "@/components/submit-button";
import { extractLogoPalette } from "@/lib/theme";

type SettingsFormProps = {
  settings: Settings;
};

const initialState: ActionState = {};

export function SettingsForm({ settings }: SettingsFormProps) {
  const [state, formAction] = useActionState(saveSettingsAction, initialState);
  const errors = state.fieldErrors ?? {};
  const [logoPreview, setLogoPreview] = useState(settings.logo_image);
  const [primaryColor, setPrimaryColor] = useState(settings.theme_primary);
  const [accentColor, setAccentColor] = useState(settings.theme_accent);
  const [paletteMessage, setPaletteMessage] = useState("");

  useEffect(
    () => () => {
      if (logoPreview.startsWith("blob:")) URL.revokeObjectURL(logoPreview);
    },
    [logoPreview]
  );

  async function handleLogoChange(
    event: React.ChangeEvent<HTMLInputElement>
  ): Promise<void> {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    setLogoPreview(URL.createObjectURL(file));
    setPaletteMessage("Reading your logo colors...");
    try {
      const palette = await extractLogoPalette(file);
      setPrimaryColor(palette.primary);
      setAccentColor(palette.accent);
      setPaletteMessage("Suggested colors applied. You can adjust them below.");
    } catch (error) {
      console.error("Could not read logo colors:", error);
      setPaletteMessage(
        "We could not read colors from this logo. You can choose them manually."
      );
    }
  }

  return (
    <form action={formAction} encType="multipart/form-data">
      {state.error ? <FlashMessage message={state.error} tone="error" /> : null}

      <section className="panel" style={{ marginBottom: 20 }}>
        <div className="panel-head"><h2>Store identity</h2></div>
        <div className="panel-body form-grid">
          <div className="field">
            <label className="label" htmlFor="store_name">Store name</label>
            <input id="store_name" name="store_name" className="input" defaultValue={settings.store_name} />
            {errors.store_name ? <p className="field-error">{errors.store_name}</p> : null}
          </div>
          <div className="field">
            <label className="label" htmlFor="brand_tag">Brand label</label>
            <input id="brand_tag" name="brand_tag" className="input" defaultValue={settings.brand_tag} />
          </div>
          <div className="field span-2">
            <label className="label" htmlFor="tagline">Tagline</label>
            <input id="tagline" name="tagline" className="input" defaultValue={settings.tagline} />
          </div>
          <div className="field">
            <label className="label" htmlFor="business_type">Business type</label>
            <select
              id="business_type"
              name="business_type"
              className="select"
              defaultValue={settings.business_type}
            >
              <option value="food">Food &amp; drink</option>
              <option value="retail">Retail &amp; products</option>
              <option value="beauty">Beauty, hair &amp; wellness</option>
              <option value="services">Professional services</option>
              <option value="other">Other</option>
            </select>
            <span className="muted small">Sets a starting visual style. Colors come from your logo.</span>
            {errors.business_type ? <p className="field-error">{errors.business_type}</p> : null}
          </div>
          <div className="field span-2">
            <label className="label" htmlFor="logo_file">Store logo</label>
            {logoPreview ? (
              <div style={{ marginBottom: 12 }}>
                <img
                  src={logoPreview}
                  alt={`${settings.store_name} logo preview`}
                  style={{ maxWidth: 220, maxHeight: 100, objectFit: "contain" }}
                />
              </div>
            ) : null}
            <input
              id="logo_file"
              name="logo_file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              className="input"
              onChange={handleLogoChange}
            />
            <span className="muted small">
              JPG, PNG, WebP, GIF or AVIF, up to 5 MB. Uploading a logo suggests colors you can adjust.
            </span>
            {settings.logo_image ? (
              <label className="checkbox-row" style={{ marginTop: 10 }}>
                <input type="checkbox" name="remove_logo" value="1" />
                Remove current logo
              </label>
            ) : null}
            {paletteMessage ? <p className="muted small">{paletteMessage}</p> : null}
            {errors.logo ? <p className="field-error">{errors.logo}</p> : null}
          </div>
          <div className="field">
            <label className="label" htmlFor="theme_primary">Primary color</label>
            <input
              id="theme_primary"
              name="theme_primary"
              type="color"
              className="input"
              value={primaryColor}
              onChange={(event) => setPrimaryColor(event.currentTarget.value)}
            />
            {errors.theme_primary ? <p className="field-error">{errors.theme_primary}</p> : null}
          </div>
          <div className="field">
            <label className="label" htmlFor="theme_accent">Accent color</label>
            <input
              id="theme_accent"
              name="theme_accent"
              type="color"
              className="input"
              value={accentColor}
              onChange={(event) => setAccentColor(event.currentTarget.value)}
            />
            {errors.theme_accent ? <p className="field-error">{errors.theme_accent}</p> : null}
          </div>
          <div className="field span-2">
            <span className="label">Theme preview</span>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                aria-label={`Primary ${primaryColor}`}
                title={`Primary ${primaryColor}`}
                style={{ width: 30, height: 30, borderRadius: "50%", background: primaryColor }}
              />
              <span
                aria-label={`Accent ${accentColor}`}
                title={`Accent ${accentColor}`}
                style={{ width: 30, height: 30, borderRadius: "50%", background: accentColor }}
              />
              <span className="muted small">These colors update buttons, links, highlights, and supporting surfaces.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="panel" style={{ marginBottom: 20 }}>
        <div className="panel-head"><h2>Contact details</h2></div>
        <div className="panel-body form-grid">
          {[
            ["contact_email", "Email", settings.contact_email],
            ["phone", "Phone", settings.phone],
            ["whatsapp", "WhatsApp number", settings.whatsapp],
            ["address", "Address", settings.address],
            ["instagram", "Instagram", settings.instagram],
            ["facebook", "Facebook", settings.facebook],
            ["tiktok", "TikTok", settings.tiktok],
            ["business_hours", "Business hours", settings.business_hours],
          ].map(([name, label, value]) => (
            <div className="field" key={name}>
              <label className="label" htmlFor={name}>{label}</label>
              <input id={name} name={name} className="input" defaultValue={value} />
              {errors[name] ? <p className="field-error">{errors[name]}</p> : null}
            </div>
          ))}
        </div>
      </section>

      <section className="panel" style={{ marginBottom: 20 }}>
        <div className="panel-head"><h2>Commerce</h2></div>
        <div className="panel-body form-grid">
          <div className="field">
            <label className="label" htmlFor="currency">Currency</label>
            <select id="currency" name="currency" className="select" defaultValue={settings.currency}>
              {CURRENCIES.map((currency) => (
                <option key={currency.code} value={currency.code}>{currency.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="shipping_fee">Shipping fee</label>
            <input id="shipping_fee" name="shipping_fee" className="input" defaultValue={formatMoneyInput(settings.shipping_fee_cents)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="free_shipping_threshold">Free shipping threshold</label>
            <input id="free_shipping_threshold" name="free_shipping_threshold" className="input" defaultValue={formatMoneyInput(settings.free_shipping_threshold_cents)} />
          </div>
          <div className="field span-2">
            <label className="label" htmlFor="announcement">Announcement</label>
            <input id="announcement" name="announcement" className="input" defaultValue={settings.announcement} />
          </div>
        </div>
      </section>

      <section className="panel" style={{ marginBottom: 20 }}>
        <div className="panel-head"><h2>Homepage and copy</h2></div>
        <div className="panel-body form-grid">
          <div className="field span-2">
            <label className="label" htmlFor="hero_title">Hero heading</label>
            <input id="hero_title" name="hero_title" className="input" defaultValue={settings.hero_title} />
          </div>
          <div className="field span-2">
            <label className="label" htmlFor="hero_text">Hero text</label>
            <textarea id="hero_text" name="hero_text" className="textarea" defaultValue={settings.hero_text} />
          </div>
          <div className="field span-2">
            <label className="label" htmlFor="about_text">About text</label>
            <textarea id="about_text" name="about_text" className="textarea" defaultValue={settings.about_text} />
          </div>
          <div className="field span-2">
            <label className="label" htmlFor="turnaround_note">Turnaround note</label>
            <textarea id="turnaround_note" name="turnaround_note" className="textarea" defaultValue={settings.turnaround_note} />
          </div>
        </div>
      </section>

      <SubmitButton className="btn btn-primary" pendingText="Saving...">
        Save store settings
      </SubmitButton>
    </form>
  );
}

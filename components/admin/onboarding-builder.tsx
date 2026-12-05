"use client";

import { useEffect, useState, useTransition, type CSSProperties } from "react";
import {
  completeStoreOnboarding,
  generateStorefrontOptions,
  type StoreOnboardingResult,
  type StorefrontDraft,
} from "@/app/actions/admin-onboarding";
import { ArrowRightIcon, ArrowUpIcon, SparkleIcon } from "@/components/icons";
import { getStorefrontLayout, STOREFRONT_LAYOUT_LABELS } from "@/lib/storefront-design";
import { extractLogoPalette } from "@/lib/theme";

type OnboardingBuilderProps = {
  store: { name: string; slug: string; phone: string; email: string };
};

const STEPS = [
  { title: "What you offer", description: "Start with what customers can buy or book." },
  { title: "The people you serve", description: "Help the draft speak to the right customers." },
  { title: "Where to find you", description: "Add a location if it belongs on your storefront." },
  { title: "Your logo", description: "Bring an existing identity, or add it later." },
  { title: "A few real photos", description: "Use your own work. Photos are optional for the first draft." },
] as const;

const SECTION_LABELS: Record<StorefrontDraft["section_order"][number], string> = {
  featured_products: "Featured products",
  about: "About your business",
  contact: "Contact details",
};

export function OnboardingBuilder({ store }: OnboardingBuilderProps) {
  const [step, setStep] = useState(0);
  const [stepDirection, setStepDirection] = useState<"forward" | "back">("forward");
  const [answers, setAnswers] = useState({
    businessType: "other",
    customers: "",
    offer: "",
    differentiator: "",
    address: "",
  });
  const [draft, setDraft] = useState<StorefrontDraft | null>(null);
  const [options, setOptions] = useState<StorefrontDraft[] | null>(null);
  const [result, setResult] = useState<StoreOnboardingResult | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [isGenerating, setIsGenerating] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [logoPreview, setLogoPreview] = useState("");
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview("");
      return;
    }

    const previewUrl = URL.createObjectURL(logoFile);
    setLogoPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [logoFile]);

  useEffect(() => {
    if (galleryFiles.length === 0) {
      setGalleryPreviews([]);
      return;
    }

    const previewUrls = galleryFiles.map((file) => URL.createObjectURL(file));
    setGalleryPreviews(previewUrls);
    return () => previewUrls.forEach((previewUrl) => URL.revokeObjectURL(previewUrl));
  }, [galleryFiles]);

  function updateAnswer(key: keyof typeof answers, value: string) {
    setAnswers((current) => ({ ...current, [key]: value }));
  }

  function generateDesignOptions() {
    setError("");
    setIsGenerating(true);
    startTransition(async () => {
      try {
        const brandPalette = logoFile ? await extractLogoPalette(logoFile) : null;
        const photoPalettes = await Promise.all(galleryFiles.map(extractLogoPalette));
        const response = await generateStorefrontOptions({
          ...answers,
          photoPalettes,
          brandPalette,
        });
        if (response.ok) {
          setOptions(response.options);
          setDraft(null);
        } else {
          setError(response.error);
        }
      } catch (generationError) {
        setError(
          generationError instanceof Error
            ? generationError.message
            : "Could not read the selected logo. Try another image."
        );
      } finally {
        setIsGenerating(false);
      }
    });
  }

  function publishStorefront() {
    if (!draft) return;
    setError("");
    startTransition(async () => {
      const response = await completeStoreOnboarding({
        ...answers,
        businessName: store.name,
        slug: store.slug,
        phone: store.phone,
        email: store.email,
        draft,
        logoFile,
        galleryFiles,
      });
      if (response.ok) setResult(response.store);
      else setError(response.error);
    });
  }

  function moveSection(index: number, direction: -1 | 1) {
    if (!draft) return;
    const target = index + direction;
    if (target < 0 || target >= draft.section_order.length) return;
    const sectionOrder = [...draft.section_order];
    [sectionOrder[index], sectionOrder[target]] = [sectionOrder[target], sectionOrder[index]];
    setDraft({ ...draft, section_order: sectionOrder });
  }

  if (isGenerating) {
    return (
      <section
        className="storefront-generation"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <div className="storefront-generation-art" aria-hidden="true">
          <div className="storefront-generation-glow" />
          <div className="storefront-generation-card storefront-generation-card-back">
            <span />
            <i />
            <b />
          </div>
          <div className="storefront-generation-card storefront-generation-card-middle">
            <span />
            <i />
            <b />
          </div>
          <div className="storefront-generation-card storefront-generation-card-front">
            <span />
            <i />
            <b />
          </div>
          <div className="storefront-generation-spark"><SparkleIcon /></div>
        </div>
        <div className="storefront-generation-copy">
          <p className="eyebrow">Your AI design studio</p>
          <h2>Bringing your storefront to life</h2>
          <p>Shaping your business details, brand colors, and photos into three designs to explore.</p>
          <div className="storefront-generation-status">
            <span />
            Creating your storefront designs
          </div>
        </div>
      </section>
    );
  }

  if (result) {
    return (
      <section className="store-ready-panel">
        <div className="store-ready-mark"><SparkleIcon /></div>
        <div>
          <h2>Your storefront is ready to review.</h2>
          <p>Your selected design is live. Keep shaping the shop from your workspace whenever you like.</p>
        </div>
        <a className="btn btn-primary" href={result.publicUrl} target="_blank" rel="noreferrer">
          Preview storefront <ArrowRightIcon />
        </a>
        <a className="store-ready-workspace" href="/admin">Go to your workspace</a>
      </section>
    );
  }

  if (options && !draft) {
    return (
      <section className="storefront-design-options" aria-labelledby="storefront-options-title">
        <div className="storefront-review-heading">
          <div>
            <h2 id="storefront-options-title">Choose the storefront that feels like your business.</h2>
            <p>The AI designer created three complete layouts from your business details and extracted logo/photo colors. Your actual logo and photos appear in each preview.</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={generateDesignOptions} disabled={pending}>
            {pending ? "Creating new designs..." : "Generate three new designs"}
          </button>
        </div>

        {error ? <p className="field-error" role="alert">{error}</p> : null}

        <div className="storefront-option-grid">
          {options.map((option) => {
            const layout = getStorefrontLayout(option.storefront_layout);
            const previewStyle = {
              "--preview-primary": option.theme_primary,
              "--preview-accent": option.theme_accent,
            } as CSSProperties;

            return (
              <button
                type="button"
                key={layout}
                className="storefront-option"
                onClick={() => setDraft(option)}
                disabled={pending}
                aria-label={`Choose ${option.concept_name}: ${option.concept_summary}`}
              >
                <div
                  className="storefront-option-preview"
                  data-storefront-layout={layout}
                  style={previewStyle}
                >
                  <header>
                    {logoPreview ? (
                      <img src={logoPreview} alt="" />
                    ) : (
                      <span className="preview-store-monogram">{store.name.slice(0, 1).toUpperCase()}</span>
                    )}
                    <strong>{store.name}</strong>
                    <span>Shop</span>
                  </header>
                  <div className="storefront-option-hero">
                    <div>
                      <small>{STOREFRONT_LAYOUT_LABELS[layout]}</small>
                      <h3>{option.hero_title}</h3>
                      <p>{option.hero_text}</p>
                    </div>
                    {galleryPreviews[0] ? (
                      <img src={galleryPreviews[0]} alt="" />
                    ) : (
                      <span className="storefront-option-placeholder">{store.name.slice(0, 1).toUpperCase()}</span>
                    )}
                  </div>
                  {galleryPreviews.length > 1 ? (
                    <div className="storefront-option-photo-strip" aria-hidden="true">
                      {galleryPreviews.slice(1, 4).map((previewUrl) => <img key={previewUrl} src={previewUrl} alt="" />)}
                    </div>
                  ) : null}
                  <div className="storefront-option-sections">
                    <span>Products</span><span>Our story</span><span>Contact</span>
                  </div>
                </div>
                <span className="storefront-option-details">
                  <span>
                    <strong>{option.concept_name}</strong>
                    <small>{STOREFRONT_LAYOUT_LABELS[layout]}</small>
                  </span>
                  <span className="storefront-option-swatches" aria-label="Generated brand colors">
                    <i style={{ backgroundColor: option.theme_primary }} />
                    <i style={{ backgroundColor: option.theme_accent }} />
                  </span>
                  <span className="storefront-option-summary">{option.concept_summary}</span>
                  <span className="storefront-option-cta">Choose this design <ArrowRightIcon /></span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  if (draft) {
    const previewStyle = {
      "--preview-primary": draft.theme_primary,
      "--preview-accent": draft.theme_accent,
    } as CSSProperties;

    return (
      <div className="storefront-review">
        <div className="storefront-review-heading">
          <div>
            <h2>{draft.concept_name}</h2>
            <p>{draft.concept_summary} Edit the words, colors, and section order before publishing.</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => setDraft(null)} disabled={pending}>
            Choose a different design
          </button>
        </div>

        {error ? <p className="field-error" role="alert">{error}</p> : null}

        <div className="storefront-review-grid">
          <section className="storefront-edit-panel" aria-label="Edit your storefront draft">
            <div className="storefront-edit-section">
              <h3>Homepage words</h3>
              <label className="field">
                <span className="label">Main heading</span>
                <input className="input" maxLength={70} value={draft.hero_title} onChange={(event) => setDraft({ ...draft, hero_title: event.currentTarget.value })} />
              </label>
              <label className="field">
                <span className="label">Introduction</span>
                <textarea className="textarea" maxLength={240} value={draft.hero_text} onChange={(event) => setDraft({ ...draft, hero_text: event.currentTarget.value })} />
              </label>
              <label className="field">
                <span className="label">About your business</span>
                <textarea className="textarea" maxLength={700} value={draft.about_text} onChange={(event) => setDraft({ ...draft, about_text: event.currentTarget.value })} />
              </label>
              <label className="field">
                <span className="label">Announcement <span className="muted">(optional)</span></span>
                <input className="input" maxLength={140} value={draft.announcement} onChange={(event) => setDraft({ ...draft, announcement: event.currentTarget.value })} placeholder="Leave blank if you have no announcement" />
              </label>
            </div>

            <div className="storefront-edit-section">
              <h3>Brand colors</h3>
              <div className="storefront-color-fields">
                <label className="field">
                  <span className="label">Primary</span>
                  <span className="color-input-wrap"><input type="color" value={draft.theme_primary} onChange={(event) => setDraft({ ...draft, theme_primary: event.currentTarget.value })} /><code>{draft.theme_primary}</code></span>
                </label>
                <label className="field">
                  <span className="label">Accent</span>
                  <span className="color-input-wrap"><input type="color" value={draft.theme_accent} onChange={(event) => setDraft({ ...draft, theme_accent: event.currentTarget.value })} /><code>{draft.theme_accent}</code></span>
                </label>
              </div>
              <p className="muted small">A starting palette, not a finished identity. You can change it later.</p>
            </div>

            <div className="storefront-edit-section">
              <h3>Designed page structure</h3>
              <p className="muted small">The AI chose a layout and section order to suit your business. Adjust the flow if you want.</p>
              <ol className="storefront-section-order">
                {draft.section_order.map((section, index) => (
                  <li key={section}>
                    <span>{SECTION_LABELS[section]}</span>
                    <span>
                      <button type="button" onClick={() => moveSection(index, -1)} disabled={pending || index === 0} aria-label={`Move ${SECTION_LABELS[section]} up`}><ArrowUpIcon /></button>
                      <button type="button" onClick={() => moveSection(index, 1)} disabled={pending || index === draft.section_order.length - 1} aria-label={`Move ${SECTION_LABELS[section]} down`}><ArrowUpIcon className="icon-down" /></button>
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="storefront-edit-section">
              <h3>Brand materials</h3>
              <label className="field">
                <span className="label">Logo <span className="muted">(optional)</span></span>
                <input className="input" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => setLogoFile(event.currentTarget.files?.[0] || null)} />
              </label>
              <label className="field">
                <span className="label">Storefront photos <span className="muted">(up to 6)</span></span>
                <input className="input" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={(event) => setGalleryFiles(Array.from(event.currentTarget.files || []).slice(0, 6))} />
                <span className="muted small">Your real products, space, or work. No generated images are added.</span>
              </label>
              {galleryFiles.length > 0 ? <p className="upload-count">{galleryFiles.length} photo{galleryFiles.length === 1 ? "" : "s"} selected</p> : null}
            </div>

            <div className="storefront-review-actions">
              <button type="button" className="btn btn-secondary" onClick={() => { setOptions(null); setDraft(null); }} disabled={pending}>Back to business details</button>
              <button type="button" className="btn btn-primary" onClick={publishStorefront} disabled={pending || !draft.hero_title.trim() || !draft.hero_text.trim()}>
                {pending ? "Publishing your storefront..." : "Publish my storefront"}
                {!pending ? <ArrowRightIcon /> : null}
              </button>
            </div>
          </section>

          <aside className="storefront-preview-wrap">
            <p className="storefront-preview-label">Live preview · {store.name}</p>
            <div className="storefront-live-preview" style={previewStyle}>
              <header>
                {logoPreview ? <img className="preview-store-logo" src={logoPreview} alt="" /> : <span className="preview-store-monogram">{store.name.slice(0, 1).toUpperCase()}</span>}
                <strong>{store.name}</strong><span>Shop</span>
              </header>
              {draft.announcement ? <div className="preview-announcement">{draft.announcement}</div> : null}
              <div className="preview-store-hero" data-storefront-layout={getStorefrontLayout(draft.storefront_layout)}>
                <div><small>{answers.businessType} · {draft.design_direction}</small><h3>{draft.hero_title || "Your shop, in your words."}</h3><p>{draft.hero_text || "Your introduction will appear here."}</p><span>Explore the shop <ArrowRightIcon /></span></div>
                {galleryPreviews[0] ? <div className="preview-store-image"><img src={galleryPreviews[0]} alt="Selected storefront preview" /></div> : <div className="preview-store-placeholder"><span>{store.name.slice(0, 1).toUpperCase()}</span><small>Your photos will bring this space to life</small></div>}
              </div>
              {draft.section_order.map((section) => (
                <section key={section} className="preview-store-section">
                  <small>{SECTION_LABELS[section]}</small>
                  <h4>{section === "featured_products" ? "Your products will live here" : section === "about" ? "A little about us" : "Come say hello"}</h4>
                  <p>{section === "featured_products" ? "Add products from your workspace when you are ready." : section === "about" ? draft.about_text || "Your story will appear here." : answers.address || "Your contact details will appear here."}</p>
                </section>
              ))}
              <footer>{store.name} · Designed around your brand.</footer>
            </div>
            <p className="storefront-preview-note">Your selected layout, palette, logo, and photos are reflected here. Add products from your workspace after publishing.</p>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="onboarding-workspace">
      <div className="onboarding-progress" aria-label={`Question ${step + 1} of ${STEPS.length}`}>
        <div><span>Question {step + 1} of {STEPS.length}</span><strong>{STEPS[step].title}</strong></div>
        <div className="onboarding-progress-track"><span style={{ transform: `scaleX(${(step + 1) / STEPS.length})` }} /></div>
      </div>
      <section
        key={step}
        className="onboarding-question"
        data-step-direction={stepDirection}
      >
        <h2>{STEPS[step].title}</h2>
        <p>{STEPS[step].description}</p>
        {error ? <p className="field-error" role="alert">{error}</p> : null}

        {step === 0 ? (
          <div className="form-grid">
            <label className="field span-2"><span className="label">What do people mainly buy or book?</span><textarea className="textarea" value={answers.offer} onChange={(event) => updateAnswer("offer", event.currentTarget.value)} maxLength={200} required placeholder="Custom cakes, haircuts, print orders..." /></label>
            <label className="field"><span className="label">Business type</span><select className="select" value={answers.businessType} onChange={(event) => updateAnswer("businessType", event.currentTarget.value)}><option value="food">Food and drink</option><option value="retail">Retail and products</option><option value="beauty">Beauty and wellness</option><option value="services">Professional services</option><option value="other">Something else</option></select></label>
          </div>
        ) : null}
        {step === 1 ? (
          <div className="form-grid">
            <label className="field span-2"><span className="label">Who are your best customers?</span><input className="input" value={answers.customers} onChange={(event) => updateAnswer("customers", event.currentTarget.value)} maxLength={200} required placeholder="Families nearby, offices, brides..." /></label>
            <label className="field span-2"><span className="label">What makes your business different?</span><textarea className="textarea" value={answers.differentiator} onChange={(event) => updateAnswer("differentiator", event.currentTarget.value)} maxLength={200} placeholder="Local craft, personal service, made-to-order..." /></label>
          </div>
        ) : null}
        {step === 2 ? (
          <div className="form-grid">
            <label className="field span-2"><span className="label">Business address <span className="muted">(optional)</span></span><input className="input" value={answers.address} onChange={(event) => updateAnswer("address", event.currentTarget.value)} maxLength={300} placeholder="Street, city or area" /></label>
            <p className="muted small span-2">Only include a public business address. Your account email and phone will be used as the store contact details.</p>
          </div>
        ) : null}
        {step === 3 ? (
          <div className="form-grid">
            <label className="field span-2"><span className="label">Upload a logo <span className="muted">(optional)</span></span><input className="input" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => setLogoFile(event.currentTarget.files?.[0] || null)} /><span className="muted small">PNG, JPEG, WebP or AVIF. You can add or change your logo later.</span></label>
          </div>
        ) : null}
        {step === 4 ? (
          <div className="form-grid">
            <label className="field span-2"><span className="label">Storefront photos <span className="muted">(optional, up to 6)</span></span><input className="input" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={(event) => setGalleryFiles(Array.from(event.currentTarget.files || []).slice(0, 6))} /><span className="muted small">Use real photos of your products, service, team, or workspace. The draft uses your photos as provided; it does not generate imagery.</span></label>
            {galleryFiles.length > 0 ? <p className="upload-count span-2">{galleryFiles.length} photo{galleryFiles.length === 1 ? "" : "s"} selected</p> : null}
          </div>
        ) : null}

        <div className="onboarding-controls">
          {step > 0 ? <button className="btn btn-secondary" type="button" onClick={() => { setError(""); setStepDirection("back"); setStep((current) => current - 1); }} disabled={pending}>Back</button> : <span />}
          {step < STEPS.length - 1 ? (
            <button className="btn btn-primary" type="button" onClick={() => {
              setError("");
              if (step === 0 && !answers.offer.trim()) return setError("Tell us what customers can buy or book.");
              if (step === 1 && !answers.customers.trim()) return setError("Tell us who you serve.");
              setStepDirection("forward");
              setStep((current) => current + 1);
            }} disabled={pending}>Continue <ArrowRightIcon /></button>
          ) : (
            <button className="btn btn-primary" type="button" onClick={generateDesignOptions} disabled={pending || !answers.offer.trim() || !answers.customers.trim()}>
              {pending ? "Designing your storefront..." : "Generate storefront designs"} {!pending ? <SparkleIcon /> : null}
            </button>
          )}
        </div>
        {step === STEPS.length - 1 ? <p className="onboarding-powered-note"><SparkleIcon /> The AI designer uses colors extracted from your logo and photos. Your original images are placed in every layout preview.</p> : null}
      </section>
    </div>
  );
}

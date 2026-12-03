"use client";

import { useState, useTransition } from "react";
import {
  applyBrandBrief,
  generateBrandBrief,
  type BrandBrief,
} from "@/app/actions/admin-ai";

export function BrandBuilder() {
  const [brief, setBrief] = useState<BrandBrief | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [applied, setApplied] = useState(false);

  function generateBrief(formData: FormData) {
    setError("");
    setApplied(false);
    startTransition(async () => {
      const result = await generateBrandBrief({
        audience: String(formData.get("audience") ?? ""),
        personality: String(formData.get("personality") ?? ""),
        offer: String(formData.get("offer") ?? ""),
        differentiator: String(formData.get("differentiator") ?? ""),
      });
      if (result.ok) setBrief(result.brief);
      else setError(result.error);
    });
  }

  function applyBrief() {
    if (!brief) return;
    setError("");
    startTransition(async () => {
      const result = await applyBrandBrief(brief);
      if (result.ok) setApplied(true);
      else setError(result.error);
    });
  }

  return (
    <div className="panel" style={{ marginBottom: 20 }}>
      <div className="panel-head">
        <div>
          <p className="eyebrow">AI assistant</p>
          <h2>Brand Builder</h2>
        </div>
      </div>
      <div className="panel-body">
        {error ? <p className="field-error">{error}</p> : null}

        <form action={generateBrief} className="form-grid">
          <div className="field">
            <label className="label" htmlFor="audience">Who are your best customers?</label>
            <input id="audience" name="audience" className="input" required placeholder="Families, nearby offices, brides..." />
          </div>
          <div className="field">
            <label className="label" htmlFor="personality">How should the brand feel?</label>
            <select id="personality" name="personality" className="select" defaultValue="warm">
              <option value="warm">Warm and welcoming</option>
              <option value="modern">Clean and modern</option>
              <option value="premium">Premium and refined</option>
              <option value="bold">Bold and energetic</option>
              <option value="handcrafted">Personal and handcrafted</option>
            </select>
          </div>
          <div className="field span-2">
            <label className="label" htmlFor="offer">What do people mainly buy or book?</label>
            <input id="offer" name="offer" className="input" required placeholder="Custom cakes, haircuts, print orders..." />
          </div>
          <div className="field span-2">
            <label className="label" htmlFor="differentiator">What makes your business different?</label>
            <input id="differentiator" name="differentiator" className="input" placeholder="Local materials, fast turnaround, family-owned..." />
          </div>
          <div className="span-2">
            <button className="btn btn-primary" type="submit" disabled={pending}>
              {pending ? "Building..." : "Build my homepage"}
            </button>
          </div>
        </form>

        {brief ? (
          <div style={{ marginTop: 24 }}>
            <div className="panel-head"><h3>Homepage direction: {brief.design_direction}</h3></div>
            <div className="form-grid" style={{ paddingTop: 16 }}>
              <div className="field span-2"><span className="label">Hero heading</span><p>{brief.hero_title}</p></div>
              <div className="field span-2"><span className="label">Hero text</span><p>{brief.hero_text}</p></div>
              <div className="field span-2"><span className="label">About</span><p>{brief.about_text}</p></div>
              <div className="field span-2"><span className="label">Announcement</span><p>{brief.announcement || "No announcement"}</p></div>
              <div className="span-2">
                <button className="btn btn-primary" type="button" onClick={applyBrief} disabled={pending || applied}>
                  {applied ? "Homepage copy applied" : "Apply this copy"}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

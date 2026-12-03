"use client";

import { useEffect, useState, useTransition } from "react";
import {
  generateAdDrafts,
  publishAd,
  saveAdMedia,
  startSocialConnection,
  saveSocialConnection,
  type AdDraft,
} from "@/app/actions/admin-ai";

type AdStudioProps = {
  products: Record<string, unknown>[];
  categories: Record<string, unknown>[];
  creatives: AdDraft[];
  media: Array<{ id: number; name: string; media_type: string; path: string }>;
  connections: Array<{ platform: string; handle: string; status: string; auto_post: number }>;
};

export function AdStudio({ products, categories, creatives: initialCreatives, media, connections }: AdStudioProps) {
  const [platform, setPlatform] = useState("All platforms");
  const [ads, setAds] = useState<AdDraft[]>(initialCreatives);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("oauth") === "connected") setError("");
    const oauthError = params.get("oauth_error");
    if (oauthError) setError(decodeURIComponent(oauthError));
  }, []);

  function generate(formData: FormData) {
    setError("");
    setCopied("");
    startTransition(async () => {
      const result = await generateAdDrafts({
        promotion: String(formData.get("promotion") ?? ""),
        goal: String(formData.get("ad_goal") ?? ""),
        productId: Number(formData.get("product_id") || 0) || undefined,
      });
      if (result.ok) setAds(result.ads);
      else setError(result.error);
    });
  }

  async function uploadMedia(formData: FormData) {
    setError("");
    const result = await saveAdMedia(formData);
    if (!result.ok) setError(result.error);
  }

  async function connectAccount(formData: FormData) {
    setError("");
    const result = await saveSocialConnection(formData);
    if (!result.ok) setError(result.error);
  }

  async function startConnection(formData: FormData) {
    setError("");
    const result = await startSocialConnection(formData);
    if (result.ok) window.location.assign(result.url);
    else setError(result.error);
  }

  async function postDraft(ad: AdDraft) {
    if (!ad.id) {
      setError("Save or regenerate this draft before posting.");
      return;
    }
    setError("");
    startTransition(async () => {
      const result = await publishAd(ad.id as number);
      if (result.ok) {
        setAds((current) => current.map((item) => item.id === ad.id ? { ...item, status: "published" } : item));
      } else {
        setError(result.error);
        setAds((current) => current.map((item) => item.id === ad.id ? { ...item, status: "failed" } : item));
      }
    });
  }

  async function copyDraft(ad: AdDraft) {
    const text = [ad.headline, ad.body, ad.call_to_action, ad.hashtags.join(" ")].join("\n\n");
    await navigator.clipboard.writeText(text);
    setCopied(ad.platform);
  }

  const visibleAds = platform === "All platforms"
    ? ads
    : ads.filter((ad) => ad.platform === platform);

  return (
    <>
      <div className="panel" style={{ marginBottom: 20 }}>
        <div className="panel-head">
          <div>
            <p className="eyebrow">AI campaign assistant</p>
            <h2>Create campaign drafts</h2>
          </div>
        </div>
        <div className="panel-body">
          {error ? <p className="field-error">{error}</p> : null}
          <form action={generate} className="form-grid">
            <div className="field span-2">
              <label className="label" htmlFor="promotion">What are you promoting?</label>
              <input
                id="promotion"
                name="promotion"
                className="input"
                required
                placeholder="A new service, product, seasonal offer or local event"
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="product_id">Product or service</label>
              <select id="product_id" name="product_id" className="select" defaultValue="">
                <option value="">Best featured item</option>
                {products.map((product) => (
                  <option key={String(product.id)} value={String(product.id)}>
                    {String(product.name)} — {String(product.category_name || "Catalogue")}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="label" htmlFor="ad_goal">Campaign goal</label>
              <select id="ad_goal" name="ad_goal" className="select" defaultValue="Get more inquiries">
                <option>Get more inquiries</option>
                <option>Drive store visits</option>
                <option>Promote a new product</option>
                <option>Build local awareness</option>
              </select>
            </div>
            <div className="field">
              <label className="label" htmlFor="platform">Platform</label>
              <select
                id="platform"
                className="select"
                value={platform}
                onChange={(event) => setPlatform(event.currentTarget.value)}
              >
                <option>All platforms</option>
                <option>Instagram</option>
                <option>Facebook</option>
                <option>TikTok</option>
              </select>
            </div>
            <div className="span-2">
              <button className="btn btn-primary" type="submit" disabled={pending}>
                {pending ? "Writing drafts..." : "Generate ad drafts"}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="form-grid" style={{ marginBottom: 20 }}>
        <section className="panel">
          <div className="panel-head"><h2>Ad media</h2></div>
          <div className="panel-body">
            <form action={uploadMedia} className="form-grid">
              <div className="field span-2">
                <label className="label" htmlFor="ad_media">Upload image or video</label>
                <input id="ad_media" name="ad_media" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" className="input" />
                <span className="muted small">Images and videos up to 50 MB. Videos are queued for platform review and future auto-posting.</span>
              </div>
              <button className="btn btn-secondary" type="submit" disabled={pending}>Upload media</button>
            </form>
            {media.length > 0 ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginTop: 16 }}>
                {media.slice(0, 6).map((item) => (
                  <div key={item.id} style={{ border: "1px solid var(--line)", borderRadius: 8, padding: 8 }}>
                    {item.media_type === "image" ? (
                      <img src={item.path} alt={item.name} style={{ width: "100%", aspectRatio: "1", objectFit: "cover", borderRadius: 6 }} />
                    ) : (
                      <video src={item.path} controls style={{ width: "100%", aspectRatio: "1", objectFit: "cover", borderRadius: 6 }} />
                    )}
                    <p className="muted small" style={{ margin: "8px 0 0" }}>{item.name}</p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head"><h2>Social accounts</h2></div>
          <div className="panel-body">
            {["Instagram", "Facebook", "TikTok", "YouTube", "LinkedIn"].map((name) => {
              const connection = connections.find((item) => item.platform === name);
              return (
                <form action={startConnection} key={name} className="form-grid" style={{ marginBottom: 14 }}>
                  <input type="hidden" name="platform" value={name} />
                  <div className="field span-2">
                    <label className="label" htmlFor={`handle-${name}`}>{name}</label>
                    <input id={`handle-${name}`} name="handle" className="input" defaultValue={connection?.handle || ""} placeholder="Account or page link" />
                  </div>
                  <label className="checkbox-row span-2">
                    <input type="checkbox" name="auto_post" defaultChecked={Boolean(connection?.auto_post)} />
                    Allow future daily auto-posting
                  </label>
                  <button className="btn btn-secondary" type="submit" disabled={pending}>Connect account</button>
                  <span className="muted small">Status: {connection?.status === "pending" ? "OAuth approval needed" : "Not connected"}</span>
                </form>
              );
            })}
          </div>
        </section>
      </div>

      {ads.length > 0 ? (
        <div>
          <div className="admin-page-head" style={{ marginBottom: 12 }}>
            <div>
              <p className="eyebrow">Drafts</p>
              <h2>Ready for review</h2>
            </div>
            <span className="status-badge status-pending">Not published</span>
          </div>

          {visibleAds.map((ad, index) => (
            <article className="panel" style={{ marginBottom: 16 }} key={`${ad.platform}-${index}`}>
              <div className="panel-head">
                <h3>{ad.platform}</h3>
                <button className="btn btn-secondary" type="button" onClick={() => copyDraft(ad)}>
                  {copied === ad.platform ? "Copied" : "Copy draft"}
                </button>
              </div>
              <div className="panel-body">
                {ad.image_url ? (
                  <img
                    src={ad.image_url}
                    alt=""
                    style={{ width: "100%", maxHeight: 360, objectFit: "cover", borderRadius: 8, marginBottom: 16 }}
                  />
                ) : null}
                <div className="field span-2">
                  <span className="label">Headline</span>
                  <p><strong>{ad.headline}</strong></p>
                </div>
                <div className="field span-2">
                  <span className="label">Post copy</span>
                  <p>{ad.body}</p>
                </div>
                <p className="muted small">Suggested action: {ad.call_to_action}</p>
                <p className="muted small">
                  {ad.hashtags.map((tag) => tag.startsWith("#") ? tag : `#${tag}`).join(" ")}
                </p>
                <button className="btn btn-primary" type="button" onClick={() => postDraft(ad)} disabled={pending || ad.status === "published"}>
                  {ad.status === "published" ? "Published" : pending ? "Posting..." : "Post now"}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </>
  );
}

import type { Metadata } from "next";
import { getAdStudioData } from "@/app/actions/admin-ai";
import { AdStudio } from "@/components/admin/ad-studio";

export const metadata: Metadata = {
  title: "Ad Studio",
};

export default async function AdStudioPage() {
  const data = await getAdStudioData();

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="eyebrow">Marketing</p>
          <h1>Ad Studio</h1>
          <p>Create platform-ready drafts for Instagram, Facebook and TikTok.</p>
        </div>
      </div>
      <AdStudio
        products={data.products}
        categories={data.categories}
        creatives={data.creatives as never}
        media={data.media}
        connections={data.connections}
      />
    </>
  );
}

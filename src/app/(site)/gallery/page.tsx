import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSiteStore } from "@/lib/site";
import { Sparkles, Flourish } from "@/components/site/sparkles";
import { PageHero } from "@/components/site/blocks";
import { ZoomableImage } from "@/components/site/interactive";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Gallery", description: "Fashion shows, events, makeovers and looks styled by Classic Consigns by KYS." };

export default async function GalleryPage() {
  const store = await getSiteStore();
  if (!store) redirect("/setup");
  const posts = await db.galleryPost.findMany({
    where: { storeId: store.id, status: "PUBLISHED" },
    orderBy: [{ eventDate: "desc" }, { createdAt: "desc" }],
    take: 120,
  });

  return (
    <>
      <section className="cc-section" style={{ paddingBottom: 48 }}>
        <Sparkles count={12} seed={7} />
        <PageHero script="Styled by Classic Consigns" title="Gallery">
          <Flourish />
          <p className="cc-lead" style={{ margin: "18px auto 0", maxWidth: 640 }}>Fashion shows, pop-ups, makeovers and the looks our clients love.</p>
        </PageHero>
      </section>
      <section className="cc-wrap" style={{ paddingBottom: 96 }}>
        {posts.length === 0 ? (
          <p className="cc-box cc-lead" style={{ margin: 0, textAlign: "center" }}>Photos and videos from our events are coming soon.</p>
        ) : (
          <div className="cc-boxes" style={{ gap: 28, alignItems: "start" }}>
            {posts.map((g) => (
              <figure key={g.id} className="cc-box" style={{ margin: 0, padding: 0 }}>
                {/* Photos and flyers show whole, at their own shape; videos keep a 4:5 frame. */}
                <div style={{ ...(g.mediaType === "VIDEO" ? { aspectRatio: "4 / 5" } : {}), background: "var(--cc-blush)", position: "relative", overflow: "hidden" }}>
                  {g.mediaType === "VIDEO" ? (
                    <video src={g.mediaUrl} controls playsInline preload="metadata" style={{ width: "100%", height: "100%", objectFit: "cover", background: "#000" }} aria-label={g.title} />
                  ) : (
                    <ZoomableImage src={g.mediaUrl} alt={g.title} whole />
                  )}
                </div>
                <figcaption style={{ padding: "18px 20px 22px" }}>
                  <p className="cc-h3" style={{ fontSize: 22, margin: 0 }}>{g.title}</p>
                  {g.description && <p style={{ margin: "8px 0 0", fontSize: 15, lineHeight: 1.6, color: "var(--cc-body)", whiteSpace: "pre-line" }}>{g.description}</p>}
                  {g.eventDate && (
                    <p className="cc-muted" style={{ margin: "10px 0 0", fontSize: 13, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                      {g.eventDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}
                    </p>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

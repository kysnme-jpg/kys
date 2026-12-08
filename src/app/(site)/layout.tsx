import type { Metadata } from "next";
import localFont from "next/font/local";
import "./site.css";
import { getSiteContent, getSiteStore } from "@/lib/site";
import { getBaseUrl } from "@/lib/base-url";
import { SiteFooter, SiteHeader, Ticker } from "@/components/site/chrome";
import { SignupPopup } from "@/components/site/interactive";
import { VisitTracker } from "@/components/site/visit-tracker";

// Website fonts, bundled (SIL Open Font License) so builds never download them.
const cormorant = localFont({
  variable: "--font-cormorant",
  src: [
    { path: "../fonts/cormorant-garamond-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../fonts/cormorant-garamond-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../fonts/cormorant-garamond-latin-500-italic.woff2", weight: "500", style: "italic" },
  ],
  display: "swap",
});
const jost = localFont({
  variable: "--font-jost",
  src: [
    { path: "../fonts/jost-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/jost-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../fonts/jost-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
});
const pinyon = localFont({
  variable: "--font-pinyon",
  src: [{ path: "../fonts/pinyon-script-latin-400-normal.woff2", weight: "400", style: "normal" }],
  display: "swap",
});

const DESCRIPTION =
  "Quality, gently used and sometimes brand-new fashion for women and men — designer names at prices you can smile about. 7214 Harford Road, Baltimore.";

export async function generateMetadata(): Promise<Metadata> {
  const store = await getSiteStore();
  const content = store ? await getSiteContent(store.id) : null;
  const image = content?.heroPhotos[0] || "/kys-tag-logo.png";
  return {
    metadataBase: new URL(getBaseUrl()),
    title: { default: "Classic Consigns by KYS — Consignment boutique in Baltimore", template: "%s · Classic Consigns by KYS" },
    description: DESCRIPTION,
    // Link previews on Facebook, Instagram, texts… (pages can override).
    openGraph: { type: "website", siteName: "Classic Consigns by KYS", locale: "en_US", description: DESCRIPTION, images: [image] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const store = await getSiteStore();
  const content = store ? await getSiteContent(store.id) : null;

  return (
    <div className={`cc-site ${cormorant.variable} ${jost.variable} ${pinyon.variable}`}>
      <a href="#main" className="cc-sr">Skip to content</a>
      <VisitTracker />
      {content && <Ticker messages={content.ticker} />}
      <SiteHeader phone={store?.phone} />
      <main id="main">{children}</main>
      {store && content && <SiteFooter store={store} content={content} />}
      {content?.popup.enabled && <SignupPopup headline={content.popup.headline} offer={content.popup.offer} photo={content.popup.photo} />}
    </div>
  );
}

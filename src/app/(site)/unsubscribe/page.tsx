import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { checkUnsubscribeToken } from "@/lib/unsubscribe";
import { getSiteStore } from "@/lib/site";
import { Sparkles } from "@/components/site/sparkles";
import { PageHero } from "@/components/site/blocks";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Email preferences", robots: { index: false } };

// The page behind the "Unsubscribe" link in email blasts. Unsubscribing takes a
// button press (not just opening the link), so email scanners that open links
// can't unsubscribe anyone by accident.
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ s?: string; e?: string; t?: string; done?: string }> }) {
  const sp = await searchParams;
  const storeId = sp.s || "", email = (sp.e || "").trim().toLowerCase(), token = sp.t || "";
  const valid = !!storeId && !!email && checkUnsubscribeToken(storeId, email, token);
  const store = valid ? await db.store.findUnique({ where: { id: storeId }, select: { name: true, phone: true } }) : null;
  const phone = store?.phone ?? (!store ? (await getSiteStore())?.phone : null);
  const isOut = valid && store ? !!(await db.emailUnsubscribe.findUnique({ where: { storeId_email: { storeId, email } } })) : false;
  const name = store?.name || "Classic Consigns by KYS";

  const form = (action: "unsubscribe" | "resubscribe", label: string, primary: boolean) => (
    <form method="post" action={`/api/unsubscribe`} style={{ display: "inline" }}>
      <input type="hidden" name="s" value={storeId} />
      <input type="hidden" name="e" value={email} />
      <input type="hidden" name="t" value={token} />
      <input type="hidden" name="action" value={action} />
      <input type="hidden" name="from" value="page" />
      <button type="submit" className={`cc-btn ${primary ? "cc-btn-primary" : "cc-btn-outline"}`}>{label}</button>
    </form>
  );

  return (
    <section className="cc-section">
      <Sparkles count={8} seed={6} />
      <PageHero title="Email preferences">
        <div className="cc-box" style={{ marginTop: 28, textAlign: "center" }}>
          {!valid || !store ? (
            <p className="cc-lead" style={{ margin: 0 }}>This link doesn&apos;t look right — it may have been cut off. {phone ? `Call us at ${phone}` : "Contact us"} and we&apos;ll take you off the list.</p>
          ) : sp.done === "unsubscribed" || (isOut && sp.done !== "resubscribed") ? (
            <>
              <p className="cc-lead" style={{ margin: 0 }}><strong>{email}</strong> is unsubscribed. You won&apos;t get {name} news and sale emails any more.</p>
              <p style={{ margin: "10px 0 18px", fontSize: 15, color: "var(--cc-body)" }}>You&apos;ll still get receipts and replies to your own requests. Changed your mind?</p>
              {form("resubscribe", "Keep me on the list", false)}
            </>
          ) : sp.done === "resubscribed" ? (
            <p className="cc-lead" style={{ margin: 0 }}>Welcome back! <strong>{email}</strong> will keep getting {name} news, sales and event invitations.</p>
          ) : (
            <>
              <p className="cc-lead" style={{ margin: 0 }}>Unsubscribe <strong>{email}</strong> from {name} news, sales and event emails?</p>
              <p style={{ margin: "10px 0 18px", fontSize: 15, color: "var(--cc-body)" }}>You&apos;ll still get receipts and replies to your own requests.</p>
              {form("unsubscribe", "Unsubscribe", true)}
            </>
          )}
          <p style={{ margin: "22px 0 0", fontSize: 14 }}><Link href="/">Back to the website</Link></p>
        </div>
      </PageHero>
    </section>
  );
}

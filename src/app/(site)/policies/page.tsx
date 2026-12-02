import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSiteStore } from "@/lib/site";
import { Sparkles, Flourish } from "@/components/site/sparkles";
import { PageHero } from "@/components/site/blocks";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Policies", description: "Shipping, sales, layaway and privacy policies for Classic Consigns by KYS." };

export default async function PoliciesPage() {
  const store = await getSiteStore();
  if (!store) redirect("/setup");
  const contact = [store.address, store.phone, store.email].filter(Boolean).join(" · ");

  return (
    <>
      <section className="cc-section" style={{ paddingBottom: 40 }}>
        <Sparkles count={10} seed={9} />
        <PageHero title="Policies"><Flourish /></PageHero>
      </section>
      <section className="cc-narrow cc-prose" style={{ paddingBottom: 96 }}>
        <nav aria-label="On this page" className="cc-box" style={{ marginBottom: 32, fontSize: 16 }}>
          <a href="#sales">Sales &amp; returns</a> · <a href="#shipping">Shipping &amp; pickup</a> · <a href="#layaway">Layaway</a> · <a href="#payment">Payment</a> · <a href="#privacy">Privacy</a>
        </nav>

        <h2 id="sales">Sales &amp; returns</h2>
        <p>Every piece at {store.name} is one of a kind. <strong>All online sales are final</strong> — there are no refunds, returns or exchanges on online purchases. Any in-store return or exchange is at the boutique&apos;s discretion; please ask a team member.</p>
        <p>We describe condition honestly and photograph each piece closely. If you have a question about an item, <Link href="/shop">ask us from its page</Link> before you buy.</p>

        <h2 id="shipping">Shipping &amp; pickup</h2>
        <p><strong>Free shipping on orders over $100.</strong> For smaller orders, shipping is calculated at checkout. You&apos;re always welcome to pick up at the boutique at no charge.</p>

        <h2 id="layaway">Layaway</h2>
        <p>Items over $100 qualify for our <strong>45-day layaway</strong>: a small layaway fee and a deposit when you start, then payments at day 15, 30 and 45. We&apos;ll email you a copy of your agreement and a reminder before each payment.</p>

        <h2 id="payment">Payment</h2>
        <p>We accept Visa, Mastercard, American Express, Discover, PayPal, Cash App and Zelle.</p>

        <h2 id="privacy">Privacy policy</h2>
        <p>This policy explains what we collect through this website and how we use it.</p>
        <h3>What we collect</h3>
        <ul>
          <li>Your email address (and mobile number, if you opt in to texts) when you join our list.</li>
          <li>Your name and contact details, and the details of your request, when you book an appointment or ask us to hold an item.</li>
          <li>Purchase details when you buy from us.</li>
        </ul>
        <h3>How we use it</h3>
        <ul>
          <li>To reply to you, confirm appointments and holds, and complete your purchases.</li>
          <li>To send the news, sales and event updates you signed up for. Every email has an unsubscribe link; reply STOP to any text to stop texts.</li>
        </ul>
        <p>We never sell your information. We share it only with the services that help us run the boutique — for example our email and text-message providers and our card processor — and only so they can do that work for us.</p>
        <h3>Your choices</h3>
        <p>You can ask us to update or delete your information at any time by contacting us.</p>

        <h2>Contact</h2>
        <p>{store.name}{contact ? ` · ${contact}` : ""}</p>
      </section>
    </>
  );
}

// The services offered on the website (Services page, home page, booking form).

export type SiteService = { slug: string; name: string; blurb: string; cta: string; bookable: boolean };

export const SITE_SERVICES: SiteService[] = [
  { slug: "styling", name: "Personal shopping & styling", blurb: "One-on-one styling for work, a special event or a wardrobe refresh — we pull pieces in your size and style before you arrive.", cta: "Book a session", bookable: true },
  { slug: "wardrobe", name: "Wardrobe for photo shoots & fashion shows", blurb: "Clothes and shoes available to pull for photo shoots, runway shows and productions.", cta: "Inquire", bookable: true },
  { slug: "consign", name: "Consign with us", blurb: "Turn your closet into cash. Book a Saturday drop-off, see what we accept and download our agreement.", cta: "Start consigning", bookable: false },
  { slug: "sip-and-shop", name: "Private Sip & Shop party", blurb: "An after-hours shopping party for you and your friends — with special incentives for the host.", cta: "Plan a party", bookable: true },
  { slug: "rental", name: "Rent a Classic Consigns ensemble", blurb: "Borrow a complete look for an event, a shoot or a special night out, then bring it back.", cta: "Rent a look", bookable: true },
  { slug: "layaway", name: "45-day layaway", blurb: "Love it but not ready to pay all at once? Hold items over $100 with a deposit and pay over 45 days.", cta: "Ask about layaway", bookable: true },
  { slug: "vending", name: "Vending opportunities", blurb: "Showcase your business at our pop-ups and events. Tell us what you'd like to vend.", cta: "Apply to vend", bookable: true },
  { slug: "partner", name: "Sponsorships & partnerships", blurb: "Sponsor an event, a fashion show or a community makeover — or partner with the boutique on marketing.", cta: "Partner with us", bookable: true },
];

export const BOOKABLE_SERVICES = SITE_SERVICES.filter((s) => s.bookable);

export function serviceHref(s: SiteService): string {
  return s.slug === "consign" ? "/consign" : `/services?service=${s.slug}#book`;
}

/** Appointment times offered in the booking form (store hours: Wed–Sat 11–7, Sun 12–5). */
export const BOOKING_TIMES = ["11:00 am", "12:00 pm", "1:00 pm", "2:00 pm", "3:00 pm", "4:00 pm", "5:00 pm", "6:00 pm"];

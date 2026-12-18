// Is an email address usable? Catches the mistakes that come in from imports and
// the kiosk (spaces, two addresses in one box, missing ".com") and suggests a fix
// for common typos ("gmial.com" → "gmail.com"). The email service rejects a whole
// group of emails if one address in it is malformed, so blasts skip these.

export type EmailCheck = { ok: true; email: string } | { ok: false; email: string; reason: string; suggestion?: string };

// Shape the email service accepts: one address, no spaces, a dot in the domain.
const SHAPE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

const DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com", "gmal.com": "gmail.com", "gmil.com": "gmail.com",
  "gmail.co": "gmail.com", "gmail.cm": "gmail.com", "gmail.con": "gmail.com", "gmail.om": "gmail.com", "gmaill.com": "gmail.com",
  "gnail.com": "gmail.com", "gmail.comm": "gmail.com", "g.mail.com": "gmail.com", "gmali.com": "gmail.com", "gmail.cim": "gmail.com",
  "yaho.com": "yahoo.com", "yahooo.com": "yahoo.com", "yahoo.co": "yahoo.com", "yahoo.con": "yahoo.com", "yhoo.com": "yahoo.com", "yaoo.com": "yahoo.com", "yahoo.cm": "yahoo.com",
  "hotmial.com": "hotmail.com", "hotmai.com": "hotmail.com", "hotmail.co": "hotmail.com", "hotmail.con": "hotmail.com", "hotmil.com": "hotmail.com", "hotamil.com": "hotmail.com",
  "outlok.com": "outlook.com", "outloo.com": "outlook.com", "outlook.co": "outlook.com", "outlook.con": "outlook.com",
  "icloud.co": "icloud.com", "icloud.con": "icloud.com", "iclod.com": "icloud.com", "icoud.com": "icloud.com",
  "aol.co": "aol.com", "aol.con": "aol.com", "comcast.ner": "comcast.net", "comcast.com": "comcast.net", "verizon.ner": "verizon.net", "msn.co": "msn.com",
};

/** Check one address. Trims it; flags bad shapes and common domain typos. */
export function checkEmail(raw: string | null | undefined): EmailCheck {
  const email = (raw || "").trim();
  if (!email) return { ok: false, email, reason: "No email address" };
  if (/[,;\s]/.test(email) && email.split(/[,;\s]+/).filter((p) => p.includes("@")).length > 1) {
    const first = email.split(/[,;\s]+/).find((p) => p.includes("@")) || "";
    return { ok: false, email, reason: "More than one address in the box", suggestion: checkEmail(first).ok ? first : undefined };
  }
  if (/\s/.test(email)) {
    const squeezed = email.replace(/\s+/g, "");
    return { ok: false, email, reason: "Has a space in it", suggestion: SHAPE.test(squeezed) ? fixDomain(squeezed) : undefined };
  }
  if ((email.match(/@/g) || []).length !== 1) return { ok: false, email, reason: (email.includes("@") ? "Has more than one @" : "Missing the @") };
  if (/\.\./.test(email) || email.startsWith(".") || email.split("@")[0].endsWith(".")) return { ok: false, email, reason: "Has dots in the wrong place" };
  const domain = email.split("@")[1].toLowerCase();
  if (!domain.includes(".")) {
    const guess = ["gmail", "yahoo", "hotmail", "outlook", "icloud", "aol", "comcast", "verizon", "msn"].includes(domain) ? `${email}.com` : undefined;
    return { ok: false, email, reason: "Missing the ending (like .com)", suggestion: guess };
  }
  if (!SHAPE.test(email)) return { ok: false, email, reason: "Has characters an email can't have" };
  if (DOMAIN_TYPOS[domain]) return { ok: false, email, reason: `Looks like a typo in “${domain}”`, suggestion: fixDomain(email) };
  if (/\.(con|cmo|ocm|vom|xom|comm|cpm)$/.test(domain)) return { ok: false, email, reason: "The ending looks mistyped", suggestion: email.replace(/\.(con|cmo|ocm|vom|xom|comm|cpm)$/i, ".com") };
  return { ok: true, email };
}

function fixDomain(email: string): string {
  const [local, domain] = email.split("@");
  return `${local}@${DOMAIN_TYPOS[domain.toLowerCase()] ?? domain.toLowerCase()}`;
}

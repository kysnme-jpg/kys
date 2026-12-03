// Suggest which website section (category) an item belongs in — e.g.
// "Men's Suits", "Women's Fine Jewelry" — from its title, brand, size and
// description. A quick keyword guess; the AI suggestion (/api/site/categorize)
// is preferred when available, and staff always confirm.

import { WEBSITE_DEPARTMENTS } from "@/lib/site-content";

export type SortableItem = { title: string; brand?: string | null; size?: string | null; description?: string | null };

/** Every website category slug, e.g. "women-dresses", "men-suits". */
export const WEBSITE_CATEGORY_SLUGS: string[] = WEBSITE_DEPARTMENTS.flatMap((d) => d.children.map(([, slug]) => slug));

// Brands that only (or almost only) make menswear.
const MENS_BRANDS = [
  "jos a bank", "jos. a. bank", "joseph a bank", "joseph a banks", "joseph abboud", "pal zileri", "brooks brothers",
  "canali", "ermenegildo zegna", "zegna", "hickey freeman", "hart schaffner", "johnston & murphy", "allen edmonds",
  "florsheim", "stacy adams", "bostonian", "nautica men", "haggar", "dockers men", "van heusen", "stafford",
  "peter millar", "vineyard vines men", "untuckit", "bonobos", "suitsupply", "indochino", "men's wearhouse", "mens wearhouse",
];

const has = (text: string, re: RegExp) => re.test(text);

/** A keyword-based guess, or null when nothing recognizable is in the text. */
export function guessWebsiteCategory(item: SortableItem): string | null {
  const text = ` ${[item.title, item.brand, item.description].filter(Boolean).join(" ")} `.toLowerCase();
  const size = (item.size || "").trim().toLowerCase();

  const menWords = has(text, /\b(men'?s|mens|menswear|gentleman'?s?|tuxedo|necktie|neck tie|bow tie|cufflinks?|sport coat|sportcoat|dress shirt|oxford shirt)\b/);
  const womenWords = has(text, /\b(women'?s|womens|ladies|lady'?s|dress|gown|skirt|blouse|heels?|pumps?|handbag|purse|clutch|camisole|cami|maternity|bra)\b/);
  // Men's suit/jacket sizes like 42R, 40L, 44 Long; neck/sleeve shirt sizes like 16 34/35.
  const menSize = /^(3[4-9]|4[0-9]|5[0-6])\s?(r|l|s|xl|reg|regular|long|short)$/.test(size) || /^1[4-9](\.5)?\s*[x/ -]?\s*3[2-7]/.test(size);
  const menBrand = MENS_BRANDS.some((b) => text.includes(` ${b}`) || text.includes(`${b} `));
  const men = (menWords || menSize || menBrand) && !womenWords;
  const dept = men ? "men" : "women";

  // Jewelry
  if (has(text, /\b(necklace|bracelet|bangle|earrings?|ring|brooch|pendant|anklet|cuff links?|choker|jewelry|jewellery)\b/)) {
    if (men) return "men-shoes-accessories";
    return has(text, /\b(14k|18k|10k|karat|gold|sterling|925|silver|diamond|pearls?|platinum|gemstone|sapphire|emerald|ruby)\b/) ? "women-fine-jewelry" : "women-accessories";
  }
  // Shoes
  if (has(text, /\b(shoes?|boots?|booties?|heels?|pumps?|sandals?|loafers?|sneakers?|flats|mules?|oxfords|wedges?|slingbacks?|stilettos?)\b/)) {
    return men ? "men-shoes-accessories" : "women-shoes-boots";
  }
  // Bags & other accessories
  if (has(text, /\b(bag|handbag|purse|clutch|tote|crossbody|satchel|wallet|belt|scarf|scarves|hat|gloves|sunglasses|tie|wristlet|backpack)\b/)) {
    return men ? "men-shoes-accessories" : "women-accessories";
  }
  // Clothing
  if (has(text, /\b(suit|tuxedo|blazer|sport coat|sportcoat|suit jacket)\b/)) return `${dept}-suits`;
  if (has(text, /\b(gown|evening|cocktail|sequin(ed)?|formal)\b/) && !men) return "women-evening-wear";
  if (has(text, /\b(dress|shift|sheath|maxi|midi)\b/) && !men) return "women-dresses";
  if (has(text, /\b(coat|jacket|parka|trench|peacoat|pea coat|puffer|anorak|vest|cape|poncho)\b/)) return `${dept}-coats-jackets`;
  if (has(text, /\b(sweaters?|cardigan|pullover|turtleneck|knit|crewneck)\b/)) return `${dept}-sweaters`;
  if (has(text, /\b(skirt)\b/) && !men) return "women-skirts";
  if (has(text, /\b(pants|trousers|slacks|jeans|chinos|khakis|leggings|culottes|shorts|joggers)\b/)) return `${dept}-pants`;
  if (has(text, /\b(shirt|blouse|top|tee|t-shirt|tank|camisole|cami|polo|tunic|bodysuit|henley)\b/)) return men ? "men-shirts" : "women-tops";
  return null;
}

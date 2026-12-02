import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { savings, type ShopCard } from "@/lib/site-shop";
import { LOGO } from "@/components/site/logo";

export function ProductCard({ item, badge }: { item: ShopCard; badge?: string }) {
  const off = savings(item.price, item.retailPrice);
  return (
    <article className="cc-card">
      <Link href={`/item/${item.id}`} aria-label={`${item.brand ? item.brand + " — " : ""}${item.title}`}>
        <div className="cc-card-photo">
          {item.photo ? <img src={item.photo} alt="" loading="lazy" /> : <div className="cc-ph"><img src={LOGO} alt="" /></div>}
          {(off || badge) && <span className="cc-badge">{off ? `${off}% off retail` : badge}</span>}
        </div>
      </Link>
      <div>
        {item.brand && <p className="cc-brand">{item.brand}</p>}
        <p className="cc-card-title"><Link href={`/item/${item.id}`}>{item.title}</Link></p>
        {item.size && <p style={{ margin: "4px 0 0", fontSize: 14 }} className="cc-muted">Size {item.size}</p>}
        <p className="cc-prices">
          {off && item.retailPrice ? <span className="cc-was"><span className="cc-sr">Retail price </span>{formatCurrency(item.retailPrice)}</span> : null}
          <span className="cc-now"><span className="cc-sr">Our price </span>{formatCurrency(item.price)}</span>
        </p>
      </div>
    </article>
  );
}

export function PhotoOrPlaceholder({ src, alt = "", dark = false }: { src?: string; alt?: string; dark?: boolean }) {
  return src ? <img src={src} alt={alt} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <div className={`cc-ph${dark ? " cc-ph-dark" : ""}`}><img src={LOGO} alt="" /></div>;
}

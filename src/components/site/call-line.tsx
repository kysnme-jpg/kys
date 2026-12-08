/** "Prefer to talk? Call 443-841-9730" — a tap-to-call line (nothing when no number is set). */
export function CallLine({ phone, lead = "Prefer to talk? Call us at", style }: { phone: string | null | undefined; lead?: string; style?: React.CSSProperties }) {
  if (!phone) return null;
  const tel = phone.replace(/[^\d+]/g, "");
  return (
    <p className="cc-call-line" style={style}>
      {lead} <a href={`tel:${tel}`}>{phone}</a>
    </p>
  );
}

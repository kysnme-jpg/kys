"use client";

import { printHtml } from "@/lib/print-frame";
import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TagEditor } from "@/components/tags/tag-editor";
import { Modal } from "@/components/ui/modal";
import { PrintKysTagButton, printKysTags } from "@/components/inventory/label-print";
import { formatCurrency, formatDate, calcConsignorCredit } from "@/lib/utils";
import { canonicalSize, compareSizes } from "@/lib/sizes";
import { PayoutEstimate } from "@/components/consignors/payout-estimate";
import Link from "next/link";
import {
  ArrowLeft, DollarSign, Package, Receipt, User, Phone, Mail, Plus, Pencil,
  TrendingUp, CheckCircle, Clock, Banknote, Printer, FileText, Camera, Send, KeyRound, Eye,
  Search, Trash2,
} from "lucide-react";

interface ConsignorDetail {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  address?: string;
  splitPercent: number;
  balance: number;
  notes?: string;
  portalEnabled?: boolean;
  portalLoginSet?: boolean;
  createdAt: string;
  items: any[];
  ledgerEntries: any[];
  payouts: any[];
  emailLogs?: { id: string; to: string; type: string; subject?: string; status: string; createdAt: string }[];
}

const itemStatusColors: Record<string, "success" | "default" | "warning" | "danger"> = {
  ACTIVE: "success",
  SOLD: "default",
  RETURNED: "warning",
  EXPIRED: "danger",
};

const ledgerColors: Record<string, string> = {
  SALE_CREDIT: "text-green-600",
  PAYOUT_DEBIT: "text-red-600",
  FEE_DEBIT: "text-orange-600",
  ADJUSTMENT: "text-blue-600",
};

type ItemSort = "newest" | "oldest" | "price-desc" | "price-asc" | "title" | "brand" | "size";
const ITEM_SORTS: [ItemSort, string][] = [
  ["newest", "Newest first"], ["oldest", "Oldest first"], ["price-desc", "Price: high to low"], ["price-asc", "Price: low to high"],
  ["title", "Name A–Z"], ["brand", "Brand A–Z"], ["size", "Size"],
];
const ITEM_SHOWS: [string, string][] = [["all", "All items"], ["ACTIVE", "Active"], ["SOLD", "Sold"], ["RETURNED", "Returned"], ["DONATED", "Donated"], ["EXPIRED", "Expired"]];

/** Search, status filter and sort for a consignor's items. */
type ListItem = {
  title: string; brand?: string | null; sku: string; barcode?: string | null; size?: string | null;
  description?: string | null; color?: string | null; status: string; price: number; createdAt: string;
};
function filterItems<T extends ListItem>(items: T[], q: string, show: string, sort: ItemSort): T[] {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = items.filter((i) => {
    if (show !== "all" && i.status !== show) return false;
    if (!words.length) return true;
    const hay = [i.title, i.brand, i.sku, i.barcode, i.size, i.description, i.color].filter(Boolean).join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  const by: Record<ItemSort, (a: T, b: T) => number> = {
    newest: (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
    oldest: (a, b) => +new Date(a.createdAt) - +new Date(b.createdAt),
    "price-desc": (a, b) => b.price - a.price,
    "price-asc": (a, b) => a.price - b.price,
    title: (a, b) => String(a.title).localeCompare(String(b.title)),
    brand: (a, b) => String(a.brand || "~").localeCompare(String(b.brand || "~")) || String(a.title).localeCompare(String(b.title)),
    size: (a, b) => compareSizes(canonicalSize(String(a.size || "~")), canonicalSize(String(b.size || "~"))) || String(a.title).localeCompare(String(b.title)),
  };
  return [...list].sort(by[sort]);
}

export default function ConsignorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [consignor, setConsignor] = useState<ConsignorDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"items" | "payout" | "ledger" | "payouts" | "messages">("items");
  const [messages, setMessages] = useState<any[]>([]);
  const [msgDraft, setMsgDraft] = useState("");
  const [msgSending, setMsgSending] = useState(false);

  // Payout form state
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutMethod, setPayoutMethod] = useState<"CHECK" | "CASH" | "ACH" | "ZELLE" | "CASHAPP">("CHECK");
  const [destination, setDestination] = useState("");
  const [editItem, setEditItem] = useState<any>(null);
  const [editItemSaving, setEditItemSaving] = useState(false);
  const [editPayout, setEditPayout] = useState<any>(null);
  const [editPayoutSaving, setEditPayoutSaving] = useState(false);
  const [checkNumber, setCheckNumber] = useState("");
  const [payoutNote, setPayoutNote] = useState("");
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutError, setPayoutError] = useState("");
  const [notesDraft, setNotesDraft] = useState("");
  const [notesSaving, setNotesSaving] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const [tagBlankPrice, setTagBlankPrice] = useState(false);
  // Items ticked for tag printing (Items tab).
  const [tagSel, setTagSel] = useState<Set<string>>(new Set());
  // Items tab: search, show (status) and sort. The sort is remembered on this computer.
  const [itemQ, setItemQ] = useState("");
  const [itemShow, setItemShow] = useState("all");
  const [itemSort, setItemSort] = useState<ItemSort>(() => {
    try { const v = localStorage.getItem("cc.consignorItemSort"); return (ITEM_SORTS.some(([k]) => k === v) ? v : "newest") as ItemSort; } catch { return "newest"; }
  });
  const changeSort = (v: ItemSort) => { setItemSort(v); try { localStorage.setItem("cc.consignorItemSort", v); } catch {} };
  const toggleTagSel = (itemId: string) => setTagSel((prev) => { const n = new Set(prev); if (n.has(itemId)) n.delete(itemId); else n.add(itemId); return n; });

  const load = () => {
    setLoading(true);
    fetch(`/api/consignors/${id}`)
      .then((r) => r.json())
      .then((d) => { setConsignor(d); setLoading(false); });
  };

  useEffect(load, [id]);

  const loadMessages = () => {
    fetch(`/api/consignors/${id}/messages`).then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) setMessages(d.messages || []); });
  };
  useEffect(loadMessages, [id]);

  const sendMessage = async () => {
    const text = msgDraft.trim();
    if (!text || msgSending) return;
    setMsgSending(true);
    const res = await fetch(`/api/consignors/${id}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: text }) });
    if (res.ok) { const d = await res.json(); setMessages((m) => [...m, d.message]); setMsgDraft(""); }
    setMsgSending(false);
  };

  // Keep the notes editor in sync with the loaded consignor.
  useEffect(() => { setNotesDraft(consignor?.notes || ""); }, [consignor?.id]);

  const saveNotes = async () => {
    setNotesSaving(true);
    const res = await fetch(`/api/consignors/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes: notesDraft }),
    });
    setNotesSaving(false);
    if (!res.ok) { const d = await res.json().catch(() => ({})); alert(d.error || "Couldn't save notes"); return; }
    setNotesSaved(true);
    setTimeout(() => setNotesSaved(false), 2000);
    load();
  };

  // Prefill the destination from the consignor's saved details when the method changes.
  useEffect(() => {
    const c: any = consignor;
    if (!c) return;
    if (payoutMethod === "ZELLE") setDestination(c.zelleHandle || "");
    else if (payoutMethod === "CASHAPP") setDestination(c.cashAppHandle || "");
    else if (payoutMethod === "CHECK") setDestination(c.address || "");
    else setDestination("");
  }, [payoutMethod, consignor]);

  const handlePayout = async () => {
    const amount = parseFloat(payoutAmount);
    if (!amount || amount <= 0) { setPayoutError("Enter a valid amount"); return; }
    if (!consignor || amount > consignor.balance) { setPayoutError("Amount exceeds available balance"); return; }

    setPayoutLoading(true);
    setPayoutError("");

    const res = await fetch("/api/payouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        consignorId: id,
        amount,
        method: payoutMethod,
        checkNumber: checkNumber || undefined,
        destination: destination.trim() || undefined,
        note: payoutNote || undefined,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setPayoutError(data.error || "Payout failed");
      setPayoutLoading(false);
      return;
    }

    setPayoutOpen(false);
    setPayoutAmount("");
    setCheckNumber("");
    setPayoutNote("");
    setPayoutLoading(false);
    load(); // Refresh
  };

  const saveItem = async () => {
    if (!editItem) return;
    setEditItemSaving(true);
    const res = await fetch(`/api/items/${editItem.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editItem.title, brand: editItem.brand, size: editItem.size, price: parseFloat(editItem.price) || 0, costPrice: editItem.costPrice === "" ? null : editItem.costPrice, status: editItem.status, location: editItem.location, description: editItem.description ?? "" }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      alert(d.error || "Couldn't save item");
      setEditItemSaving(false);
      return;
    }
    setEditItemSaving(false); setEditItem(null); load();
  };

  const savePayout = async () => {
    if (!editPayout) return;
    setEditPayoutSaving(true);
    const res = await fetch(`/api/payouts/${editPayout.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: parseFloat(editPayout.amount) || 0, method: editPayout.method, checkNumber: editPayout.checkNumber, destination: editPayout.destination, status: editPayout.status, note: editPayout.note }),
    });
    const d = await res.json();
    setEditPayoutSaving(false);
    if (!res.ok) { alert(d.error || "Couldn't save payout"); return; }
    setEditPayout(null); load();
  };

  if (loading || !consignor) {
    return <div className="p-6 text-gray-500">Loading...</div>;
  }

  const activeItems = consignor.items.filter((i) => i.status === "ACTIVE");
  const soldItems = consignor.items.filter((i) => i.status === "SOLD");
  const totalEarned = consignor.ledgerEntries
    .filter((e) => e.type === "SALE_CREDIT")
    .reduce((s: number, e: any) => s + e.amount, 0);

  const emailInventory = async () => {
    if (!consignor) return;
    const to = prompt(
      "Send the inventory summary & portal welcome to which email?\n\nTip: enter YOUR OWN email to test it first — a test send makes no changes to the consignor's portal access.",
      consignor.email || ""
    );
    if (to === null) return;
    if (!to.trim()) { alert("Please enter an email address."); return; }
    const res = await fetch(`/api/consignors/${id}/send-inventory`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: to.trim() }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { alert(d.error || "Couldn't send the email."); return; }
    if (d.test) {
      alert(`✅ TEST email sent to ${d.to} (${d.itemCount} item${d.itemCount === 1 ? "" : "s"}).\n\nNo changes were made to the consignor's portal. When you're happy with it, send it to the consignor's own email to go live.`);
    } else {
      alert(`✅ Inventory email sent to ${d.to} (${d.itemCount} item${d.itemCount === 1 ? "" : "s"}).\n\nTheir consignor portal is now enabled, and login details were included in the email.`);
    }
  };

  const resendPortalAccess = async () => {
    if (!consignor) return;
    if (!confirm(`Resend portal access to ${consignor.firstName}?\n\nThis sets a NEW temporary password (their old one stops working)${consignor.email ? ` and emails it to ${consignor.email}` : ""}. They'll be asked to choose their own password the next time they sign in.`)) return;
    const res = await fetch(`/api/consignors/${id}/portal-access`, { method: "POST" });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { alert(d.error || "Couldn't reset portal access."); return; }
    load();
    if (d.emailed) {
      alert(`✅ Portal access resent to ${d.to}.\n\nThey'll choose their own password the first time they sign in.`);
    } else {
      alert(`✅ New temporary password set${d.to ? " — but the email didn't send" : " (no email on file)"}.\n\nShare these with ${consignor.firstName}:\n\nLogin email: ${d.to || consignor.email || "(add an email to their profile)"}\nTemporary password: ${d.tempPassword}\n\nThey'll be asked to choose their own password on first login.`);
    }
  };

  const previewPortal = async () => {
    const res = await fetch(`/api/consignors/${id}/portal-preview`, { method: "POST" });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { alert(d.error || "Couldn't open the portal preview."); return; }
    // Open the portal in a new tab, signed in as this consignor (read-only).
    window.open(`/portal?preview=${encodeURIComponent(d.token)}`, "_blank");
  };

  const printReport = () => {
    if (!consignor) return;
    const money = (n: number) => formatCurrency(n);
    const esc = (s: any) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c] as string));
    const itemsRows = consignor.items.map((i: any) => `
      <tr>
        <td>${esc(i.title)}</td>
        <td class="mono">${esc(i.sku)}</td>
        <td>${esc(i.brand || "")}</td>
        <td>${esc(i.size || "")}</td>
        <td class="r">${money(i.price)}</td>
        <td>${esc(i.status)}</td>
      </tr>`).join("");
    const payoutRows = (consignor.payouts || []).map((p: any) => `
      <tr>
        <td>${formatDate(p.createdAt)}</td>
        <td class="r">${money(p.amount)}</td>
        <td>${esc(p.method)}${p.checkNumber ? ` #${esc(p.checkNumber)}` : ""}</td>
        <td>${esc(p.status)}</td>
      </tr>`).join("") || `<tr><td colspan="4" class="muted">No payouts yet</td></tr>`;
    printHtml(`
      <!DOCTYPE html><html><head><title>${esc(consignor.firstName)} ${esc(consignor.lastName)} — Consignor Report</title><style>
        * { box-sizing: border-box; }
        body { font-family: Georgia, 'Times New Roman', serif; color: #1a1a1a; padding: 32px; max-width: 760px; margin: 0 auto; }
        h1 { font-size: 24px; margin: 0; }
        .sub { color: #666; font-size: 13px; margin-top: 4px; }
        .kpis { display: flex; gap: 12px; margin: 20px 0; }
        .kpi { flex: 1; border: 1px solid #ddd; border-radius: 8px; padding: 10px 12px; }
        .kpi .l { font-size: 10px; text-transform: uppercase; color: #888; letter-spacing: .5px; }
        .kpi .v { font-size: 18px; font-weight: bold; margin-top: 2px; }
        h2 { font-size: 15px; margin: 24px 0 8px; border-bottom: 2px solid #b4532a; padding-bottom: 4px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; font-family: Arial, sans-serif; }
        th { text-align: left; background: #f5f5f5; padding: 6px 8px; font-size: 10px; text-transform: uppercase; color: #666; }
        td { padding: 6px 8px; border-bottom: 1px solid #eee; }
        td.r, th.r { text-align: right; }
        .mono { font-family: monospace; font-size: 10px; color: #777; }
        .muted { color: #999; text-align: center; }
        .foot { margin-top: 28px; font-size: 11px; color: #999; }
        @media print { body { padding: 0; } }
      </style></head><body>
        <h1>${esc(consignor.firstName)} ${esc(consignor.lastName)}</h1>
        <div class="sub">
          ${esc(consignor.email || "")}${consignor.email && consignor.phone ? " · " : ""}${esc(consignor.phone || "")}<br/>
          ${consignor.splitPercent}% split · Member since ${formatDate(consignor.createdAt)}
        </div>
        <div class="kpis">
          <div class="kpi"><div class="l">Balance Owed</div><div class="v">${money(consignor.balance)}</div></div>
          <div class="kpi"><div class="l">Total Earned</div><div class="v">${money(totalEarned)}</div></div>
          <div class="kpi"><div class="l">Active Items</div><div class="v">${activeItems.length}</div></div>
          <div class="kpi"><div class="l">Items Sold</div><div class="v">${soldItems.length}</div></div>
        </div>
        <h2>Items (${consignor.items.length})</h2>
        <table><thead><tr><th>Item</th><th>SKU</th><th>Brand</th><th>Size</th><th class="r">Price</th><th>Status</th></tr></thead>
        <tbody>${itemsRows || `<tr><td colspan="6" class="muted">No items</td></tr>`}</tbody></table>
        <h2>Payout History</h2>
        <table><thead><tr><th>Date</th><th class="r">Amount</th><th>Method</th><th>Status</th></tr></thead>
        <tbody>${payoutRows}</tbody></table>
        <div class="foot">Classic Consigns by KYS · Report generated ${new Date().toLocaleString()}</div>
      </body></html>`);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Link href="/consignors">
            <Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button>
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-gray-900">
                {consignor.firstName} {consignor.lastName}
              </h1>
              {consignor.portalEnabled && consignor.portalLoginSet ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded-full"><CheckCircle className="h-3 w-3" /> Portal active</span>
              ) : consignor.portalEnabled ? (
                <span title="Use Email inventory or Resend portal access to send their login" className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full"><Clock className="h-3 w-3" /> Portal on — login not sent yet</span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full"><Clock className="h-3 w-3" /> Portal off</span>
              )}
            </div>
            <p className="text-sm text-gray-500">Member since {formatDate(consignor.createdAt)} · {consignor.splitPercent}% split</p>
            <div className="mt-2"><TagEditor consignorId={consignor.id} /></div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-sm text-gray-600 cursor-pointer select-none" title="Leave the price blank on tags so you can write it in by hand">
            <input type="checkbox" checked={tagBlankPrice} onChange={(e) => setTagBlankPrice(e.target.checked)} className="h-4 w-4 rounded border-gray-300" />
            Blank price
          </label>
          <Button
            variant="outline"
            onClick={() => {
              const tagItems = consignor.items
                .filter((i: any) => i.status === "ACTIVE")
                .map((i: any) => ({ title: i.title, sku: i.sku, barcode: i.barcode, price: i.price, size: i.size || undefined, brand: i.brand || undefined, condition: i.condition || undefined, consignor: `${consignor.firstName} ${consignor.lastName}` }));
              if (!tagItems.length) { alert("No active items to print tags for."); return; }
              printKysTags(tagItems, { blankPrice: tagBlankPrice });
            }}
            className="gap-2"
          >
            <Printer className="h-4 w-4" />
            Print all tags
          </Button>
          <Button variant="outline" onClick={emailInventory} className="gap-2">
            <Mail className="h-4 w-4" />
            Email inventory
          </Button>
          <Button variant="outline" onClick={previewPortal} className="gap-2">
            <Eye className="h-4 w-4" />
            Preview portal
          </Button>
          <Button variant="outline" onClick={resendPortalAccess} className="gap-2">
            <KeyRound className="h-4 w-4" />
            Resend portal access
          </Button>
          <Button variant="outline" onClick={printReport} className="gap-2">
            <FileText className="h-4 w-4" />
            Download report
          </Button>
          <Button
            onClick={() => { setPayoutAmount(String(consignor.balance.toFixed(2))); setPayoutOpen(true); }}
            disabled={consignor.balance <= 0}
            className="gap-2"
          >
            <DollarSign className="h-4 w-4" />
            Issue Payout
          </Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Balance Owed", value: formatCurrency(consignor.balance), icon: DollarSign, color: consignor.balance > 0 ? "text-green-600" : "text-gray-400", bg: "bg-green-50" },
          { label: "Total Earned", value: formatCurrency(totalEarned), icon: TrendingUp, color: "text-indigo-600", bg: "bg-indigo-50" },
          { label: "Active Items", value: activeItems.length, icon: Package, color: "text-blue-600", bg: "bg-blue-50" },
          { label: "Items Sold", value: soldItems.length, icon: CheckCircle, color: "text-purple-600", bg: "bg-purple-50" },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <Card key={label}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
                  <p className={`text-2xl font-bold mt-0.5 ${color}`}>{value}</p>
                </div>
                <div className={`h-10 w-10 rounded-lg ${bg} flex items-center justify-center`}>
                  <Icon className={`h-5 w-5 ${color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Contact info */}
      <Card>
        <CardContent className="p-5">
          <div className="flex flex-wrap gap-6">
            {consignor.email && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Mail className="h-4 w-4 text-gray-400" />
                <a href={`mailto:${consignor.email}`} className="hover:text-indigo-600">{consignor.email}</a>
              </div>
            )}
            {consignor.phone && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Phone className="h-4 w-4 text-gray-400" />
                <a href={`tel:${consignor.phone}`} className="hover:text-indigo-600">{consignor.phone}</a>
              </div>
            )}
            {consignor.address && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <User className="h-4 w-4 text-gray-400" />
                {consignor.address}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Notes */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Notes</CardTitle>
        </CardHeader>
        <CardContent className="p-5 pt-0 space-y-3">
          <textarea
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            placeholder="Write anything you want to remember about this consignor — preferences, reminders, special arrangements…"
            rows={4}
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-y"
          />
          <div className="flex items-center gap-3">
            <Button
              onClick={saveNotes}
              disabled={notesSaving || notesDraft === (consignor.notes || "")}
              size="sm"
            >
              {notesSaving ? "Saving…" : "Save notes"}
            </Button>
            {notesSaved && <span className="text-sm text-green-600">Saved ✓</span>}
          </div>
        </CardContent>
      </Card>

      {/* Email history */}
      {consignor.emailLogs && consignor.emailLogs.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><Mail className="h-4 w-4 text-gray-400" /> Emails sent</CardTitle>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="divide-y divide-gray-100">
              {consignor.emailLogs.map((e) => (
                <div key={e.id} className="flex items-center justify-between py-2 text-sm gap-3">
                  <div className="min-w-0">
                    <span className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded-full mr-2 ${e.type === "CONTRACT" ? "bg-indigo-100 text-indigo-700" : e.type === "INVENTORY" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                      {e.type === "CONTRACT" ? "Contract" : e.type === "INVENTORY" ? "Inventory" : e.type}
                    </span>
                    <span className="text-gray-700">{e.subject || "—"}</span>
                    <span className="text-xs text-gray-400 ml-2 truncate">to {e.to}</span>
                    {e.status !== "SENT" && <span className={`text-[11px] font-medium ml-2 ${e.status === "FAILED" ? "text-red-600" : "text-amber-600"}`}>({e.status === "TEST" ? "test" : "failed"})</span>}
                  </div>
                  <span className="text-xs text-gray-500 whitespace-nowrap">{new Date(e.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <div>
        <div className="flex gap-1 border-b border-gray-200 mb-4">
          {(["items", "payout", "ledger", "payouts", "messages"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2.5 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
                activeTab === tab
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab === "payouts" ? "Payout history" : tab}
              {tab === "items" && <span className="ml-1.5 text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full">{consignor.items.length}</span>}
              {tab === "messages" && messages.length > 0 && <span className="ml-1.5 text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full">{messages.length}</span>}
            </button>
          ))}
        </div>

        {/* Payout tab: what they'd get if everything in the store sells at today's prices */}
        {activeTab === "payout" && (
          <PayoutEstimate items={consignor.items} split={consignor.splitPercent} balance={consignor.balance} audience="staff" />
        )}

        {/* Items tab */}
        {activeTab === "items" && (() => {
          const shown = filterItems(consignor.items, itemQ, itemShow, itemSort);
          const filtering = itemQ.trim() !== "" || itemShow !== "all";
          // Tags can only be printed for items still on the floor.
          const allPrintable = consignor.items.filter((i: any) => i.status === "ACTIVE");
          const printable = shown.filter((i) => i.status === "ACTIVE");
          const selected = allPrintable.filter((i: any) => tagSel.has(i.id));
          const shownSelected = printable.filter((i) => tagSel.has(i.id));
          const allSelected = printable.length > 0 && shownSelected.length === printable.length;
          // Select all ticks (or unticks) only the items shown, keeping other ticks.
          const toggleShown = () => {
            const next = new Set(tagSel);
            for (const i of printable) { if (allSelected) next.delete(i.id); else next.add(i.id); }
            setTagSel(next);
          };
          const deleteSelected = async () => {
            if (!selected.length) return;
            if (!confirm(`Delete ${selected.length} item${selected.length === 1 ? "" : "s"} from ${consignor.firstName} ${consignor.lastName}'s inventory?\n\nThis can't be undone. (Sold items are never deleted.)`)) return;
            const res = await fetch("/api/items/bulk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "delete", ids: selected.map((i: any) => i.id) }) });
            const d = await res.json().catch(() => ({}));
            if (!res.ok) { alert(d.error || "Couldn't delete those items."); return; }
            setTagSel(new Set());
            load();
            if (d.skipped) alert(`Deleted ${d.affected}. ${d.skipped} couldn't be deleted because they have a sale on record.`);
          };
          const printSelected = () => {
            if (!selected.length) return;
            printKysTags(
              selected.map((i: any) => ({ title: i.title, sku: i.sku, barcode: i.barcode, price: i.price, size: i.size || undefined, brand: i.brand || undefined, condition: i.condition || undefined, consignor: `${consignor.firstName} ${consignor.lastName}` })),
              { blankPrice: tagBlankPrice }
            );
          };
          return (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-3 flex-wrap">
                {printable.length > 0 && (
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={(el) => { if (el) el.indeterminate = shownSelected.length > 0 && !allSelected; }}
                      onChange={toggleShown}
                      className="h-5 w-5 rounded border-gray-300"
                    />
                    {filtering ? `Select all shown (${printable.length})` : `Select all (${printable.length})`}
                  </label>
                )}
                {consignor.items.length > 0 && (
                  <>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input value={itemQ} onChange={(e) => setItemQ(e.target.value)} placeholder="Search items, SKU, size…" aria-label="Search this consignor's items" className="pl-9 h-10 w-56 sm:w-64" />
                    </div>
                    <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">Show
                      <select value={itemShow} onChange={(e) => setItemShow(e.target.value)} aria-label="Show items" className="h-10 rounded-[12px] border-[1.5px] border-line bg-surface px-2.5 text-[15px] text-ink focus:outline-none focus:border-accent">
                        {ITEM_SHOWS.map(([k, l]) => <option key={k} value={k}>{l}{k === "all" ? ` (${consignor.items.length})` : ` (${consignor.items.filter((i: any) => i.status === k).length})`}</option>)}
                      </select>
                    </label>
                    <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">Sort
                      <select value={itemSort} onChange={(e) => changeSort(e.target.value as ItemSort)} aria-label="Sort items" className="h-10 rounded-[12px] border-[1.5px] border-line bg-surface px-2.5 text-[15px] text-ink focus:outline-none focus:border-accent">
                        {ITEM_SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                      </select>
                    </label>
                  </>
                )}
                {selected.length > 0 && (
                  <>
                    <Button size="sm" onClick={printSelected} className="gap-1.5"><Printer className="h-4 w-4" /> Print {selected.length} selected tag{selected.length === 1 ? "" : "s"}</Button>
                    <Button size="sm" variant="outline" onClick={deleteSelected} className="gap-1.5 text-[var(--danger-ink)] border-red-200 hover:bg-red-50"><Trash2 className="h-4 w-4" /> Delete {selected.length}</Button>
                    <button onClick={() => setTagSel(new Set())} className="text-sm font-medium text-[var(--muted)] hover:text-ink">Clear</button>
                  </>
                )}
                {filtering && <span className="text-sm text-[var(--muted)]">{shown.length} of {consignor.items.length} shown{selected.length > shownSelected.length ? ` · ${selected.length - shownSelected.length} ticked items hidden` : ""}{" "}<button onClick={() => { setItemQ(""); setItemShow("all"); }} className="underline hover:text-ink">Show all</button></span>}
              </div>
              <div className="flex items-center gap-2">
              <Link href={`/inventory/intake?consignorId=${consignor.id}`}>
                <Button size="sm" variant="outline" className="gap-1.5"><Camera className="h-4 w-4" /> Quick intake</Button>
              </Link>
              <Link href={`/inventory/new?consignorId=${consignor.id}&from=${encodeURIComponent(`/consignors/${id}`)}`}>
                <Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" /> Add item</Button>
              </Link>
              </div>
            </div>
            {consignor.items.length === 0 ? (
              <div className="py-8 text-center">
                <Package className="h-9 w-9 text-[var(--muted)] mx-auto mb-2" />
                <p className="text-[var(--muted)] mb-4">No items yet</p>
                <Link href={`/inventory/new?consignorId=${consignor.id}&from=${encodeURIComponent(`/consignors/${id}`)}`}>
                  <Button className="gap-1.5"><Plus className="h-4 w-4" /> Add their first item</Button>
                </Link>
              </div>
            ) : shown.length === 0 ? (
              <p className="py-6 text-center text-[var(--muted)]">No items match. <button onClick={() => { setItemQ(""); setItemShow("all"); }} className="underline hover:text-ink">Show all</button></p>
            ) : (
              shown.map((item: any) => (
                <div key={item.id} className={`flex items-center gap-4 p-3 bg-white rounded-lg border ${tagSel.has(item.id) && item.status === "ACTIVE" ? "border-accent" : "border-gray-200"}`}>
                  <input
                    type="checkbox"
                    aria-label={`Select ${item.title} for tag printing`}
                    title={item.status === "ACTIVE" ? "Select for tag printing" : "Tags print only for active items"}
                    disabled={item.status !== "ACTIVE"}
                    checked={item.status === "ACTIVE" && tagSel.has(item.id)}
                    onChange={() => toggleTagSel(item.id)}
                    className="h-5 w-5 shrink-0 rounded border-gray-300 disabled:opacity-30"
                  />
                  {item.photoUrls?.[0] ? (
                    <img src={item.photoUrls[0]} className="h-12 w-12 rounded object-cover" alt="" />
                  ) : (
                    <div className="h-12 w-12 rounded bg-gray-100" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm">{item.title}</p>
                    <p className="text-xs text-gray-500">
                      {[item.brand, item.size ? `Size ${item.size}` : null, `SKU: ${item.sku}`, item.location ? (item.location === "STORAGE" ? "Storage" : "In-store") : null].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="text-right">
                    {item.originalPrice != null && item.originalPrice > item.price + 0.004 && <p className="text-xs text-gray-500 line-through"><span className="sr-only">was </span>{formatCurrency(item.originalPrice)}</p>}
                    <p className="font-semibold text-gray-900">{formatCurrency(item.price)}</p>
                    {item.costPrice != null && <p className="text-xs text-gray-500">Cost {formatCurrency(item.costPrice)}</p>}
                    <p className="text-xs text-gray-500">{calcConsignorCredit(item.price, item.splitPercent ?? consignor.splitPercent).toFixed(2)} to consignor</p>
                  </div>
                  {item.returnRequestedAt && item.status === "ACTIVE" && <Badge variant="warning">Return requested</Badge>}
                  <Badge variant={itemStatusColors[item.status]}>{item.status}</Badge>
                  <Button size="sm" variant="outline" onClick={() => router.push(`/inventory/${item.id}/edit?from=${encodeURIComponent(`/consignors/${id}`)}`)}><Pencil className="h-3.5 w-3.5" /></Button>
                  {item.status === "ACTIVE" && (
                    <PrintKysTagButton item={{ ...item, consignor: `${consignor.firstName} ${consignor.lastName}` }} size="sm" blankPrice={tagBlankPrice} />
                  )}
                </div>
              ))
            )}
          </div>
          );
        })()}

        {/* Ledger tab */}
        {activeTab === "ledger" && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {consignor.ledgerEntries.length === 0 ? (
              <p className="p-6 text-gray-500 text-sm">No ledger entries yet</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left p-4 font-medium text-gray-600">Type</th>
                    <th className="text-left p-4 font-medium text-gray-600">Note</th>
                    <th className="text-right p-4 font-medium text-gray-600">Amount</th>
                    <th className="text-left p-4 font-medium text-gray-600">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {consignor.ledgerEntries.map((entry: any) => (
                    <tr key={entry.id} className="hover:bg-gray-50">
                      <td className="p-4">
                        <span className={`font-medium text-xs ${ledgerColors[entry.type]}`}>
                          {entry.type === "FEE_DEBIT" ? "CHARGES" : entry.type.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="p-4 text-gray-600 text-xs">{entry.note || "—"}</td>
                      <td className={`p-4 text-right font-semibold ${entry.amount >= 0 ? "text-green-700" : "text-red-600"}`}>
                        {entry.amount >= 0 ? "+" : ""}{formatCurrency(entry.amount)}
                      </td>
                      <td className="p-4 text-gray-500 text-xs">{new Date(entry.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Payouts tab */}
        {activeTab === "payouts" && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {consignor.payouts.length === 0 ? (
              <p className="p-6 text-gray-500 text-sm">No payouts yet</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-right p-4 font-medium text-gray-600">Amount</th>
                    <th className="text-left p-4 font-medium text-gray-600">Method</th>
                    <th className="text-left p-4 font-medium text-gray-600">Status</th>
                    <th className="text-left p-4 font-medium text-gray-600">Date</th>
                    <th className="text-left p-4 font-medium text-gray-600">Note</th>
                    <th className="p-4" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {consignor.payouts.map((payout: any) => (
                    <tr key={payout.id} className="hover:bg-gray-50">
                      <td className="p-4 text-right font-semibold text-gray-900">{formatCurrency(payout.amount)}</td>
                      <td className="p-4 text-gray-700">
                        <div className="flex items-center gap-1.5">
                          {payout.method === "CHECK" && <Receipt className="h-3.5 w-3.5 text-gray-400" />}
                          {payout.method === "CASH" && <Banknote className="h-3.5 w-3.5 text-gray-400" />}
                          {payout.method === "ACH" && <Clock className="h-3.5 w-3.5 text-gray-400" />}
                          {payout.method}{payout.checkNumber && ` #${payout.checkNumber}`}
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge variant={payout.status === "COMPLETED" ? "success" : payout.status === "FAILED" ? "danger" : "warning"}>
                          {payout.status}
                        </Badge>
                      </td>
                      <td className="p-4 text-gray-500 text-xs">{formatDate(payout.createdAt)}</td>
                      <td className="p-4 text-gray-500 text-xs">{payout.destination || payout.note || ""}</td>
                      <td className="p-4 text-right">
                        <Button size="sm" variant="outline" onClick={() => setEditPayout({ ...payout, amount: String(payout.amount) })}><Pencil className="h-3.5 w-3.5" /></Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === "messages" && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col" style={{ height: 440 }}>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {messages.length === 0 && (
                <p className="text-gray-500 text-sm text-center py-8">No messages yet. Send a note — it reaches {consignor.firstName} in their consignor portal.</p>
              )}
              {messages.map((m: any) => {
                const store = m.sender === "STORE";
                return (
                  <div key={m.id} className={`flex ${store ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 ${store ? "bg-indigo-600 text-white rounded-br-md" : "bg-gray-100 text-gray-900 rounded-bl-md"}`}>
                      <p className="text-sm leading-snug whitespace-pre-wrap break-words">{m.body}</p>
                      <p className={`text-[10.5px] mt-1 ${store ? "text-indigo-200" : "text-gray-500"}`}>{store ? "You" : consignor.firstName} · {new Date(m.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-gray-200 p-3 flex items-end gap-2">
              <textarea value={msgDraft} onChange={(e) => setMsgDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} rows={1} placeholder={`Message ${consignor.firstName}…`} className="flex-1 max-h-28 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
              <Button onClick={sendMessage} disabled={!msgDraft.trim() || msgSending} className="gap-1.5"><Send className="h-4 w-4" />Send</Button>
            </div>
          </div>
        )}
      </div>

      {/* Payout modal */}
      <Modal open={payoutOpen} onClose={() => setPayoutOpen(false)} title="Issue Payout" className="max-w-md">
        <div className="space-y-4">
          <div className="rounded-lg bg-indigo-50 p-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-indigo-700 font-medium">Available Balance</p>
              <p className="text-2xl font-bold text-indigo-900">{formatCurrency(consignor.balance)}</p>
            </div>
            <DollarSign className="h-8 w-8 text-indigo-400" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-gray-500">$</span>
              <Input
                type="number"
                min="0.01"
                step="0.01"
                max={consignor.balance}
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                className="pl-7"
                placeholder="0.00"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
            <div className="grid grid-cols-3 gap-2">
              {([["CHECK", "Check"], ["CASH", "Cash"], ["ZELLE", "Zelle"], ["CASHAPP", "Cash App"], ["ACH", "ACH"]] as const).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPayoutMethod(m)}
                  className={`py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                    payoutMethod === m ? "bg-accent text-[var(--accent-ink)]" : "bg-chip text-ink hover:brightness-95"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {payoutMethod === "CHECK" && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Check Number</label>
                <Input value={checkNumber} onChange={(e) => setCheckNumber(e.target.value)} placeholder="e.g. 1042" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mailing address</label>
                <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Address to mail the check" />
              </div>
            </>
          )}
          {payoutMethod === "ZELLE" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Zelle (phone or email)</label>
              <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="e.g. 443-000-0000 or name@email.com" />
            </div>
          )}
          {payoutMethod === "CASHAPP" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cash App $Cashtag</label>
              <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="e.g. $classicconsigns" />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Note (optional)</label>
            <Input
              value={payoutNote}
              onChange={(e) => setPayoutNote(e.target.value)}
              placeholder="Add a note for this payout..."
            />
          </div>

          {payoutError && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3">{payoutError}</p>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              onClick={handlePayout}
              disabled={payoutLoading}
              className="flex-1"
            >
              {payoutLoading ? "Processing..." : `Issue ${payoutAmount ? formatCurrency(parseFloat(payoutAmount)) : "Payout"}`}
            </Button>
            <Button variant="outline" onClick={() => setPayoutOpen(false)}>Cancel</Button>
          </div>
        </div>
      </Modal>

      {/* Edit item modal */}
      {editItem && (
        <Modal open={!!editItem} onClose={() => setEditItem(null)} title="Edit Item" className="max-w-lg">
          <div className="space-y-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Title</label><Input value={editItem.title} onChange={(e) => setEditItem({ ...editItem, title: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Brand</label><Input value={editItem.brand || ""} onChange={(e) => setEditItem({ ...editItem, brand: e.target.value })} /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Size</label><Input value={editItem.size || ""} onChange={(e) => setEditItem({ ...editItem, size: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Price</label><Input type="number" min={0} step="0.01" value={editItem.price} onChange={(e) => setEditItem({ ...editItem, price: e.target.value })} /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Cost</label><Input type="number" min={0} step="0.01" value={editItem.costPrice} onChange={(e) => setEditItem({ ...editItem, costPrice: e.target.value })} placeholder="Optional" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select value={editItem.status} onChange={(e) => setEditItem({ ...editItem, status: e.target.value })} className="flex h-[52px] w-full rounded-[14px] border-[1.5px] border-line bg-surface px-3.5 text-[17px] text-ink focus:outline-none focus:border-accent">
                  {["ACTIVE", "SOLD", "RETURNED", "EXPIRED"].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                <select value={editItem.location || ""} onChange={(e) => setEditItem({ ...editItem, location: e.target.value })} className="flex h-[52px] w-full rounded-[14px] border-[1.5px] border-line bg-surface px-3.5 text-[17px] text-ink focus:outline-none focus:border-accent">
                  <option value="">—</option><option value="IN_STORE">In-store</option><option value="STORAGE">Storage</option>
                </select>
              </div>
            </div>
            {(() => {
              const split = editItem.splitPercent ?? consignor.splitPercent ?? 50;
              const price = parseFloat(editItem.price) || 0;
              const payout = calcConsignorCredit(price, split);
              return (
                <div className="flex items-center justify-between rounded-[14px] bg-accent/10 border border-accent/20 px-4 py-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Consignor payout · {split}% split</p>
                    <p className="text-xs text-gray-500 mt-0.5">of {formatCurrency(price)} sale price{editItem.status === "SOLD" ? "" : " when sold"}</p>
                  </div>
                  <p className="text-xl font-bold text-accent">{formatCurrency(payout)}</p>
                </div>
              );
            })()}
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Note</label>
              <textarea value={editItem.description || ""} onChange={(e) => setEditItem({ ...editItem, description: e.target.value })} rows={3} placeholder="Anything to remember about this item…" className="w-full rounded-[14px] border-[1.5px] border-line bg-surface px-3.5 py-2.5 text-[15px] text-ink placeholder:text-gray-400 focus:outline-none focus:border-accent resize-y" />
            </div>
            <div className="flex gap-2 pt-1"><Button onClick={saveItem} disabled={editItemSaving} className="flex-1">{editItemSaving ? "Saving…" : "Save item"}</Button><Button variant="outline" onClick={() => setEditItem(null)}>Cancel</Button></div>
          </div>
        </Modal>
      )}

      {/* Edit payout modal */}
      {editPayout && (
        <Modal open={!!editPayout} onClose={() => setEditPayout(null)} title="Edit Payout" className="max-w-md">
          <div className="space-y-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Amount</label><Input type="number" min={0} step="0.01" value={editPayout.amount} onChange={(e) => setEditPayout({ ...editPayout, amount: e.target.value })} /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Method</label>
              <div className="grid grid-cols-3 gap-2">
                {([["CHECK", "Check"], ["CASH", "Cash"], ["ZELLE", "Zelle"], ["CASHAPP", "Cash App"], ["ACH", "ACH"]] as const).map(([m, label]) => (
                  <button key={m} type="button" onClick={() => setEditPayout({ ...editPayout, method: m })} className={`py-2.5 rounded-lg text-sm font-semibold ${editPayout.method === m ? "bg-accent text-[var(--accent-ink)]" : "bg-chip text-ink"}`}>{label}</button>
                ))}
              </div>
            </div>
            {editPayout.method === "CHECK" && <div><label className="block text-sm font-medium text-gray-700 mb-1">Check number</label><Input value={editPayout.checkNumber || ""} onChange={(e) => setEditPayout({ ...editPayout, checkNumber: e.target.value })} /></div>}
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Destination</label><Input value={editPayout.destination || ""} onChange={(e) => setEditPayout({ ...editPayout, destination: e.target.value })} placeholder="Zelle / $Cashtag / address" /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select value={editPayout.status} onChange={(e) => setEditPayout({ ...editPayout, status: e.target.value })} className="flex h-[52px] w-full rounded-[14px] border-[1.5px] border-line bg-surface px-3.5 text-[17px] text-ink focus:outline-none focus:border-accent">
                {["PENDING", "PROCESSING", "COMPLETED", "FAILED"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Note</label><Input value={editPayout.note || ""} onChange={(e) => setEditPayout({ ...editPayout, note: e.target.value })} /></div>
            <div className="flex gap-2 pt-1"><Button onClick={savePayout} disabled={editPayoutSaving} className="flex-1">{editPayoutSaving ? "Saving…" : "Save payout"}</Button><Button variant="outline" onClick={() => setEditPayout(null)}>Cancel</Button></div>
          </div>
        </Modal>
      )}
    </div>
  );
}

import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/authz";
import { storageReport, shrinkSavedPhotos } from "@/lib/photo-storage";

export const runtime = "nodejs";
export const maxDuration = 60;

// Settings → Photo storage (owner only).
export async function GET(req: NextRequest) {
  const g = await requireOwner(req);
  if (!g.ok) return g.res;
  return NextResponse.json(await storageReport(g.actor.storeId));
}

// Shrink photos saved before automatic shrinking. Works in ~20-second rounds;
// the page calls again while `remaining` > 0.
export async function POST(req: NextRequest) {
  const g = await requireOwner(req);
  if (!g.ok) return g.res;
  return NextResponse.json(await shrinkSavedPhotos(g.actor.storeId));
}

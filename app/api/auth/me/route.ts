import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ admin: await isAdmin(), supabaseConfigured: supabaseConfigured() });
}

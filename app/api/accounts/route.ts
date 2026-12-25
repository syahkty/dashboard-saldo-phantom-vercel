import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { createAccount, listAccounts, supabaseConfigured, validateAccountInput } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Belum login." }, { status: 401 });
  try {
    return NextResponse.json({ accounts: await listAccounts(), supabaseConfigured: supabaseConfigured() });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal memuat akun" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Belum login." }, { status: 401 });
  try {
    const input = validateAccountInput(await req.json().catch(() => ({})));
    const account = await createAccount(input);
    return NextResponse.json({ account }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal menambah akun" }, { status: 400 });
  }
}

import { NextResponse } from "next/server";
import { authConfigured, checkPassword, createSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!authConfigured()) {
    return NextResponse.json(
      { error: "Login admin belum diatur. Isi ADMIN_PASSWORD dan SESSION_SECRET di Environment Variables Vercel." },
      { status: 503 }
    );
  }
  const body = await req.json().catch(() => ({}));
  if (!checkPassword(String(body?.password ?? ""))) {
    return NextResponse.json({ error: "Kata sandi salah." }, { status: 401 });
  }
  await createSession();
  return NextResponse.json({ ok: true });
}

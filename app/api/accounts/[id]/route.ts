import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { deleteAccount, updateAccount, validateAccountInput } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Belum login." }, { status: 401 });
  try {
    const { id } = await params;
    const input = validateAccountInput(await req.json().catch(() => ({})));
    const account = await updateAccount(id, input);
    return NextResponse.json({ account });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal mengubah akun" }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Belum login." }, { status: 401 });
  try {
    const { id } = await params;
    await deleteAccount(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal menghapus akun" }, { status: 400 });
  }
}

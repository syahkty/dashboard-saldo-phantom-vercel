import { NextResponse } from "next/server";
import { buildDashboard } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

// Cek saldo manual: membaca blockchain dan (bila Supabase terhubung)
// mencatat hasilnya ke riwayat pengecekan.
export async function POST() {
  try {
    return NextResponse.json(await buildDashboard(true));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal mengecek saldo" },
      { status: 500 }
    );
  }
}

import { getUsdtBalance, getUsdtIdrRate } from "./chain";
import { listAccounts, listChecks, recordCheck, supabaseConfigured } from "./store";
import type { DashboardData } from "./types";

export async function buildDashboard(record: boolean): Promise<DashboardData> {
  const configured = supabaseConfigured();
  const [accounts, rateIdr, historyBefore] = await Promise.all([
    listAccounts(),
    getUsdtIdrRate(),
    configured ? listChecks(20).catch(() => []) : Promise.resolve([]),
  ]);

  const balances = await Promise.all(
    accounts.map(async (account) => {
      try {
        return { account, balanceUsdt: await getUsdtBalance(account.address), error: null as string | null };
      } catch (e) {
        return {
          account,
          balanceUsdt: null,
          error: e instanceof Error ? e.message : "Gagal membaca saldo",
        };
      }
    })
  );

  const prevCheck = historyBefore[0] ?? null;
  const prevByAddress = new Map<string, number | null>();
  if (prevCheck) {
    for (const b of prevCheck.balances) prevByAddress.set(b.address.toLowerCase(), b.balanceUsdt);
  }

  const accountBalances = balances.map(({ account, balanceUsdt, error }) => ({
    ...account,
    balanceUsdt,
    prevBalanceUsdt: prevByAddress.has(account.address.toLowerCase())
      ? prevByAddress.get(account.address.toLowerCase()) ?? null
      : null,
    error,
  }));

  const totalUsdt = accountBalances.reduce((sum, a) => sum + (a.balanceUsdt ?? 0), 0);

  const ownerMap = new Map<string, { owner: string; accountCount: number; totalUsdt: number; prevTotalUsdt: number | null }>();
  for (const a of accountBalances) {
    const entry = ownerMap.get(a.owner) ?? { owner: a.owner, accountCount: 0, totalUsdt: 0, prevTotalUsdt: null };
    entry.accountCount += 1;
    entry.totalUsdt += a.balanceUsdt ?? 0;
    if (a.prevBalanceUsdt !== null) entry.prevTotalUsdt = (entry.prevTotalUsdt ?? 0) + a.prevBalanceUsdt;
    ownerMap.set(a.owner, entry);
  }

  let history = historyBefore;
  let recorded = false;
  const checkedAt = new Date().toISOString();
  if (record && configured) {
    const saved = await recordCheck({
      totalUsdt,
      rateIdr,
      balances: accountBalances.map((a) => ({
        label: a.label,
        owner: a.owner,
        address: a.address,
        balanceUsdt: a.balanceUsdt,
      })),
    });
    history = [saved, ...historyBefore].slice(0, 20);
    recorded = true;
  }

  return {
    accounts: accountBalances,
    owners: [...ownerMap.values()],
    totalUsdt,
    prevTotalUsdt: prevCheck ? prevCheck.total_usdt : null,
    rateIdr,
    checkedAt,
    supabaseConfigured: configured,
    history,
    recorded,
  };
}

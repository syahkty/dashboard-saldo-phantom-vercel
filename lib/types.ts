export interface Account {
  id: string;
  label: string;
  owner: string;
  address: string;
  sort_order?: number;
}

export interface AccountBalance extends Account {
  balanceUsdt: number | null;
  prevBalanceUsdt: number | null;
  error: string | null;
}

export interface CheckRecord {
  id: string;
  checked_at: string;
  total_usdt: number;
  rate_idr: number | null;
  balances: { label: string; owner: string; address: string; balanceUsdt: number | null }[];
}

export interface DashboardData {
  accounts: AccountBalance[];
  owners: { owner: string; accountCount: number; totalUsdt: number; prevTotalUsdt: number | null }[];
  totalUsdt: number;
  prevTotalUsdt: number | null;
  rateIdr: number | null;
  checkedAt: string;
  supabaseConfigured: boolean;
  history: CheckRecord[];
  recorded: boolean;
}

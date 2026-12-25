import type { Account } from "./types";

// Delapan akun tercatat Mystyc (alamat publik saja — tidak ada kunci rahasia).
// Dipakai sebagai data awal Supabase dan sebagai fallback baca-saja bila
// env Supabase belum diatur.
export const SEED_ACCOUNTS: Account[] = [
  { id: "seed-1", label: "Account 1", owner: "sahril", address: "0x7bf2A6fA54F05B6cBcc9700F3DaCFc884B7a69F9", sort_order: 1 },
  { id: "seed-2", label: "Account 2", owner: "sakty", address: "0x9Ce23c616a747755Bb6543bdC0D923C4250c0730", sort_order: 2 },
  { id: "seed-3", label: "Account 3", owner: "sahril", address: "0x82C9F5FDbF76161685D3f23a595E340EAE6B2C81", sort_order: 3 },
  { id: "seed-4", label: "Account 4", owner: "sahril", address: "0xc62E29Ef06CABD2a8b5c3769F8EBddE35b1F6f80", sort_order: 4 },
  { id: "seed-5", label: "Account 5", owner: "sakty", address: "0x6B9204F5E35D7B12516408a929ddb1dc8c94713c", sort_order: 5 },
  { id: "seed-6", label: "Account 6", owner: "sahril", address: "0x89136acd6fFCD2DF787aa04Ee37e4a9a7087bA62", sort_order: 6 },
  { id: "seed-7", label: "Account 7", owner: "sakty", address: "0xa135761EcA99d5fA1F4f5f8cfe056eC56B10b583", sort_order: 7 },
  { id: "seed-8", label: "Account 8", owner: "sahril", address: "0x40488D94828a6bA27F1Ae987B4cfA251961D56Eb", sort_order: 8 },
];

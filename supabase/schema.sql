-- Dashboard Saldo Phantom — skema database Supabase
-- Jalankan seluruh file ini di Supabase Dashboard > SQL Editor > Run.
-- Aman dijalankan ulang: tabel dibuat bila belum ada dan data awal
-- hanya dimasukkan bila alamatnya belum terdaftar.

create extension if not exists pgcrypto;

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  owner text not null,
  address text not null unique,
  sort_order integer not null default 999,
  created_at timestamptz not null default now()
);

create table if not exists public.checks (
  id uuid primary key default gen_random_uuid(),
  checked_at timestamptz not null default now(),
  total_usdt numeric not null,
  rate_idr numeric,
  balances jsonb not null default '[]'::jsonb
);

create index if not exists checks_checked_at_idx on public.checks (checked_at desc);

-- Aktifkan Row Level Security tanpa policy publik: hanya service role
-- (yang dipakai server dashboard) yang bisa membaca/menulis tabel ini.
alter table public.accounts enable row level security;
alter table public.checks enable row level security;

-- Data awal: 8 akun tercatat (alamat publik saja)
insert into public.accounts (label, owner, address, sort_order) values
  ('Account 1', 'sahril', '0x7bf2A6fA54F05B6cBcc9700F3DaCFc884B7a69F9', 1),
  ('Account 2', 'sakty',  '0x9Ce23c616a747755Bb6543bdC0D923C4250c0730', 2),
  ('Account 3', 'sahril', '0x82C9F5FDbF76161685D3f23a595E340EAE6B2C81', 3),
  ('Account 4', 'sahril', '0xc62E29Ef06CABD2a8b5c3769F8EBddE35b1F6f80', 4),
  ('Account 5', 'sakty',  '0x6B9204F5E35D7B12516408a929ddb1dc8c94713c', 5),
  ('Account 6', 'sahril', '0x89136acd6fFCD2DF787aa04Ee37e4a9a7087bA62', 6),
  ('Account 7', 'sakty',  '0xa135761EcA99d5fA1F4f5f8cfe056eC56B10b583', 7),
  ('Account 8', 'sahril', '0x40488D94828a6bA27F1Ae987B4cfA251961D56Eb', 8)
on conflict (address) do nothing;

-- Run this SQL in your Supabase SQL Editor (Free Tier)
-- Creates the scenarios table for CloudWise

create extension if not exists "pgcrypto";

create table if not exists public.scenarios (
  id uuid primary key default gen_random_uuid(),
  scenario_name text not null,
  workload_inputs jsonb not null,
  recommendation jsonb not null,
  cost_breakdown jsonb not null,
  scaling_results jsonb not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.scenarios enable row level security;

-- Allow public read/insert/delete for hackathon demo & shareable /scenario/[id] URLs
create policy "Allow public read scenarios"
  on public.scenarios for select
  using (true);

create policy "Allow public insert scenarios"
  on public.scenarios for insert
  with check (true);

create policy "Allow public delete scenarios"
  on public.scenarios for delete
  using (true);

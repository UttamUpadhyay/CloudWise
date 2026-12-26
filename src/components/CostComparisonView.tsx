"use client";

import React from "react";
import { Award, CheckCircle2, Cpu, Info, Layers, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactInr, formatInr } from "@/lib/formatters";
import type { CostComparisonResult } from "@/types/cloudwise";

interface CostComparisonViewProps {
  costComparison: CostComparisonResult;
}

export default function CostComparisonView({ costComparison }: CostComparisonViewProps) {
  const {
    options,
    cheapestOptionId,
    cheapestOptionLabel,
    mostExpensiveOptionLabel,
    savingsPercentageVsMostExpensive,
    selectedVmTierName,
    assumptions,
    mixedIaasPlan,
    breakEvenAnalysis,
  } = costComparison;

  const chartData = options.map((o) => ({
    name: o.label,
    Compute: o.computeCostInr,
    Storage: o.storageCostInr,
    Transfer: o.transferCostInr,
    Total: o.totalMonthlyCostInr,
  }));

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-[#0b2220] via-[#0d1a2d] to-[#0f162d] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-400">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Most Cost-Effective Option
            </div>
            <h2 className="text-xl font-bold text-white">
              {cheapestOptionLabel} — Saves {savingsPercentageVsMostExpensive}% vs{" "}
              {mostExpensiveOptionLabel}
            </h2>
            <p className="text-xs text-slate-300">
              Selected IaaS VM Tier: <span className="font-medium text-indigo-300">{selectedVmTierName}</span> · 30-day billing cycle (720 hours)
            </p>
          </div>
        </div>
      </div>

      {/* 5 Monthly Cost Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {options.map((opt) => {
          const isCheapest = opt.id === cheapestOptionId;
          return (
            <div
              key={opt.id}
              className={`relative flex flex-col justify-between rounded-2xl border p-4 transition ${
                isCheapest
                  ? "border-emerald-500/60 bg-emerald-950/20 shadow-lg shadow-emerald-900/10"
                  : "border-slate-800 bg-[#0d152b]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">{opt.label}</h3>
                  {isCheapest && (
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                      Cheapest
                    </span>
                  )}
                </div>
                <div className="mt-2 text-2xl font-bold text-white">
                  {formatInr(opt.totalMonthlyCostInr)}
                </div>
                <p className="mt-1 text-[11px] text-slate-400">{opt.notes}</p>
              </div>

              <div className="mt-4 space-y-1.5 border-t border-slate-800/80 pt-3 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>Compute</span>
                  <span className="font-mono">{formatInr(opt.computeCostInr)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Storage</span>
                  <span className="font-mono">{formatInr(opt.storageCostInr)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Transfer Out</span>
                  <span className="font-mono">{formatInr(opt.transferCostInr)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts: Total Cost & Stacked Breakdown */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-5">
          <h3 className="mb-1 text-base font-semibold text-white">
            Total Monthly Cost Comparison (5 Options)
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            All options include identical storage and data transfer charges.
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickFormatter={(v) => formatCompactInr(Number(v))}
                />
                <Tooltip
                  formatter={(v) => formatInr(Number(v))}
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="Total" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-5">
          <h3 className="mb-1 text-base font-semibold text-white">
            Cost Breakdown: Compute vs Storage vs Transfer
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Stacked monthly cost components in INR (₹).
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickFormatter={(v) => formatCompactInr(Number(v))}
                />
                <Tooltip
                  formatter={(v) => formatInr(Number(v))}
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Compute" stackId="a" fill="#8b5cf6" />
                <Bar dataKey="Storage" stackId="a" fill="#3b82f6" />
                <Bar dataKey="Transfer" stackId="a" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bonus Features: Mixed IaaS Plan & Break-Even Chart */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Bonus B: Mixed IaaS Plan */}
        <div className="rounded-2xl border border-indigo-500/25 bg-[#0d152b] p-5">
          <div className="mb-3 flex items-center gap-2">
            <Layers className="h-5 w-5 text-indigo-400" />
            <h3 className="text-base font-semibold text-white">
              Mixed IaaS Optimizer (Reserved Base + On-Demand Peak)
            </h3>
          </div>
          <p className="text-xs text-slate-400">
            Automatically searches 0..peak reserved instances to minimize combined monthly IaaS cost.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-[#090f20] p-3">
              <div className="text-[11px] text-slate-400">Optimal Reserved Base</div>
              <div className="mt-1 text-lg font-bold text-indigo-300">
                {mixedIaasPlan.reservedInstances} instance(s)
              </div>
            </div>
            <div className="rounded-xl bg-[#090f20] p-3">
              <div className="text-[11px] text-slate-400">Mixed Monthly Total</div>
              <div className="mt-1 text-lg font-bold text-white">
                {formatInr(mixedIaasPlan.totalMonthlyCostInr)}
              </div>
            </div>
            <div className="rounded-xl bg-[#090f20] p-3">
              <div className="text-[11px] text-slate-400">Savings vs Pure On-Demand</div>
              <div className="mt-1 text-lg font-bold text-emerald-400">
                {formatInr(mixedIaasPlan.savingsVsPureOnDemandInr)}
              </div>
            </div>
          </div>
          <div className="mt-4 space-y-1 text-xs text-slate-300">
            <div className="flex justify-between">
              <span>Reserved Base Compute ({mixedIaasPlan.vmTierName}):</span>
              <span className="font-mono">{formatInr(mixedIaasPlan.reservedMonthlyCostInr)}</span>
            </div>
            <div className="flex justify-between">
              <span>On-Demand Peak Top-up Compute:</span>
              <span className="font-mono">{formatInr(mixedIaasPlan.onDemandMonthlyCostInr)}</span>
            </div>
            <div className="flex justify-between">
              <span>Savings vs Pure Reserved:</span>
              <span className="font-mono text-emerald-400">
                {formatInr(mixedIaasPlan.savingsVsPureReservedInr)}
              </span>
            </div>
          </div>
        </div>

        {/* Bonus A: Break-Even Analysis */}
        <div className="rounded-2xl border border-purple-500/25 bg-[#0d152b] p-5">
          <div className="mb-2 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-purple-400" />
            <h3 className="text-base font-semibold text-white">
              On-Premise vs Cloud Break-Even Analysis (60 Months)
            </h3>
          </div>
          <p className="mb-4 text-xs text-slate-300">{breakEvenAnalysis.summary}</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={breakEvenAnalysis.series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={11} tickFormatter={(m) => `M${m}`} interval={11} />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickFormatter={(v) => formatCompactInr(Number(v))}
                />
                <Tooltip
                  formatter={(v) => formatInr(Number(v))}
                  labelFormatter={(m) => `Month ${m}`}
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Line
                  type="monotone"
                  dataKey="onPremiseCumulativeInr"
                  name="On-Premise Cumulative"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="cloudCumulativeInr"
                  name={`${breakEvenAnalysis.cheapestCloudOptionLabel} Cumulative`}
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Assumptions */}
      <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <Info className="h-4 w-4 text-indigo-400" />
          Calculation Assumptions & Rate Card Basis
        </h3>
        <ul className="grid grid-cols-1 gap-2 text-xs text-slate-300 md:grid-cols-2">
          {assumptions.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

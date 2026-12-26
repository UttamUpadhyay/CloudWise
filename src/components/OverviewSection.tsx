"use client";

import React from "react";
import {
  Activity,
  ArrowRight,
  Cpu,
  IndianRupee,
  Layers,
  ShieldAlert,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactInr, formatInr } from "@/lib/formatters";
import type { FullAnalysisResult } from "@/types/cloudwise";

export type NavSectionId =
  | "overview"
  | "new-workload"
  | "recommendation"
  | "cost-comparison"
  | "auto-scaling"
  | "saved-scenarios"
  | "compare-scenarios"
  | "how-we-decide"
  | "documentation";

interface OverviewSectionProps {
  analysis: FullAnalysisResult;
  onNavigate: (section: NavSectionId) => void;
}

export default function OverviewSection({ analysis, onNavigate }: OverviewSectionProps) {
  const { workload, recommendation, costComparison, scalingSimulation } = analysis;
  const cheapestOption = costComparison.options.find(
    (o) => o.id === costComparison.cheapestOptionId
  );

  const costChartData = costComparison.options.map((o) => ({
    name: o.label.replace("On-Demand ", "OD ").replace("Reserved ", "Res "),
    total: o.totalMonthlyCostInr,
  }));

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-[#0f1a38] via-[#121c3d] to-[#1a1438] p-6 shadow-xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Active Workload: {workload.applicationName}
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Cloud Architecture & Cost Intelligence
            </h2>
            <p className="max-w-2xl text-sm text-slate-300">
              Real-time analysis powered by the official ABES Cloud Rate Card (70% target
              utilization, 1-hour scale-up delay, 720-hour billing month).
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate("new-workload")}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
            >
              Configure Workload
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => onNavigate("cost-comparison")}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-indigo-500/50 hover:bg-slate-800"
            >
              View Cost Breakdown
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div
          onClick={() => onNavigate("recommendation")}
          className="cursor-pointer rounded-2xl border border-slate-800 bg-[#0d152b] p-5 transition hover:border-indigo-500/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Recommended Architecture
            </span>
            <Layers className="h-5 w-5 text-indigo-400" />
          </div>
          <div className="mt-3 text-xl font-bold text-white">
            {recommendation.serviceModel} · {recommendation.deploymentModel}
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            {workload.users.toLocaleString()} users · {costComparison.peakRps} req/s peak
          </p>
        </div>

        <div
          onClick={() => onNavigate("cost-comparison")}
          className="cursor-pointer rounded-2xl border border-slate-800 bg-[#0d152b] p-5 transition hover:border-emerald-500/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Cheapest Monthly Option
            </span>
            <IndianRupee className="h-5 w-5 text-emerald-400" />
          </div>
          <div className="mt-3 text-xl font-bold text-emerald-400">
            {formatInr(cheapestOption?.totalMonthlyCostInr ?? 0)}
            <span className="text-xs font-normal text-slate-400"> /mo</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            {costComparison.cheapestOptionLabel} · Saves{" "}
            {costComparison.savingsPercentageVsMostExpensive}% vs highest
          </p>
        </div>

        <div
          onClick={() => onNavigate("auto-scaling")}
          className="cursor-pointer rounded-2xl border border-slate-800 bg-[#0d152b] p-5 transition hover:border-purple-500/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Elastic Scaling Savings
            </span>
            <TrendingDown className="h-5 w-5 text-purple-400" />
          </div>
          <div className="mt-3 text-xl font-bold text-purple-300">
            {formatInr(scalingSimulation.monthlyMoneySavedInr)}
            <span className="text-xs font-normal text-slate-400"> /mo</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            {scalingSimulation.overProvisioningWastePct}% over-provisioning waste avoided
          </p>
        </div>

        <div
          onClick={() => onNavigate("auto-scaling")}
          className="cursor-pointer rounded-2xl border border-slate-800 bg-[#0d152b] p-5 transition hover:border-amber-500/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              SLA Breach Hours (24h)
            </span>
            <ShieldAlert
              className={`h-5 w-5 ${
                scalingSimulation.slaBreachCount > 0 ? "text-amber-400" : "text-emerald-400"
              }`}
            />
          </div>
          <div className="mt-3 text-xl font-bold text-white">
            {scalingSimulation.slaBreachCount}{" "}
            <span className="text-sm font-normal text-slate-400">
              {scalingSimulation.slaBreachCount === 1 ? "hour" : "hours"}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            {scalingSimulation.slaBreachCount > 0
              ? `At ${scalingSimulation.slaBreachHours.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")}`
              : "Zero breaches under 1-hr scale-up delay"}
          </p>
        </div>
      </div>

      {/* Charts Preview Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-base font-semibold text-white">
                <Activity className="h-4 w-4 text-indigo-400" />
                24-Hour Traffic & Instance Demand
              </h3>
              <p className="text-xs text-slate-400">
                Requests per second across 24 hours ({costComparison.selectedVmTierName})
              </p>
            </div>
            <button
              onClick={() => onNavigate("auto-scaling")}
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
            >
              Open Simulator →
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={scalingSimulation.hourlyData}>
                <defs>
                  <linearGradient id="overviewTrafficGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="hourLabel" stroke="#64748b" fontSize={11} interval={3} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="trafficRps"
                  name="Traffic (req/s)"
                  stroke="#818cf8"
                  fill="url(#overviewTrafficGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-base font-semibold text-white">
                <Cpu className="h-4 w-4 text-purple-400" />
                Monthly Cost Snapshot (5 Models)
              </h3>
              <p className="text-xs text-slate-400">
                Includes Compute + Storage ({workload.storageGb} GB) + Transfer (
                {workload.dataTransferOutGb} GB)
              </p>
            </div>
            <button
              onClick={() => onNavigate("cost-comparison")}
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
            >
              Full Breakdown →
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickFormatter={(v) => formatCompactInr(Number(v))}
                />
                <Tooltip
                  formatter={(value) => formatInr(Number(value))}
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="total" name="Total Monthly Cost" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

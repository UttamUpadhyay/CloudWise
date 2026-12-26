"use client";

import React, { useMemo, useState } from "react";
import { Activity, AlertTriangle, Clock, Cpu, IndianRupee, TrendingDown } from "lucide-react";
import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  Bar,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { IAAS_VM_TIERS, SYSTEM_PARAMETERS, type VmTierId } from "@/config/cloudConfig";
import { formatInr } from "@/lib/formatters";
import { simulateAutoScaling } from "@/lib/scalingEngine";
import type { ScalingSimulationResult } from "@/types/cloudwise";

interface ScalingSimulatorViewProps {
  hourlyTrafficRps: number[];
  defaultSimulation: ScalingSimulationResult;
  onUpdateTraffic: (nextTraffic: number[]) => void;
}

export default function ScalingSimulatorView({
  hourlyTrafficRps,
  defaultSimulation,
  onUpdateTraffic,
}: ScalingSimulatorViewProps) {
  const [selectedTier, setSelectedTier] = useState<VmTierId | "auto">("auto");

  const simulation = useMemo(() => {
    if (selectedTier === "auto") {
      return defaultSimulation;
    }
    return simulateAutoScaling(hourlyTrafficRps, selectedTier);
  }, [selectedTier, defaultSimulation, hourlyTrafficRps]);

  const handleQuickSpike = (hour: number, rps: number) => {
    const next = [...hourlyTrafficRps];
    next[hour] = Math.max(0, rps);
    onUpdateTraffic(next);
  };

  return (
    <div className="space-y-6">
      {/* Header & VM Tier Switcher */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-[#0d152b] p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">24-Hour Auto-Scaling Simulator</h2>
          <p className="text-xs text-slate-400">
            Target Utilization: {SYSTEM_PARAMETERS.TARGET_UTILIZATION * 100}% · Min Instances:{" "}
            {SYSTEM_PARAMETERS.MIN_INSTANCES} · Scale-Up Delay:{" "}
            {SYSTEM_PARAMETERS.SCALE_UP_DELAY_HOURS} hour
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">Simulate VM Tier:</span>
          {(["auto", "small", "medium", "large"] as const).map((tierKey) => (
            <button
              key={tierKey}
              onClick={() => setSelectedTier(tierKey)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                selectedTier === tierKey
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-700 bg-[#090f20] text-slate-300 hover:border-indigo-500/50"
              }`}
            >
              {tierKey === "auto"
                ? `Auto (${defaultSimulation.vmTierName.replace("IaaS VM ", "")})`
                : IAAS_VM_TIERS[tierKey].name.replace("IaaS VM ", "")}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Over-Provisioning Waste</span>
            <TrendingDown className="h-4 w-4 text-purple-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-purple-300">
            {simulation.overProvisioningWastePct}%
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            {simulation.totalAvailableInstanceHours} elastic vs {simulation.totalFixedInstanceHours}{" "}
            fixed instance-hrs/day
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Monthly Money Saved</span>
            <IndianRupee className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-400">
            {formatInr(simulation.monthlyMoneySavedInr)}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Elastic {formatInr(simulation.monthlyElasticCostInr)} vs Fixed{" "}
            {formatInr(simulation.monthlyFixedCostInr)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>SLA Breach Hours</span>
            <AlertTriangle
              className={`h-4 w-4 ${
                simulation.slaBreachCount > 0 ? "text-amber-400" : "text-emerald-400"
              }`}
            />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {simulation.slaBreachCount} / 24 hrs
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            {simulation.slaBreachCount > 0
              ? `Hours: ${simulation.slaBreachHours.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")}`
              : "No SLA breaches detected"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Fixed Peak Provisioning</span>
            <Cpu className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {simulation.fixedPeakInstances} instances
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Effective capacity: {simulation.effectiveCapacityPerInstanceRps} req/s per instance
          </p>
        </div>
      </div>

      {/* Main Chart: Required vs Available vs Fixed Peak */}
      <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-5">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-white">
              <Activity className="h-4 w-4 text-indigo-400" />
              Instances Required vs Available (with 1-Hour Scale-Up Delay) vs Fixed Peak
            </h3>
            <p className="text-xs text-slate-400">
              When Required exceeds Available, a 1-hour scale-up delay causes an SLA breach until the next hour.
            </p>
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={simulation.hourlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="hourLabel" stroke="#64748b" fontSize={11} interval={1} />
              <YAxis yAxisId="left" stroke="#64748b" fontSize={11} allowDecimals={false} />
              <YAxis yAxisId="right" orientation="right" stroke="#475569" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "10px",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar
                yAxisId="right"
                dataKey="trafficRps"
                name="Traffic (req/s)"
                fill="rgba(99, 102, 241, 0.18)"
                radius={[4, 4, 0, 0]}
              />
              <Line
                yAxisId="left"
                type="stepAfter"
                dataKey="fixedPeakInstances"
                name="Fixed Peak Instances"
                stroke="#f59e0b"
                strokeDasharray="5 5"
                strokeWidth={2}
                dot={false}
              />
              <Line
                yAxisId="left"
                type="stepAfter"
                dataKey="requiredInstances"
                name="Required Instances"
                stroke="#38bdf8"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
              <Line
                yAxisId="left"
                type="stepAfter"
                dataKey="availableInstances"
                name="Available Instances (1h Delay)"
                stroke="#10b981"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Interactive Traffic Tweaker + SLA Breach Table */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-5">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
            <Clock className="h-4 w-4 text-amber-400" />
            Scale-Up Delay & SLA Breach Breakdown
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Formula: <code className="text-indigo-300">instances = max(1, ceil(RPS / (capacity × 0.70)))</code>.
            A newly required instance serves traffic only from <code className="text-indigo-300">hour + 1</code>.
          </p>
          <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#090f20] text-slate-400">
                <tr>
                  <th className="px-3 py-2">Hour</th>
                  <th className="px-3 py-2">Traffic</th>
                  <th className="px-3 py-2">Req</th>
                  <th className="px-3 py-2">Avail</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {simulation.hourlyData.map((row) => (
                  <tr
                    key={row.hour}
                    className={row.slaBreach ? "bg-amber-500/10" : "bg-transparent"}
                  >
                    <td className="px-3 py-1.5 font-mono text-slate-300">{row.hourLabel}</td>
                    <td className="px-3 py-1.5">{row.trafficRps} req/s</td>
                    <td className="px-3 py-1.5 font-semibold text-sky-300">
                      {row.requiredInstances}
                    </td>
                    <td className="px-3 py-1.5 font-semibold text-emerald-300">
                      {row.availableInstances}
                    </td>
                    <td className="px-3 py-1.5">
                      {row.slaBreach ? (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                          SLA BREACH ({row.unservedRps} req/s over)
                        </span>
                      ) : (
                        <span className="text-emerald-400">Healthy</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-5">
          <h3 className="mb-2 text-sm font-semibold text-white">
            Live Traffic Curve Adjuster (Updates Simulator & Costs)
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Tweak any hour&apos;s RPS below to observe scale-up delay and SLA breaches in real time.
          </p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {hourlyTrafficRps.map((rps, hour) => (
              <div key={hour} className="rounded-lg border border-slate-800 bg-[#090f20] p-2">
                <label className="block text-[10px] text-slate-400">
                  {String(hour).padStart(2, "0")}:00
                </label>
                <input
                  type="number"
                  min={0}
                  value={rps}
                  onChange={(e) => handleQuickSpike(hour, Number(e.target.value))}
                  className="mt-1 w-full rounded bg-slate-900 px-1.5 py-1 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

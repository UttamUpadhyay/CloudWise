"use client";

import React, { useState } from "react";
import { GitCompare } from "lucide-react";
import { formatInr } from "@/lib/formatters";
import type { SavedScenarioRecord } from "@/types/cloudwise";

interface CompareScenariosViewProps {
  scenarios: SavedScenarioRecord[];
}

export default function CompareScenariosView({ scenarios }: CompareScenariosViewProps) {
  const [leftId, setLeftId] = useState<string>(scenarios[0]?.id ?? "");
  const [rightId, setRightId] = useState<string>(scenarios[1]?.id ?? scenarios[0]?.id ?? "");

  const left = scenarios.find((s) => s.id === leftId) ?? scenarios[0];
  const right = scenarios.find((s) => s.id === rightId) ?? scenarios[1] ?? scenarios[0];

  if (scenarios.length < 2) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-8 text-center">
        <GitCompare className="mx-auto h-10 w-10 text-indigo-400" />
        <h2 className="mt-3 text-lg font-semibold text-white">Compare Saved Scenarios</h2>
        <p className="mt-1 text-xs text-slate-400">
          Save at least two scenarios in the <span className="text-indigo-300">Saved Scenarios</span> tab
          to compare them side by side.
        </p>
      </div>
    );
  }

  const getCheapestOption = (s: SavedScenarioRecord) =>
    s.cost_breakdown.options.find((o) => o.id === s.cost_breakdown.cheapestOptionId) ??
    s.cost_breakdown.options[0];

  const leftCheapest = getCheapestOption(left);
  const rightCheapest = getCheapestOption(right);

  const rows = [
    {
      label: "Users / Workload Size",
      a: `${left.workload_inputs.users.toLocaleString()} users (${left.cost_breakdown.peakRps} req/s peak)`,
      b: `${right.workload_inputs.users.toLocaleString()} users (${right.cost_breakdown.peakRps} req/s peak)`,
    },
    {
      label: "Recommended Service Model",
      a: left.recommendation.serviceModel,
      b: right.recommendation.serviceModel,
    },
    {
      label: "Deployment Model",
      a: left.recommendation.deploymentModel,
      b: right.recommendation.deploymentModel,
    },
    {
      label: "Cheapest Option",
      a: left.cost_breakdown.cheapestOptionLabel,
      b: right.cost_breakdown.cheapestOptionLabel,
    },
    {
      label: "Monthly Compute Cost (Cheapest)",
      a: formatInr(leftCheapest.computeCostInr),
      b: formatInr(rightCheapest.computeCostInr),
    },
    {
      label: "Monthly Storage Cost",
      a: formatInr(left.cost_breakdown.storageCostInr),
      b: formatInr(right.cost_breakdown.storageCostInr),
    },
    {
      label: "Monthly Transfer Cost",
      a: formatInr(left.cost_breakdown.transferCostInr),
      b: formatInr(right.cost_breakdown.transferCostInr),
    },
    {
      label: "Total Monthly Cost (Cheapest)",
      a: formatInr(leftCheapest.totalMonthlyCostInr),
      b: formatInr(rightCheapest.totalMonthlyCostInr),
    },
    {
      label: "Scaling Efficiency (Waste Avoided)",
      a: `${left.scaling_results.overProvisioningWastePct}% (${left.scaling_results.slaBreachCount} SLA breaches)`,
      b: `${right.scaling_results.overProvisioningWastePct}% (${right.scaling_results.slaBreachCount} SLA breaches)`,
    },
    {
      label: "Potential Monthly Savings (Elastic vs Fixed)",
      a: formatInr(left.scaling_results.monthlyMoneySavedInr),
      b: formatInr(right.scaling_results.monthlyMoneySavedInr),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <GitCompare className="h-5 w-5 text-indigo-400" />
          Side-by-Side Scenario Comparison
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs text-slate-400">Scenario A</label>
            <select
              value={left.id}
              onChange={(e) => setLeftId(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#090f20] px-3.5 py-2.5 text-sm text-white"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.scenario_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-slate-400">Scenario B</label>
            <select
              value={right.id}
              onChange={(e) => setRightId(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#090f20] px-3.5 py-2.5 text-sm text-white"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.scenario_name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#0d152b]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-[#090f20] text-xs uppercase text-slate-400">
            <tr>
              <th className="px-5 py-3.5">Metric</th>
              <th className="px-5 py-3.5 text-indigo-300">{left.scenario_name}</th>
              <th className="px-5 py-3.5 text-purple-300">{right.scenario_name}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {rows.map((r) => (
              <tr key={r.label} className="hover:bg-slate-900/40">
                <td className="px-5 py-3 text-xs font-medium text-slate-400">{r.label}</td>
                <td className="px-5 py-3 font-medium text-white">{r.a}</td>
                <td className="px-5 py-3 font-medium text-white">{r.b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

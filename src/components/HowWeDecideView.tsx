"use client";

import React from "react";
import { BookCheck, Cpu, Sliders } from "lucide-react";
import { IAAS_VM_TIERS, RATE_CARD, SYSTEM_PARAMETERS } from "@/config/cloudConfig";
import { DECISION_RULES } from "@/lib/recommendationEngine";

export default function HowWeDecideView() {
  const serviceRules = DECISION_RULES.filter((r) => r.category === "Service Model");
  const deploymentRules = DECISION_RULES.filter((r) => r.category === "Deployment Model");

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold text-white">
          <BookCheck className="h-5 w-5 text-indigo-400" />
          How We Decide: Transparent Rules & System Parameters
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Every recommendation and cost calculation in CloudWise is deterministic and governed by
          the central configuration file{" "}
          <code className="text-indigo-300">src/config/cloudConfig.ts</code>.
        </p>
      </div>

      {/* System Parameters & Rate Card */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-5">
          <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-white">
            <Sliders className="h-4 w-4 text-purple-400" />
            Official ABES Cloud System Parameters
          </h3>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between rounded-xl bg-[#090f20] px-4 py-2.5">
              <span className="text-slate-300">Target Utilization</span>
              <span className="font-mono font-semibold text-indigo-300">
                {SYSTEM_PARAMETERS.TARGET_UTILIZATION * 100}% per instance
              </span>
            </div>
            <div className="flex justify-between rounded-xl bg-[#090f20] px-4 py-2.5">
              <span className="text-slate-300">Minimum Instances</span>
              <span className="font-mono font-semibold text-indigo-300">
                {SYSTEM_PARAMETERS.MIN_INSTANCES} at every hour
              </span>
            </div>
            <div className="flex justify-between rounded-xl bg-[#090f20] px-4 py-2.5">
              <span className="text-slate-300">Scale-Up Delay</span>
              <span className="font-mono font-semibold text-indigo-300">
                {SYSTEM_PARAMETERS.SCALE_UP_DELAY_HOURS} hour (active next hour)
              </span>
            </div>
            <div className="flex justify-between rounded-xl bg-[#090f20] px-4 py-2.5">
              <span className="text-slate-300">Billing Month</span>
              <span className="font-mono font-semibold text-indigo-300">
                {SYSTEM_PARAMETERS.HOURS_PER_MONTH} hours (30 days)
              </span>
            </div>
          </div>
          <div className="mt-4 rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-3 text-xs text-indigo-200">
            <strong>Instance Formula:</strong>{" "}
            <code>
              instancesNeeded = max(1, ceil(requestsPerSecond / (instanceCapacity × 0.70)))
            </code>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-5">
          <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-white">
            <Cpu className="h-4 w-4 text-emerald-400" />
            Official ABES Cloud Rate Card (Fictional)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2">Option</th>
                  <th className="py-2">Price</th>
                  <th className="py-2">Capacity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {Object.values(IAAS_VM_TIERS).map((vm) => (
                  <tr key={vm.id}>
                    <td className="py-2 font-medium">
                      {vm.name} ({vm.vcpu} vCPU, {vm.ramGb} GB)
                    </td>
                    <td className="py-2 font-mono">₹{vm.hourlyRateInr}/hr</td>
                    <td className="py-2 font-mono">{vm.capacityRps} req/s</td>
                  </tr>
                ))}
                <tr>
                  <td className="py-2 font-medium">Reserved IaaS</td>
                  <td className="py-2 font-mono">40% off (720 hrs)</td>
                  <td className="py-2 font-mono">Same as VM</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium">PaaS App Instance</td>
                  <td className="py-2 font-mono">₹{RATE_CARD.PAAS.hourlyRateInr}/hr</td>
                  <td className="py-2 font-mono">{RATE_CARD.PAAS.capacityRps} req/s</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium">SaaS Subscription</td>
                  <td className="py-2 font-mono">₹{RATE_CARD.SAAS.monthlyPerUserInr}/user/mo</td>
                  <td className="py-2 font-mono">Unlimited</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium">On-Premise Server</td>
                  <td className="py-2 font-mono">₹2,40,000 / 36 mo + ₹3,000/mo</td>
                  <td className="py-2 font-mono">{RATE_CARD.ON_PREMISE.capacityRps} req/s</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium">Storage & Transfer Out</td>
                  <td className="py-2 font-mono">
                    ₹{RATE_CARD.STORAGE_PER_GB_MONTH_INR}/GB-mo · ₹
                    {RATE_CARD.DATA_TRANSFER_OUT_PER_GB_INR}/GB out
                  </td>
                  <td className="py-2 font-mono">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Decision Rules */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-5">
          <h3 className="mb-4 text-base font-semibold text-indigo-300">
            Service Model Rules (IaaS / PaaS / SaaS)
          </h3>
          <div className="space-y-3">
            {serviceRules.map((rule) => (
              <div key={rule.id} className="rounded-xl border border-slate-800 bg-[#090f20] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-indigo-400">{rule.id}</span>
                  <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium text-indigo-200">
                    {rule.outcome}
                  </span>
                </div>
                <p className="mt-2 text-xs font-medium text-white">IF {rule.condition}</p>
                <p className="mt-1 text-xs text-slate-400">{rule.rationale}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-5">
          <h3 className="mb-4 text-base font-semibold text-purple-300">
            Deployment Model Rules (Public / Private / Hybrid / Community)
          </h3>
          <div className="space-y-3">
            {deploymentRules.map((rule) => (
              <div key={rule.id} className="rounded-xl border border-slate-800 bg-[#090f20] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-purple-400">{rule.id}</span>
                  <span className="rounded-full bg-purple-500/15 px-2.5 py-0.5 text-xs font-medium text-purple-200">
                    {rule.outcome}
                  </span>
                </div>
                <p className="mt-2 text-xs font-medium text-white">IF {rule.condition}</p>
                <p className="mt-1 text-xs text-slate-400">{rule.rationale}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Cloud, Globe, Server, Sparkles } from "lucide-react";
import type { NavSectionId } from "@/components/OverviewSection";
import type { RecommendationResult, WorkloadInput } from "@/types/cloudwise";

interface RecommendationViewProps {
  workload: WorkloadInput;
  recommendation: RecommendationResult;
  onNavigate: (section: NavSectionId) => void;
}

export default function RecommendationView({
  workload,
  recommendation,
  onNavigate,
}: RecommendationViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Cloud Architecture Recommendation</h2>
          <p className="text-xs text-slate-400">
            Rule-based decision for <span className="text-indigo-300">{workload.applicationName}</span>{" "}
            (Rules triggered: {recommendation.triggeredRuleIds.join(", ")})
          </p>
        </div>
        <button
          onClick={() => onNavigate("how-we-decide")}
          className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/20"
        >
          View All Decision Rules →
        </button>
      </div>

      {/* Primary Recommendation Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-[#0f1a38] to-[#0d152b] p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              Recommended Service Model
            </span>
            <Server className="h-5 w-5 text-indigo-400" />
          </div>
          <div className="mt-3 text-3xl font-bold text-white">
            {recommendation.serviceModel}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            {recommendation.serviceReason}
          </p>
        </div>

        <div className="rounded-2xl border border-purple-500/30 bg-gradient-to-br from-[#191338] to-[#0d152b] p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-400">
              Recommended Deployment Model
            </span>
            <Globe className="h-5 w-5 text-purple-400" />
          </div>
          <div className="mt-3 text-3xl font-bold text-white">
            {recommendation.deploymentModel}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            {recommendation.deploymentReason}
          </p>
        </div>
      </div>

      {/* Advantages & Limitations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-6">
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Key Advantages of {recommendation.serviceModel}
          </h3>
          <ul className="space-y-2.5 text-sm text-slate-300">
            {recommendation.advantages.map((adv, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>{adv}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-6">
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-amber-400">
            <AlertTriangle className="h-4 w-4" />
            Limitations & Trade-offs
          </h3>
          <ul className="space-y-2.5 text-sm text-slate-300">
            {recommendation.limitations.map((lim, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                <span>{lim}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Alternative Option */}
      <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-slate-800 p-2.5 text-indigo-400">
            <Cloud className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-white">
                Alternative Recommendation: {recommendation.alternativeServiceModel}
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-300">
                <Sparkles className="h-3 w-3 text-indigo-400" />
                Runner-up
              </span>
            </div>
            <p className="mt-1.5 text-sm text-slate-300">
              {recommendation.alternativeReason}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

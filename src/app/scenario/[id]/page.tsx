"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Cloud, Download, Loader2, AlertCircle } from "lucide-react";
import CostComparisonView from "@/components/CostComparisonView";
import RecommendationView from "@/components/RecommendationView";
import ScalingSimulatorView from "@/components/ScalingSimulatorView";
import { exportAnalysisToPdf } from "@/lib/pdfReport";
import type { SavedScenarioRecord } from "@/types/cloudwise";

export default function SharedScenarioPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [scenario, setScenario] = useState<SavedScenarioRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/scenarios/${id}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || data.message || "Scenario not found.");
          return;
        }
        setScenario(data.scenario);
      } catch {
        setError("Failed to load scenario from server.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060b19] text-slate-300">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-400" />
        Loading shared scenario...
      </div>
    );
  }

  if (error || !scenario) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#060b19] p-6 text-center">
        <AlertCircle className="h-10 w-10 text-amber-400" />
        <h1 className="mt-3 text-xl font-bold text-white">Scenario Unavailable</h1>
        <p className="mt-1 text-sm text-slate-400">{error || "Invalid or missing scenario ID."}</p>
        <Link
          href="/"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          <ArrowLeft className="h-4 w-4" /> Back to CloudWise Dashboard
        </Link>
      </div>
    );
  }

  const analysis = {
    workload: scenario.workload_inputs,
    recommendation: scenario.recommendation,
    costComparison: scenario.cost_breakdown,
    scalingSimulation: scenario.scaling_results,
  };

  return (
    <div className="min-h-screen bg-[#060b19] text-slate-100">
      <header className="border-b border-slate-800 bg-[#080e1f] px-6 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Cloud className="h-6 w-6 text-indigo-400" />
            <div>
              <h1 className="text-lg font-bold text-white">{scenario.scenario_name}</h1>
              <p className="text-xs text-slate-400">
                Shared CloudWise Scenario · Saved {new Date(scenario.created_at).toLocaleString("en-IN")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => exportAnalysisToPdf(analysis, scenario.scenario_name)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0d152b] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-indigo-500/50"
            >
              <Download className="h-3.5 w-3.5 text-indigo-400" /> Export PDF
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Open Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 p-6">
        <RecommendationView
          workload={scenario.workload_inputs}
          recommendation={scenario.recommendation}
          onNavigate={() => {}}
        />
        <CostComparisonView costComparison={scenario.cost_breakdown} />
        <ScalingSimulatorView
          hourlyTrafficRps={scenario.workload_inputs.hourlyTrafficRps}
          defaultSimulation={scenario.scaling_results}
          onUpdateTraffic={() => {}}
        />
      </main>
    </div>
  );
}

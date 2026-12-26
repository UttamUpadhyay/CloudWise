"use client";

import React, { useEffect, useState } from "react";
import {
  BookmarkPlus,
  Check,
  Copy,
  Database,
  ExternalLink,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { formatInr } from "@/lib/formatters";
import type { SavedScenarioRecord, WorkloadInput } from "@/types/cloudwise";

interface SavedScenariosViewProps {
  currentWorkload: WorkloadInput;
  onLoadScenario: (scenario: SavedScenarioRecord) => void;
  scenarios: SavedScenarioRecord[];
  setScenarios: React.Dispatch<React.SetStateAction<SavedScenarioRecord[]>>;
}

export default function SavedScenariosView({
  currentWorkload,
  onLoadScenario,
  scenarios,
  setScenarios,
}: SavedScenariosViewProps) {
  const [scenarioName, setScenarioName] = useState(currentWorkload.applicationName);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchScenarios = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/scenarios");
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || data.error || "Failed to load scenarios.");
        return;
      }
      setScenarios(data.scenarios || []);
    } catch {
      setError("Network error while fetching scenarios.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScenarios();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scenarioName.trim() || scenarioName.trim().length < 2) {
      setError("Please enter a scenario name (at least 2 characters).");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenario_name: scenarioName.trim(),
          workload_inputs: currentWorkload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || data.error || "Failed to save scenario.");
        return;
      }
      setScenarios((prev) => [data.scenario, ...prev]);
      setScenarioName("");
    } catch {
      setError("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.message || data.error || "Failed to delete scenario.");
        return;
      }
      setScenarios((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError("Network error while deleting scenario.");
    }
  };

  const copyShareUrl = (id: string) => {
    const url = `${window.location.origin}/scenario/${id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Save Current Scenario */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-indigo-500/30 bg-[#0d152b] p-5"
      >
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <BookmarkPlus className="h-5 w-5 text-indigo-400" />
          Save Current Workload to Supabase PostgreSQL
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Persists workload inputs, recommendation, cost breakdown, and scaling simulation with a shareable{" "}
          <code className="text-indigo-300">/scenario/&#123;id&#125;</code> URL.
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={scenarioName}
            onChange={(e) => setScenarioName(e.target.value)}
            placeholder="Enter scenario name (e.g., ABES ERP v1)"
            className="flex-1 rounded-xl border border-slate-700 bg-[#090f20] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <BookmarkPlus className="h-4 w-4" />}
            {saving ? "Saving..." : "Save Scenario"}
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
          {error}
        </div>
      )}

      {/* List Saved Scenarios */}
      <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-semibold text-white">
            <Database className="h-4 w-4 text-purple-400" />
            Saved Cloud Scenarios ({scenarios.length})
          </h3>
          <button
            onClick={fetchScenarios}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090f20] px-3 py-1.5 text-xs text-slate-300 hover:border-indigo-500/50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {loading && scenarios.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-sm text-slate-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading scenarios from Supabase...
          </div>
        ) : scenarios.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 py-10 text-center text-xs text-slate-400">
            No saved scenarios found yet. Save your first scenario above!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {scenarios.map((s) => {
              const cheapest = s.cost_breakdown.options.find(
                (o) => o.id === s.cost_breakdown.cheapestOptionId
              );
              return (
                <div
                  key={s.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#090f20] p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-base font-semibold text-white">{s.scenario_name}</h4>
                        <p className="text-[11px] text-slate-400">
                          {new Date(s.created_at).toLocaleString("en-IN")}
                        </p>
                      </div>
                      <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
                        {s.recommendation.serviceModel} · {s.recommendation.deploymentModel}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                      <div className="rounded-lg bg-[#0d152b] p-2">
                        <div className="text-[10px] text-slate-400">Users</div>
                        <div className="font-semibold text-white">
                          {s.workload_inputs.users.toLocaleString()}
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#0d152b] p-2">
                        <div className="text-[10px] text-slate-400">Cheapest/mo</div>
                        <div className="font-semibold text-emerald-400">
                          {formatInr(cheapest?.totalMonthlyCostInr ?? 0)}
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#0d152b] p-2">
                        <div className="text-[10px] text-slate-400">Peak RPS</div>
                        <div className="font-semibold text-white">
                          {s.cost_breakdown.peakRps}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">
                    <button
                      onClick={() => onLoadScenario(s)}
                      className="rounded-lg bg-indigo-600/90 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                    >
                      Load in Workspace
                    </button>
                    <a
                      href={`/scenario/${s.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:border-indigo-500/50"
                    >
                      Open URL <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      onClick={() => copyShareUrl(s.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:border-indigo-500/50"
                    >
                      {copiedId === s.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Copy Link
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => handleDelete(s.id)}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10"
                      title="Delete scenario"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Sparkles, Wand2 } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TRAFFIC_TEMPLATES, WORKLOAD_TYPE_LABELS } from "@/lib/templates";
import { validateWorkloadInput } from "@/lib/validation";
import type { TrafficTemplateId, WorkloadInput, WorkloadType } from "@/types/cloudwise";

interface WorkloadFormProps {
  initialWorkload: WorkloadInput;
  onApplyWorkload: (workload: WorkloadInput) => Promise<void>;
  isAnalyzing: boolean;
}

export default function WorkloadForm({
  initialWorkload,
  onApplyWorkload,
  isAnalyzing,
}: WorkloadFormProps) {
  const [formState, setFormState] = useState<WorkloadInput>(initialWorkload);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const handleTemplateSelect = (templateId: TrafficTemplateId) => {
    const tpl = TRAFFIC_TEMPLATES[templateId];
    setFormState((prev) => ({
      ...prev,
      templateId,
      workloadType: tpl.defaultWorkloadType,
      users: tpl.defaultUsers,
      storageGb: tpl.defaultStorageGb,
      dataTransferOutGb: tpl.defaultDataTransferOutGb,
      osControlRequired: tpl.defaultOsControlRequired,
      dataMustStayOnCampus: tpl.defaultDataMustStayOnCampus,
      hourlyTrafficRps: [...tpl.hourlyTrafficRps],
    }));
    setErrors({});
    setSubmitSuccess(false);
  };

  const handleHourChange = (hour: number, rawValue: string) => {
    const parsed = rawValue === "" ? 0 : Number(rawValue);
    setFormState((prev) => {
      const nextTraffic = [...prev.hourlyTrafficRps];
      nextTraffic[hour] = Number.isNaN(parsed) ? 0 : parsed;
      return { ...prev, hourlyTrafficRps: nextTraffic, templateId: "custom" };
    });
    setSubmitSuccess(false);
  };

  const handleAiAssist = async () => {
    if (!aiPrompt.trim() || aiPrompt.trim().length < 5) {
      setAiMessage("Please enter at least 5 characters describing your workload.");
      return;
    }
    setAiLoading(true);
    setAiMessage(null);
    try {
      const res = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiMessage(data.error || "Could not parse workload description.");
        return;
      }
      setFormState(data.workload);
      setErrors({});
      setAiMessage(
        `Form populated (${data.source === "huggingface" ? "Hugging Face AI" : "Smart NLP Parser"}). Review values and click "Run Full Analysis".`
      );
    } catch {
      setAiMessage("Network error while parsing workload.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitSuccess(false);
    const validation = validateWorkloadInput(formState);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    await onApplyWorkload(formState);
    setSubmitSuccess(true);
  };

  const chartData = formState.hourlyTrafficRps.map((rps, hour) => ({
    hourLabel: `${String(hour).padStart(2, "0")}:00`,
    rps,
  }));

  return (
    <div className="space-y-6">
      {/* AI Workload Assistant (Bonus D) */}
      <div className="rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#13173a] to-[#1a1336] p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-white">
              <Wand2 className="h-4 w-4 text-purple-400" />
              AI Workload Assistant (Optional)
            </h3>
            <p className="text-xs text-slate-300">
              Describe your workload in plain English to auto-fill the form, or configure manually below.
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder='e.g., "I want to deploy a college ERP application for 2,000 students with 300 GB storage on campus"'
            className="flex-1 rounded-xl border border-slate-700 bg-[#090f20] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-purple-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAiAssist}
            disabled={aiLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-500 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {aiLoading ? "Parsing..." : "Auto-Fill Form"}
          </button>
        </div>
        {aiMessage && <p className="mt-2 text-xs text-purple-200">{aiMessage}</p>}
      </div>

      {/* Main Workload Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-6">
          <h3 className="text-lg font-semibold text-white">1. Workload Profile</h3>
          <p className="mb-5 text-xs text-slate-400">
            Select a traffic template or enter custom requirements. All inputs are validated on both client and server.
          </p>

          {/* Template Selector */}
          <div className="mb-6">
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-400">
              Traffic Templates
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {(Object.keys(TRAFFIC_TEMPLATES) as TrafficTemplateId[]).map((tplId) => {
                const tpl = TRAFFIC_TEMPLATES[tplId];
                const active = formState.templateId === tplId;
                return (
                  <button
                    key={tplId}
                    type="button"
                    onClick={() => handleTemplateSelect(tplId)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-indigo-500 bg-indigo-500/15 text-white"
                        : "border-slate-800 bg-[#090f20] text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <div className="text-sm font-semibold">{tpl.name}</div>
                    <div className="mt-1 line-clamp-2 text-[11px] text-slate-400">
                      {tpl.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Core Inputs */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Application / Workload Name *
              </label>
              <input
                type="text"
                value={formState.applicationName}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, applicationName: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-700 bg-[#090f20] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
              {errors.applicationName && (
                <p className="mt-1 text-xs text-rose-400">{errors.applicationName}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Number of Users *
              </label>
              <input
                type="number"
                min={0}
                value={formState.users}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, users: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-700 bg-[#090f20] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
              {errors.users && <p className="mt-1 text-xs text-rose-400">{errors.users}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Workload Type *
              </label>
              <select
                value={formState.workloadType}
                onChange={(e) =>
                  setFormState((p) => ({
                    ...p,
                    workloadType: e.target.value as WorkloadType,
                  }))
                }
                className="w-full rounded-xl border border-slate-700 bg-[#090f20] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                {(Object.keys(WORKLOAD_TYPE_LABELS) as WorkloadType[]).map((wt) => (
                  <option key={wt} value={wt}>
                    {WORKLOAD_TYPE_LABELS[wt]}
                  </option>
                ))}
              </select>
              {errors.workloadType && (
                <p className="mt-1 text-xs text-rose-400">{errors.workloadType}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Storage Requirement (GB) *
              </label>
              <input
                type="number"
                min={0}
                value={formState.storageGb}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, storageGb: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-700 bg-[#090f20] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
              {errors.storageGb && (
                <p className="mt-1 text-xs text-rose-400">{errors.storageGb}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Monthly Data Transfer Out (GB) *
              </label>
              <input
                type="number"
                min={0}
                value={formState.dataTransferOutGb}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, dataTransferOutGb: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-700 bg-[#090f20] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
              {errors.dataTransferOutGb && (
                <p className="mt-1 text-xs text-rose-400">{errors.dataTransferOutGb}</p>
              )}
            </div>
          </div>

          {/* Governance & Control Flags */}
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-[#090f20] p-4 transition hover:border-slate-700">
              <input
                type="checkbox"
                checked={formState.osControlRequired}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, osControlRequired: e.target.checked }))
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-600 text-indigo-600"
              />
              <div>
                <div className="text-sm font-medium text-white">OS-Level Control Required</div>
                <div className="text-xs text-slate-400">
                  Needs root access, custom kernel packages, or VM-level firewall configuration.
                </div>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-[#090f20] p-4 transition hover:border-slate-700">
              <input
                type="checkbox"
                checked={formState.dataMustStayOnCampus}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, dataMustStayOnCampus: e.target.checked }))
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-600 text-indigo-600"
              />
              <div>
                <div className="text-sm font-medium text-white">Data Must Remain On Campus</div>
                <div className="text-xs text-slate-400">
                  Student/institutional records cannot be stored on external public cloud servers.
                </div>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-[#090f20] p-4 transition hover:border-slate-700">
              <input
                type="checkbox"
                checked={Boolean(formState.sharedByRelatedOrgs)}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, sharedByRelatedOrgs: e.target.checked }))
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-600 text-indigo-600"
              />
              <div>
                <div className="text-sm font-medium text-white">
                  Shared Across Related Organizations
                </div>
                <div className="text-xs text-slate-400">
                  Multiple partner colleges or consortium members share this infrastructure.
                </div>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-[#090f20] p-4 transition hover:border-slate-700">
              <input
                type="checkbox"
                checked={Boolean(formState.wantsReadyToUseSaas)}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, wantsReadyToUseSaas: e.target.checked }))
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-600 text-indigo-600"
              />
              <div>
                <div className="text-sm font-medium text-white">
                  Prefer Ready-to-Use Software (SaaS)
                </div>
                <div className="text-xs text-slate-400">
                  Minimal infrastructure management; pay per user subscription.
                </div>
              </div>
            </label>
          </div>
        </div>

        {/* 24-Hour Traffic Curve Editor */}
        <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-6">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">
                2. 24-Hour Traffic Curve (Requests / Second)
              </h3>
              <p className="text-xs text-slate-400">
                Edit any hour (00:00 to 23:00). Peak:{" "}
                <span className="font-semibold text-indigo-300">
                  {Math.max(...formState.hourlyTrafficRps, 0)} req/s
                </span>
              </p>
            </div>
          </div>

          {errors.hourlyTrafficRps && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {errors.hourlyTrafficRps}
            </div>
          )}

          <div className="mb-5 h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="formTrafficGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="hourLabel" stroke="#64748b" fontSize={11} interval={2} />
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
                  dataKey="rps"
                  name="Traffic (req/s)"
                  stroke="#a78bfa"
                  fill="url(#formTrafficGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
            {formState.hourlyTrafficRps.map((rps, hour) => (
              <div
                key={hour}
                className="rounded-xl border border-slate-800 bg-[#090f20] p-2"
              >
                <label className="block text-[10px] font-medium text-slate-400">
                  {String(hour).padStart(2, "0")}:00
                </label>
                <input
                  type="number"
                  min={0}
                  value={rps}
                  onChange={(e) => handleHourChange(hour, e.target.value)}
                  className="mt-1 w-full rounded bg-slate-900 px-1.5 py-1 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Submit Bar */}
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0d152b] p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            {submitSuccess ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <span className="text-emerald-300">
                  Analysis updated via POST /api/estimate! Explore Recommendation, Cost, or Scaling tabs.
                </span>
              </>
            ) : (
              <span>
                Clicking Analyze sends this workload to <code className="text-indigo-300">POST /api/estimate</code>.
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={isAnalyzing}
            className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:from-indigo-500 hover:to-purple-500 disabled:opacity-60"
          >
            {isAnalyzing ? "Running Engine..." : "Run Full Analysis"}
          </button>
        </div>
      </form>
    </div>
  );
}

"use client";

import React from "react";
import { Code2, FileText, Server } from "lucide-react";

export default function DocumentationView() {
  const endpoints = [
    {
      method: "GET",
      path: "/health",
      desc: "Returns service status, student roll number, problem number (2), and current Git commit hash.",
      sample: `{ "status": "ok", "roll_no": "YOUR_ROLL_NUMBER", "problem": 2, "commit": "a1b2c3d" }`,
    },
    {
      method: "POST",
      path: "/api/estimate",
      desc: "Validates workload JSON and returns recommendation, 5-option cost breakdown, mixed plan, break-even analysis, and 24-hour scaling simulation.",
      sample: `{ "applicationName": "ERP", "users": 2000, "workloadType": "erp_portal", "storageGb": 200, "dataTransferOutGb": 150, "osControlRequired": false, "dataMustStayOnCampus": true, "hourlyTrafficRps": [10, ...] }`,
    },
    {
      method: "GET / POST",
      path: "/api/scenarios",
      desc: "Lists all saved scenarios or persists a new scenario into Supabase PostgreSQL.",
      sample: `{ "scenario_name": "Campus ERP v1", "workload_inputs": { ... } }`,
    },
    {
      method: "GET / DELETE",
      path: "/api/scenarios/[id]",
      desc: "Fetches or deletes a specific saved scenario by UUID (powers /scenario/[id] shareable links).",
      sample: `GET /api/scenarios/550e8400-e29b-41d4-a716-446655440000`,
    },
    {
      method: "POST",
      path: "/api/parse-workload",
      desc: "Parses a plain-English workload description into structured WorkloadInput JSON using free Hugging Face Inference API or deterministic NLP fallback.",
      sample: `{ "prompt": "Deploy a college ERP for 2,000 students with 300 GB storage on campus" }`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold text-white">
          <FileText className="h-5 w-5 text-indigo-400" />
          CloudWise Technical & API Documentation
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Stateless Next.js App Router + Serverless API Routes + Supabase PostgreSQL. Zero paid
          services.
        </p>
      </div>

      {/* REST API Reference */}
      <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-6">
        <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
          <Code2 className="h-4 w-4 text-purple-400" />
          REST API Endpoints
        </h3>
        <div className="space-y-4">
          {endpoints.map((ep) => (
            <div key={ep.path} className="rounded-xl border border-slate-800 bg-[#090f20] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-indigo-500/20 px-2 py-0.5 font-mono text-xs font-bold text-indigo-300">
                  {ep.method}
                </span>
                <code className="font-mono text-sm font-semibold text-white">{ep.path}</code>
              </div>
              <p className="mt-2 text-xs text-slate-300">{ep.desc}</p>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-2.5 font-mono text-[11px] text-slate-300">
                {ep.sample}
              </pre>
            </div>
          ))}
        </div>
      </div>

      {/* Architecture Summary */}
      <div className="rounded-2xl border border-slate-800 bg-[#0d152b] p-6">
        <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-white">
          <Server className="h-4 w-4 text-emerald-400" />
          Cloud Architecture Layers (Free Tier)
        </h3>
        <div className="grid grid-cols-1 gap-3 text-xs md:grid-cols-3">
          <div className="rounded-xl bg-[#090f20] p-4">
            <div className="font-semibold text-indigo-300">Frontend (Vercel Hobby · PaaS)</div>
            <p className="mt-1 text-slate-400">
              Next.js React + Tailwind CSS + Recharts. Renders dashboards, forms, and interactive
              simulations.
            </p>
          </div>
          <div className="rounded-xl bg-[#090f20] p-4">
            <div className="font-semibold text-purple-300">
              Backend API (Vercel Serverless · PaaS)
            </div>
            <p className="mt-1 text-slate-400">
              Stateless Next.js Route Handlers running the Recommendation, Cost, and Auto-Scaling
              engines.
            </p>
          </div>
          <div className="rounded-xl bg-[#090f20] p-4">
            <div className="font-semibold text-emerald-300">
              Database (Supabase Free · DBaaS/PaaS)
            </div>
            <p className="mt-1 text-slate-400">
              Managed PostgreSQL storing saved scenarios as JSONB for shareable{" "}
              <code>/scenario/[id]</code> URLs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

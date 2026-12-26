"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  BookOpen,
  Bookmark,
  Cloud,
  Compass,
  Download,
  FilePlus2,
  GitCompare,
  LayoutDashboard,
  Menu,
  Scale,
  X,
} from "lucide-react";
import CompareScenariosView from "@/components/CompareScenariosView";
import CostComparisonView from "@/components/CostComparisonView";
import DocumentationView from "@/components/DocumentationView";
import HowWeDecideView from "@/components/HowWeDecideView";
import OverviewSection, { type NavSectionId } from "@/components/OverviewSection";
import RecommendationView from "@/components/RecommendationView";
import SavedScenariosView from "@/components/SavedScenariosView";
import ScalingSimulatorView from "@/components/ScalingSimulatorView";
import WorkloadForm from "@/components/WorkloadForm";
import { calculateMonthlyCostComparison } from "@/lib/costEngine";
import { exportAnalysisToPdf } from "@/lib/pdfReport";
import { recommendCloudArchitecture } from "@/lib/recommendationEngine";
import { simulateAutoScaling } from "@/lib/scalingEngine";
import { DEFAULT_WORKLOAD_INPUT } from "@/lib/templates";
import type {
  FullAnalysisResult,
  SavedScenarioRecord,
  WorkloadInput,
} from "@/types/cloudwise";

const NAV_ITEMS: Array<{
  id: NavSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "new-workload", label: "New Workload", icon: FilePlus2 },
  { id: "recommendation", label: "Cloud Recommendation", icon: Compass },
  { id: "cost-comparison", label: "Cost Comparison", icon: BarChart3 },
  { id: "auto-scaling", label: "Auto Scaling Simulator", icon: Activity },
  { id: "saved-scenarios", label: "Saved Scenarios", icon: Bookmark },
  { id: "compare-scenarios", label: "Compare Scenarios", icon: GitCompare },
  { id: "how-we-decide", label: "How We Decide", icon: Scale },
  { id: "documentation", label: "Documentation", icon: BookOpen },
];

export default function CloudWiseDashboard() {
  const [activeSection, setActiveSection] = useState<NavSectionId>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [workload, setWorkload] = useState<WorkloadInput>(DEFAULT_WORKLOAD_INPUT);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);

  // Compute live analysis synchronously from central engines; also validated via POST /api/estimate on form submit
  const analysis: FullAnalysisResult = useMemo(() => {
    const recommendation = recommendCloudArchitecture(workload);
    const costComparison = calculateMonthlyCostComparison(workload);
    const scalingSimulation = simulateAutoScaling(
      workload.hourlyTrafficRps,
      costComparison.selectedVmTierId
    );
    return {
      workload,
      recommendation,
      costComparison,
      scalingSimulation,
    };
  }, [workload]);

  const handleApplyWorkload = async (nextWorkload: WorkloadInput) => {
    setIsAnalyzing(true);
    setApiError(null);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextWorkload),
      });
      const data = await res.json();
      if (!res.ok) {
        setApiError(data.error || "Failed to validate workload on server.");
        return;
      }
      setWorkload(data.workload);
    } catch {
      setApiError("Network error calling /api/estimate.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLoadScenario = (scenario: SavedScenarioRecord) => {
    setWorkload(scenario.workload_inputs);
    setActiveSection("overview");
  };

  const handleNavigate = (section: NavSectionId) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-[#060b19] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800/80 bg-[#080e1f] lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-800/80 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/25">
            <Cloud className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-white">CloudWise</h1>
            <p className="text-[10px] font-medium uppercase tracking-wider text-indigo-400">
              ABES Cloud Advisor
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-indigo-600/20 text-indigo-300 ring-1 ring-indigo-500/40"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-indigo-400" : "text-slate-500"}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4 text-[11px] text-slate-500">
          <div>ABES Cloud Hackathon 2026</div>
          <div className="mt-0.5 text-slate-400">Problem 2 · Zero-Cost Stack</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col border-r border-slate-800 bg-[#080e1f]">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <Cloud className="h-5 w-5 text-indigo-400" />
                <span className="font-bold text-white">CloudWise</span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigate(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      active
                        ? "bg-indigo-600/20 text-indigo-300"
                        : "text-slate-400 hover:bg-slate-800/60"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-[#060b19]/90 px-4 py-3.5 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-800 p-2 text-slate-300 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <div className="text-sm font-semibold text-white">
                {NAV_ITEMS.find((n) => n.id === activeSection)?.label}
              </div>
              <div className="text-[11px] text-slate-400">
                Workload: {workload.applicationName} · {workload.users.toLocaleString()} users
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => exportAnalysisToPdf(analysis)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0d152b] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-500/50 hover:text-white"
            >
              <Download className="h-3.5 w-3.5 text-indigo-400" />
              <span className="hidden sm:inline">Export PDF</span>
            </button>
            <button
              onClick={() => handleNavigate("saved-scenarios")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Save Scenario</span>
            </button>
          </div>
        </header>

        {/* Main View */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {apiError && (
            <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
              {apiError}
            </div>
          )}

          {activeSection === "overview" && (
            <OverviewSection analysis={analysis} onNavigate={handleNavigate} />
          )}
          {activeSection === "new-workload" && (
            <WorkloadForm
              initialWorkload={workload}
              onApplyWorkload={handleApplyWorkload}
              isAnalyzing={isAnalyzing}
            />
          )}
          {activeSection === "recommendation" && (
            <RecommendationView
              workload={workload}
              recommendation={analysis.recommendation}
              onNavigate={handleNavigate}
            />
          )}
          {activeSection === "cost-comparison" && (
            <CostComparisonView costComparison={analysis.costComparison} />
          )}
          {activeSection === "auto-scaling" && (
            <ScalingSimulatorView
              hourlyTrafficRps={workload.hourlyTrafficRps}
              defaultSimulation={analysis.scalingSimulation}
              onUpdateTraffic={(nextTraffic) =>
                setWorkload((prev) => ({
                  ...prev,
                  hourlyTrafficRps: nextTraffic,
                  templateId: "custom",
                }))
              }
            />
          )}
          {activeSection === "saved-scenarios" && (
            <SavedScenariosView
              currentWorkload={workload}
              onLoadScenario={handleLoadScenario}
              scenarios={scenarios}
              setScenarios={setScenarios}
            />
          )}
          {activeSection === "compare-scenarios" && (
            <CompareScenariosView scenarios={scenarios} />
          )}
          {activeSection === "how-we-decide" && <HowWeDecideView />}
          {activeSection === "documentation" && <DocumentationView />}
        </main>
      </div>
    </div>
  );
}

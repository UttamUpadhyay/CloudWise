import { jsPDF } from "jspdf";
import type { FullAnalysisResult } from "@/types/cloudwise";

export function exportAnalysisToPdf(analysis: FullAnalysisResult, scenarioName?: string): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const { workload, recommendation, costComparison, scalingSimulation } = analysis;

  let y = 18;
  const lineHeight = 6;
  const pageWidth = doc.internal.pageSize.getWidth();

  const addHeading = (title: string) => {
    if (y > 265) {
      doc.addPage();
      y = 18;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(30, 58, 138);
    doc.text(title, 14, y);
    y += 2;
    doc.setDrawColor(148, 163, 184);
    doc.line(14, y, pageWidth - 14, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
  };

  const addLine = (text: string) => {
    const wrapped = doc.splitTextToSize(text, pageWidth - 28);
    for (const line of wrapped) {
      if (y > 278) {
        doc.addPage();
        y = 18;
      }
      doc.text(line, 14, y);
      y += lineHeight;
    }
  };

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text("CloudWise Architecture & Cost Report", 14, y);
  y += 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `ABES Cloud Hackathon 2026 | Generated: ${new Date().toLocaleString("en-IN")}${
      scenarioName ? ` | Scenario: ${scenarioName}` : ""
    }`,
    14,
    y
  );
  y += 10;

  // 1. Workload Details
  addHeading("1. Workload Profile");
  addLine(`Application Name: ${workload.applicationName}`);
  addLine(`Users: ${workload.users.toLocaleString()} | Workload Type: ${workload.workloadType}`);
  addLine(
    `Storage: ${workload.storageGb} GB | Monthly Data Transfer Out: ${workload.dataTransferOutGb} GB`
  );
  addLine(
    `OS-Level Control Required: ${workload.osControlRequired ? "Yes" : "No"} | Data Must Stay On Campus: ${
      workload.dataMustStayOnCampus ? "Yes" : "No"
    }`
  );
  addLine(
    `Traffic Curve: Peak ${costComparison.peakRps} req/s | Average ${costComparison.averageRps} req/s`
  );
  y += 4;

  // 2. Cloud Recommendation
  addHeading("2. Architecture Recommendation");
  addLine(`Recommended Service Model: ${recommendation.serviceModel}`);
  addLine(`Reason: ${recommendation.serviceReason}`);
  addLine(`Recommended Deployment Model: ${recommendation.deploymentModel}`);
  addLine(`Reason: ${recommendation.deploymentReason}`);
  addLine(
    `Alternative Option: ${recommendation.alternativeServiceModel} — ${recommendation.alternativeReason}`
  );
  y += 4;

  // 3. Monthly Cost Comparison
  addHeading("3. Monthly Cost Comparison (30-Day / 720 Hours)");
  addLine(
    `Cheapest Option: ${costComparison.cheapestOptionLabel} (Saves ${costComparison.savingsPercentageVsMostExpensive}% vs ${costComparison.mostExpensiveOptionLabel})`
  );
  for (const opt of costComparison.options) {
    addLine(
      `- ${opt.label}: Total INR ${opt.totalMonthlyCostInr.toLocaleString("en-IN")} (Compute: INR ${opt.computeCostInr.toLocaleString("en-IN")}, Storage: INR ${opt.storageCostInr.toLocaleString("en-IN")}, Transfer: INR ${opt.transferCostInr.toLocaleString("en-IN")})`
    );
  }
  addLine(
    `Mixed IaaS Optimization: ${costComparison.mixedIaasPlan.reservedInstances} Reserved + On-Demand peak = INR ${costComparison.mixedIaasPlan.totalMonthlyCostInr.toLocaleString("en-IN")}/mo (Saves INR ${costComparison.mixedIaasPlan.savingsVsPureOnDemandInr.toLocaleString("en-IN")} vs Pure On-Demand)`
  );
  addLine(`Break-Even Analysis: ${costComparison.breakEvenAnalysis.summary}`);
  y += 4;

  // 4. Auto-Scaling Analysis
  addHeading("4. 24-Hour Auto-Scaling Simulation");
  addLine(`VM Tier Evaluated: ${scalingSimulation.vmTierName} (Capacity: ${scalingSimulation.instanceCapacityRps} req/s, 70% Target)`);
  addLine(
    `Fixed Peak Provisioning: ${scalingSimulation.fixedPeakInstances} instances/hr (${scalingSimulation.totalFixedInstanceHours} instance-hrs/day)`
  );
  addLine(
    `Elastic Provisioning: ${scalingSimulation.totalAvailableInstanceHours} instance-hrs/day | Over-Provisioning Waste Avoided: ${scalingSimulation.overProvisioningWastePct}%`
  );
  addLine(
    `Monthly Money Saved by Elastic Scaling: INR ${scalingSimulation.monthlyMoneySavedInr.toLocaleString("en-IN")}`
  );
  addLine(
    `SLA Breach Hours (1-hr scale-up delay): ${
      scalingSimulation.slaBreachCount > 0
        ? scalingSimulation.slaBreachHours.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")
        : "None (0 hours)"
    }`
  );

  const safeName = (scenarioName || workload.applicationName || "cloudwise-report")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
  doc.save(`${safeName}-report.pdf`);
}

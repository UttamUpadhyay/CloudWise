import { TRAFFIC_TEMPLATES } from "@/lib/templates";
import type { TrafficTemplateId, WorkloadInput, WorkloadType } from "@/types/cloudwise";

/**
 * Deterministic natural-language parser fallback so the AI Workload Assistant
 * works 100% offline/card-free even without an external Hugging Face token.
 */
export function parseWorkloadFromTextLocal(promptText: string): WorkloadInput {
  const text = promptText.toLowerCase();

  // Detect template / domain
  let templateId: TrafficTemplateId = "custom";
  let workloadType: WorkloadType = "web_app";
  let applicationName = "Startup Cloud App";

  if (text.includes("erp") || text.includes("college") || text.includes("university") || text.includes("student")) {
    templateId = "college_erp";
    workloadType = "erp_portal";
    applicationName = "College ERP System";
  } else if (text.includes("ecommerce") || text.includes("e-commerce") || text.includes("shop") || text.includes("store")) {
    templateId = "ecommerce";
    workloadType = "ecommerce";
    applicationName = "E-Commerce Platform";
  } else if (text.includes("food") || text.includes("delivery") || text.includes("restaurant")) {
    templateId = "food_delivery";
    workloadType = "web_app";
    applicationName = "Food Delivery App";
  } else if (text.includes("social") || text.includes("video") || text.includes("stream") || text.includes("media")) {
    templateId = "social_media";
    workloadType = "streaming_api";
    applicationName = "Social Media Platform";
  } else if (text.includes("crm") || text.includes("slack") || text.includes("saas") || text.includes("collaboration")) {
    templateId = "custom";
    workloadType = "collaboration_saas";
    applicationName = "Team Collaboration Tool";
  } else if (text.includes("analytics") || text.includes("batch") || text.includes("ml") || text.includes("data pipeline")) {
    templateId = "custom";
    workloadType = "batch_analytics";
    applicationName = "Analytics Pipeline";
  }

  const template = TRAFFIC_TEMPLATES[templateId];

  // Extract user count (e.g. "2,000 students", "5000 users", "10k users")
  let users = template.defaultUsers;
  const kMatch = text.match(/(\d+(?:\.\d+)?)\s*k\s*(?:users|students|customers|people|members)?/);
  const numMatch = text.match(/(\d[\d,]*)\s*(?:users|students|customers|people|members|employees)/);
  if (kMatch) {
    users = Math.round(parseFloat(kMatch[1]) * 1000);
  } else if (numMatch) {
    users = parseInt(numMatch[1].replace(/,/g, ""), 10);
  }

  // Extract storage GB
  let storageGb = template.defaultStorageGb;
  const tbStorageMatch = text.match(/(\d+(?:\.\d+)?)\s*tb\s*(?:storage|disk|data)?/);
  const gbStorageMatch = text.match(/(\d+(?:\.\d+)?)\s*gb\s*(?:storage|disk|database)/);
  if (tbStorageMatch) {
    storageGb = Math.round(parseFloat(tbStorageMatch[1]) * 1024);
  } else if (gbStorageMatch) {
    storageGb = Math.round(parseFloat(gbStorageMatch[1]));
  }

  // Extract data transfer out GB
  let dataTransferOutGb = template.defaultDataTransferOutGb;
  const transferMatch = text.match(/(\d+(?:\.\d+)?)\s*gb\s*(?:transfer|egress|bandwidth|outbound)/);
  if (transferMatch) {
    dataTransferOutGb = Math.round(parseFloat(transferMatch[1]));
  }

  // Detect OS control and campus data residency
  const osControlRequired =
    text.includes("os control") ||
    text.includes("root access") ||
    text.includes("custom kernel") ||
    text.includes("docker") ||
    text.includes("linux vm") ||
    template.defaultOsControlRequired;

  const dataMustStayOnCampus =
    text.includes("campus") ||
    text.includes("on-prem") ||
    text.includes("on prem") ||
    text.includes("private") ||
    text.includes("local data") ||
    text.includes("compliance") ||
    (templateId === "college_erp" && !text.includes("public cloud"));

  const wantsReadyToUseSaas =
    text.includes("ready-to-use") ||
    text.includes("no management") ||
    text.includes("off-the-shelf") ||
    workloadType === "collaboration_saas";

  // Scale template curve proportionally if user explicitly mentioned peak req/s
  let hourlyTrafficRps = [...template.hourlyTrafficRps];
  const rpsMatch = text.match(/(\d+)\s*(?:req\/s|rps|requests per second)/);
  if (rpsMatch) {
    const targetPeak = Math.max(10, parseInt(rpsMatch[1], 10));
    const currentPeak = Math.max(...hourlyTrafficRps, 1);
    const factor = targetPeak / currentPeak;
    hourlyTrafficRps = hourlyTrafficRps.map((v) => Math.max(1, Math.round(v * factor)));
  }

  return {
    applicationName,
    users,
    workloadType,
    storageGb,
    dataTransferOutGb,
    osControlRequired,
    dataMustStayOnCampus,
    sharedByRelatedOrgs: text.includes("shared") || text.includes("multiple colleges"),
    wantsReadyToUseSaas,
    hourlyTrafficRps,
    templateId,
  };
}

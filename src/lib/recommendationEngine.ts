import type {
  DeploymentModel,
  RecommendationResult,
  ServiceModel,
  WorkloadInput,
} from "@/types/cloudwise";

export interface DecisionRule {
  id: string;
  category: "Service Model" | "Deployment Model";
  condition: string;
  outcome: string;
  rationale: string;
}

/**
 * Complete, transparent list of decision rules used by the CloudWise
 * Recommendation Engine. Rendered verbatim on the "How We Decide" page.
 */
export const DECISION_RULES: DecisionRule[] = [
  {
    id: "SVC-01",
    category: "Service Model",
    condition: "OS-level control is required (custom kernel, daemons, or low-level networking)",
    outcome: "IaaS (Infrastructure as a Service)",
    rationale:
      "Only IaaS grants full root/admin access to the virtual machine OS, firewall rules, and custom runtime stacks.",
  },
  {
    id: "SVC-02",
    category: "Service Model",
    condition:
      "User wants ready-to-use software with minimal management OR workload type is Collaboration / CRM",
    outcome: "SaaS (Software as a Service)",
    rationale:
      "SaaS eliminates server provisioning and runtime maintenance, charging a predictable ₹150/user/month.",
  },
  {
    id: "SVC-03",
    category: "Service Model",
    condition:
      "Workload is a custom web app, ERP portal, e-commerce, or API without OS-level control requirements",
    outcome: "PaaS (Platform as a Service)",
    rationale:
      "PaaS lets startups deploy application code directly with managed scaling (₹6/hr per 150 req/s instance) and zero OS patching.",
  },
  {
    id: "SVC-04",
    category: "Service Model",
    condition: "High-throughput batch analytics or streaming API with peak traffic > 300 req/s",
    outcome: "IaaS (Infrastructure as a Service)",
    rationale:
      "At high sustained throughput, IaaS VM Medium/Large tiers with Reserved/Mixed pricing offer better unit economics than PaaS.",
  },
  {
    id: "DEP-01",
    category: "Deployment Model",
    condition: "Data must remain on campus AND peak traffic > 200 req/s (bursty or public-facing)",
    outcome: "Hybrid Cloud",
    rationale:
      "Sensitive campus data stays on private on-campus servers while traffic spikes burst elastically to the public cloud.",
  },
  {
    id: "DEP-02",
    category: "Deployment Model",
    condition: "Data must remain on campus AND peak traffic <= 200 req/s",
    outcome: "Private Cloud",
    rationale:
      "Strict data residency with moderate, predictable campus traffic is best served by a dedicated Private Cloud.",
  },
  {
    id: "DEP-03",
    category: "Deployment Model",
    condition: "Multiple related organizations (e.g., partner colleges) share infrastructure",
    outcome: "Community Cloud",
    rationale:
      "Community Cloud pools compliance, security, and hardware costs across institutions with shared governance.",
  },
  {
    id: "DEP-04",
    category: "Deployment Model",
    condition: "No campus data-residency restriction and no multi-org sharing",
    outcome: "Public Cloud",
    rationale:
      "Public Cloud maximizes elasticity, pay-as-you-go savings, and zero upfront capital expenditure for startups.",
  },
];

export function recommendCloudArchitecture(input: WorkloadInput): RecommendationResult {
  const peakRps = Math.max(...input.hourlyTrafficRps, 0);
  const triggeredRuleIds: string[] = [];

  // 1. Service Model Decision
  let serviceModel: ServiceModel;
  let serviceReason: string;
  let alternativeServiceModel: ServiceModel;
  let alternativeReason: string;

  if (input.osControlRequired) {
    serviceModel = "IaaS";
    triggeredRuleIds.push("SVC-01");
    serviceReason = `You indicated OS-level control is required for "${input.applicationName}". IaaS provides full root access, custom OS packages, and VM-level networking.`;
    alternativeServiceModel = "PaaS";
    alternativeReason =
      "If your custom dependencies can be containerized, PaaS can reduce OS patching overhead at ₹6/hr per instance.";
  } else if (input.wantsReadyToUseSaas || input.workloadType === "collaboration_saas") {
    serviceModel = "SaaS";
    triggeredRuleIds.push("SVC-02");
    serviceReason = `Your workload fits ready-to-use software with minimal infrastructure management. SaaS supports ${input.users.toLocaleString()} users at a predictable ₹150/user/month with unlimited request capacity.`;
    alternativeServiceModel = "PaaS";
    alternativeReason =
      "If you later need custom business logic or bespoke integrations, migrating to PaaS gives full code control.";
  } else if (
    (input.workloadType === "batch_analytics" || input.workloadType === "streaming_api") &&
    peakRps > 300
  ) {
    serviceModel = "IaaS";
    triggeredRuleIds.push("SVC-04");
    serviceReason = `Peak traffic reaches ${peakRps} req/s for a compute-heavy workload. IaaS VM tiers with Reserved or Mixed capacity provide superior cost control at high throughput.`;
    alternativeServiceModel = "PaaS";
    alternativeReason =
      "PaaS remains viable if developer velocity and hands-free auto-scaling outweigh raw VM unit cost.";
  } else {
    serviceModel = "PaaS";
    triggeredRuleIds.push("SVC-03");
    serviceReason = `You do not require OS-level control, and your application (${input.workloadType.replace("_", " ")}) benefits from managed runtime deployment and single-instance auto-scaling at ₹6/hr.`;
    alternativeServiceModel = peakRps > 200 ? "IaaS" : "SaaS";
    alternativeReason =
      peakRps > 200
        ? "Reserved IaaS can lower compute costs if your baseline traffic stays consistently high."
        : "SaaS could eliminate all development effort if an off-the-shelf product meets your functional needs.";
  }

  // 2. Deployment Model Decision
  let deploymentModel: DeploymentModel;
  let deploymentReason: string;

  if (input.dataMustStayOnCampus) {
    if (peakRps > 200) {
      deploymentModel = "Hybrid Cloud";
      triggeredRuleIds.push("DEP-01");
      deploymentReason = `Data must remain on campus, and peak traffic (${peakRps} req/s) exceeds 200 req/s. A Hybrid Cloud keeps sensitive records on-campus while bursting stateless web/API traffic to Public Cloud.`;
    } else {
      deploymentModel = "Private Cloud";
      triggeredRuleIds.push("DEP-02");
      deploymentReason = `Data must remain on campus and peak traffic (${peakRps} req/s) is within 200 req/s. A Private Cloud keeps all data and compute inside your controlled campus boundary.`;
    }
  } else if (input.sharedByRelatedOrgs) {
    deploymentModel = "Community Cloud";
    triggeredRuleIds.push("DEP-03");
    deploymentReason =
      "Infrastructure is shared across related organizations (e.g., partner institutions), making a Community Cloud ideal for shared compliance and split costs.";
  } else {
    deploymentModel = "Public Cloud";
    triggeredRuleIds.push("DEP-04");
    deploymentReason =
      "There is no campus data-residency constraint. Public Cloud delivers instant pay-as-you-go elasticity with zero upfront hardware investment.";
  }

  const advantagesMap: Record<ServiceModel, string[]> = {
    IaaS: [
      "Complete OS, kernel, and runtime customization",
      "Predictable VM sizing (Small, Medium, Large) with Reserved discounts up to 40%",
      "Supports any legacy or specialized binary workload",
    ],
    PaaS: [
      "Zero OS patching, server hardening, or runtime maintenance",
      "Granular auto-scaling (1 instance = 150 req/s at ₹6/hr)",
      "Fastest deployment cycle for startup engineering teams",
    ],
    SaaS: [
      "Zero infrastructure management or capacity planning",
      "Unlimited request capacity included per user subscription",
      "Immediate onboarding with predictable per-user billing",
    ],
  };

  const limitationsMap: Record<ServiceModel, string[]> = {
    IaaS: [
      "Team is responsible for OS security patches, monitoring, and scaling rules",
      "1-hour scale-up delay can cause brief SLA breaches during sudden spikes",
    ],
    PaaS: [
      "No root/OS-level access for custom kernel modules or system daemons",
      "Can become pricier than Reserved IaaS under flat 24/7 high load",
    ],
    SaaS: [
      "Limited customization compared to custom-built applications",
      "Cost scales linearly with user count (₹150/user/month), even for inactive users",
    ],
  };

  return {
    serviceModel,
    deploymentModel,
    serviceReason,
    deploymentReason,
    advantages: advantagesMap[serviceModel],
    limitations: limitationsMap[serviceModel],
    alternativeServiceModel,
    alternativeReason,
    triggeredRuleIds,
  };
}

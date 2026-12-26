import type { VmTierId } from "@/config/cloudConfig";

export type WorkloadType =
  | "web_app"
  | "erp_portal"
  | "ecommerce"
  | "streaming_api"
  | "batch_analytics"
  | "collaboration_saas";

export type TrafficTemplateId =
  | "college_erp"
  | "ecommerce"
  | "food_delivery"
  | "social_media"
  | "custom";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";

export type DeploymentModel =
  | "Public Cloud"
  | "Private Cloud"
  | "Hybrid Cloud"
  | "Community Cloud";

export interface WorkloadInput {
  applicationName: string;
  users: number;
  workloadType: WorkloadType;
  storageGb: number;
  dataTransferOutGb: number;
  osControlRequired: boolean;
  dataMustStayOnCampus: boolean;
  /** Optional flag: multiple related institutions share infrastructure (Community Cloud) */
  sharedByRelatedOrgs?: boolean;
  /** Optional flag: wants ready-to-use software with minimal management */
  wantsReadyToUseSaas?: boolean;
  /** 24 hourly traffic values in requests per second (index 0 = 00:00, index 23 = 23:00) */
  hourlyTrafficRps: number[];
  templateId?: TrafficTemplateId;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  serviceReason: string;
  deploymentReason: string;
  advantages: string[];
  limitations: string[];
  alternativeServiceModel: ServiceModel;
  alternativeReason: string;
  triggeredRuleIds: string[];
}

export type CostOptionId =
  | "on_demand_iaas"
  | "reserved_iaas"
  | "paas"
  | "saas"
  | "on_premise";

export interface MonthlyCostOption {
  id: CostOptionId;
  label: string;
  computeCostInr: number;
  storageCostInr: number;
  transferCostInr: number;
  totalMonthlyCostInr: number;
  notes: string;
}

export interface MixedIaasPlan {
  vmTierId: VmTierId;
  vmTierName: string;
  reservedInstances: number;
  reservedMonthlyCostInr: number;
  onDemandMonthlyCostInr: number;
  totalComputeCostInr: number;
  totalMonthlyCostInr: number;
  savingsVsPureOnDemandInr: number;
  savingsVsPureReservedInr: number;
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulativeInr: number;
  cloudCumulativeInr: number;
}

export interface BreakEvenAnalysis {
  cheapestCloudOptionLabel: string;
  cheapestCloudMonthlyInr: number;
  onPremiseMonthlyEquivalentInr: number;
  breakEvenMonth: number | null;
  summary: string;
  series: BreakEvenPoint[];
}

export interface CostComparisonResult {
  selectedVmTierId: VmTierId;
  selectedVmTierName: string;
  peakRps: number;
  averageRps: number;
  storageCostInr: number;
  transferCostInr: number;
  options: MonthlyCostOption[];
  cheapestOptionId: CostOptionId;
  cheapestOptionLabel: string;
  mostExpensiveOptionLabel: string;
  savingsPercentageVsMostExpensive: number;
  assumptions: string[];
  mixedIaasPlan: MixedIaasPlan;
  breakEvenAnalysis: BreakEvenAnalysis;
}

export interface HourlyScalingPoint {
  hour: number;
  hourLabel: string;
  trafficRps: number;
  requiredInstances: number;
  availableInstances: number;
  fixedPeakInstances: number;
  slaBreach: boolean;
  unservedRps: number;
  elasticHourlyCostInr: number;
  fixedHourlyCostInr: number;
}

export interface ScalingSimulationResult {
  vmTierId: VmTierId;
  vmTierName: string;
  instanceCapacityRps: number;
  effectiveCapacityPerInstanceRps: number;
  hourlyRateInr: number;
  peakRps: number;
  fixedPeakInstances: number;
  totalRequiredInstanceHours: number;
  totalAvailableInstanceHours: number;
  totalFixedInstanceHours: number;
  overProvisioningWastePct: number;
  dailyElasticCostInr: number;
  dailyFixedCostInr: number;
  monthlyElasticCostInr: number;
  monthlyFixedCostInr: number;
  monthlyMoneySavedInr: number;
  slaBreachHours: number[];
  slaBreachCount: number;
  hourlyData: HourlyScalingPoint[];
}

export interface FullAnalysisResult {
  workload: WorkloadInput;
  recommendation: RecommendationResult;
  costComparison: CostComparisonResult;
  scalingSimulation: ScalingSimulationResult;
}

export interface SavedScenarioRecord {
  id: string;
  scenario_name: string;
  workload_inputs: WorkloadInput;
  recommendation: RecommendationResult;
  cost_breakdown: CostComparisonResult;
  scaling_results: ScalingSimulationResult;
  created_at: string;
}

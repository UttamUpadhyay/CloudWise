/**
 * Official ABES Cloud Rate Card & System Parameters
 * Fundamental Cloud Computing (25VA302) - Cloud Hackathon 2026
 * Problem Statement 2: CloudWise - A Service-Model and Cost Advisor
 *
 * IMPORTANT: All calculations across the application must reference
 * these exact values. Do not hardcode or override these parameters elsewhere.
 */

export const SYSTEM_PARAMETERS = {
  /** Target CPU/capacity utilization per instance (70%) */
  TARGET_UTILIZATION: 0.7,
  /** Minimum running instances at every hour */
  MIN_INSTANCES: 1,
  /** Scale-up delay in hours: a new instance serves traffic only from the next hour */
  SCALE_UP_DELAY_HOURS: 1,
  /** Standard 30-day billing month in hours (30 * 24) */
  HOURS_PER_MONTH: 720,
} as const;

export type VmTierId = "small" | "medium" | "large";

export interface VmTierConfig {
  id: VmTierId;
  name: string;
  vcpu: number;
  ramGb: number;
  hourlyRateInr: number;
  capacityRps: number;
}

export const IAAS_VM_TIERS: Record<VmTierId, VmTierConfig> = {
  small: {
    id: "small",
    name: "IaaS VM Small",
    vcpu: 2,
    ramGb: 4,
    hourlyRateInr: 4,
    capacityRps: 100,
  },
  medium: {
    id: "medium",
    name: "IaaS VM Medium",
    vcpu: 4,
    ramGb: 8,
    hourlyRateInr: 8,
    capacityRps: 200,
  },
  large: {
    id: "large",
    name: "IaaS VM Large",
    vcpu: 8,
    ramGb: 16,
    hourlyRateInr: 16,
    capacityRps: 400,
  },
};

export const RATE_CARD = {
  /** Reserved IaaS: 40% discount on applicable on-demand VM price, charged for all 720 hours */
  RESERVED_IAAS_DISCOUNT: 0.4,

  /** PaaS app instance: ₹6/hour per instance, 150 req/s capacity, scales 1 instance at a time */
  PAAS: {
    name: "PaaS App Instance",
    hourlyRateInr: 6,
    capacityRps: 150,
  },

  /** SaaS subscription: ₹150/user/month, unlimited request capacity */
  SAAS: {
    name: "SaaS Subscription",
    monthlyPerUserInr: 150,
    capacityRps: Infinity,
  },

  /** On-premise server (= VM Large): ₹2,40,000 one-time over 36 months + ₹3,000/month power & upkeep */
  ON_PREMISE: {
    name: "On-Premise Server",
    oneTimeServerCostInr: 240000,
    amortizationMonths: 36,
    monthlyPowerAndUpkeepInr: 3000,
    capacityRps: 400,
  },

  /** Storage: ₹2 per GB-month */
  STORAGE_PER_GB_MONTH_INR: 2,

  /** Data transfer out: ₹5 per GB */
  DATA_TRANSFER_OUT_PER_GB_INR: 5,
} as const;

export const CURRENCY_SYMBOL = "₹";

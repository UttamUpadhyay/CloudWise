import {
  IAAS_VM_TIERS,
  RATE_CARD,
  SYSTEM_PARAMETERS,
  type VmTierConfig,
  type VmTierId,
} from "@/config/cloudConfig";
import type {
  BreakEvenAnalysis,
  BreakEvenPoint,
  CostComparisonResult,
  CostOptionId,
  MixedIaasPlan,
  MonthlyCostOption,
  WorkloadInput,
} from "@/types/cloudwise";

/**
 * Official formula:
 * instancesNeeded = ceiling(requestsPerSecond / (instanceCapacity * 0.70))
 * Never below SYSTEM_PARAMETERS.MIN_INSTANCES (1).
 */
export function calculateInstancesNeeded(rps: number, instanceCapacityRps: number): number {
  const safeRps = Math.max(0, Number.isFinite(rps) ? rps : 0);
  const effectiveCapacity = instanceCapacityRps * SYSTEM_PARAMETERS.TARGET_UTILIZATION;
  if (effectiveCapacity <= 0) return SYSTEM_PARAMETERS.MIN_INSTANCES;
  return Math.max(SYSTEM_PARAMETERS.MIN_INSTANCES, Math.ceil(safeRps / effectiveCapacity));
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Evaluates all three IaaS VM tiers (Small, Medium, Large) over the 24-hour curve
 * and selects the tier that yields the lowest monthly On-Demand IaaS compute cost.
 */
export function selectOptimalVmTier(hourlyTrafficRps: number[]): VmTierConfig {
  const tiers: VmTierConfig[] = [
    IAAS_VM_TIERS.small,
    IAAS_VM_TIERS.medium,
    IAAS_VM_TIERS.large,
  ];

  let bestTier = tiers[0];
  let lowestDailyCompute = Infinity;

  for (const tier of tiers) {
    const dailyCompute = hourlyTrafficRps.reduce((sum, rps) => {
      const instances = calculateInstancesNeeded(rps, tier.capacityRps);
      return sum + instances * tier.hourlyRateInr;
    }, 0);

    if (dailyCompute < lowestDailyCompute) {
      lowestDailyCompute = dailyCompute;
      bestTier = tier;
    }
  }

  return bestTier;
}

/**
 * Bonus B: Finds the cheapest combination of Reserved IaaS instances (base load)
 * plus On-Demand IaaS instances (peak top-up) across r = 0..peakInstances.
 */
export function calculateMixedIaasPlan(
  hourlyTrafficRps: number[],
  tier: VmTierConfig,
  storageCostInr: number,
  transferCostInr: number,
  pureOnDemandComputeInr: number,
  pureReservedComputeInr: number
): MixedIaasPlan {
  const requiredPerHour = hourlyTrafficRps.map((rps) =>
    calculateInstancesNeeded(rps, tier.capacityRps)
  );
  const peakInstances = Math.max(...requiredPerHour, SYSTEM_PARAMETERS.MIN_INSTANCES);
  const daysInMonth = SYSTEM_PARAMETERS.HOURS_PER_MONTH / 24;

  let bestReservedCount = 0;
  let bestReservedCost = 0;
  let bestOnDemandCost = pureOnDemandComputeInr;
  let bestTotalCompute = pureOnDemandComputeInr;

  for (let r = 0; r <= peakInstances; r++) {
    const reservedCost =
      r *
      tier.hourlyRateInr *
      (1 - RATE_CARD.RESERVED_IAAS_DISCOUNT) *
      SYSTEM_PARAMETERS.HOURS_PER_MONTH;

    const dailyOnDemand = requiredPerHour.reduce((sum, req) => {
      const extra = Math.max(0, req - r);
      return sum + extra * tier.hourlyRateInr;
    }, 0);
    const onDemandCost = dailyOnDemand * daysInMonth;
    const totalCompute = reservedCost + onDemandCost;

    if (totalCompute < bestTotalCompute) {
      bestTotalCompute = totalCompute;
      bestReservedCount = r;
      bestReservedCost = reservedCost;
      bestOnDemandCost = onDemandCost;
    }
  }

  return {
    vmTierId: tier.id as VmTierId,
    vmTierName: tier.name,
    reservedInstances: bestReservedCount,
    reservedMonthlyCostInr: roundCurrency(bestReservedCost),
    onDemandMonthlyCostInr: roundCurrency(bestOnDemandCost),
    totalComputeCostInr: roundCurrency(bestTotalCompute),
    totalMonthlyCostInr: roundCurrency(bestTotalCompute + storageCostInr + transferCostInr),
    savingsVsPureOnDemandInr: roundCurrency(Math.max(0, pureOnDemandComputeInr - bestTotalCompute)),
    savingsVsPureReservedInr: roundCurrency(Math.max(0, pureReservedComputeInr - bestTotalCompute)),
  };
}

/**
 * Bonus A: Break-even analysis comparing cumulative On-Premise cash outlay
 * (upfront CapEx + monthly power/upkeep + storage + transfer) against the
 * cheapest cloud option over a 60-month horizon.
 */
export function calculateBreakEvenAnalysis(
  cheapestCloudOption: MonthlyCostOption,
  onPremiseServersNeeded: number,
  storageCostInr: number,
  transferCostInr: number,
  onPremiseAmortizedMonthlyInr: number
): BreakEvenAnalysis {
  const upfrontCapex = onPremiseServersNeeded * RATE_CARD.ON_PREMISE.oneTimeServerCostInr;
  const monthlyOnPremiseCashOpex =
    onPremiseServersNeeded * RATE_CARD.ON_PREMISE.monthlyPowerAndUpkeepInr +
    storageCostInr +
    transferCostInr;

  const series: BreakEvenPoint[] = [];
  let breakEvenMonth: number | null = null;

  for (let month = 1; month <= 60; month++) {
    const onPremiseCumulativeInr = roundCurrency(upfrontCapex + month * monthlyOnPremiseCashOpex);
    const cloudCumulativeInr = roundCurrency(month * cheapestCloudOption.totalMonthlyCostInr);

    if (breakEvenMonth === null && onPremiseCumulativeInr <= cloudCumulativeInr) {
      breakEvenMonth = month;
    }

    series.push({
      month,
      onPremiseCumulativeInr,
      cloudCumulativeInr,
    });
  }

  const summary =
    breakEvenMonth !== null
      ? `On-Premise (${onPremiseServersNeeded} server${onPremiseServersNeeded > 1 ? "s" : ""}) breaks even with ${cheapestCloudOption.label} at month ${breakEvenMonth}.`
      : `Within 60 months, ${cheapestCloudOption.label} remains cheaper than On-Premise cumulative cash outlay.`;

  return {
    cheapestCloudOptionLabel: cheapestCloudOption.label,
    cheapestCloudMonthlyInr: cheapestCloudOption.totalMonthlyCostInr,
    onPremiseMonthlyEquivalentInr: roundCurrency(
      onPremiseAmortizedMonthlyInr + storageCostInr + transferCostInr
    ),
    breakEvenMonth,
    summary,
    series,
  };
}

export function calculateMonthlyCostComparison(input: WorkloadInput): CostComparisonResult {
  const traffic = input.hourlyTrafficRps.length === 24 ? input.hourlyTrafficRps : Array(24).fill(0);
  const daysInMonth = SYSTEM_PARAMETERS.HOURS_PER_MONTH / 24; // 30 days
  const peakRps = Math.max(...traffic, 0);
  const averageRps = roundCurrency(traffic.reduce((a, b) => a + b, 0) / 24);

  const storageCostInr = roundCurrency(Math.max(0, input.storageGb) * RATE_CARD.STORAGE_PER_GB_MONTH_INR);
  const transferCostInr = roundCurrency(
    Math.max(0, input.dataTransferOutGb) * RATE_CARD.DATA_TRANSFER_OUT_PER_GB_INR
  );

  // 1. Select optimal IaaS VM tier
  const vmTier = selectOptimalVmTier(traffic);
  const vmRequiredPerHour = traffic.map((rps) => calculateInstancesNeeded(rps, vmTier.capacityRps));
  const vmPeakInstances = Math.max(...vmRequiredPerHour, SYSTEM_PARAMETERS.MIN_INSTANCES);

  // Option 1: On-Demand IaaS
  const onDemandDailyCompute = vmRequiredPerHour.reduce(
    (sum, instances) => sum + instances * vmTier.hourlyRateInr,
    0
  );
  const onDemandComputeInr = roundCurrency(onDemandDailyCompute * daysInMonth);

  // Option 2: Reserved IaaS (40% off, 720 hours)
  const reservedComputeInr = roundCurrency(
    vmPeakInstances *
      vmTier.hourlyRateInr *
      (1 - RATE_CARD.RESERVED_IAAS_DISCOUNT) *
      SYSTEM_PARAMETERS.HOURS_PER_MONTH
  );

  // Option 3: PaaS (₹6/hr, 150 req/s)
  const paasRequiredPerHour = traffic.map((rps) =>
    calculateInstancesNeeded(rps, RATE_CARD.PAAS.capacityRps)
  );
  const paasDailyCompute = paasRequiredPerHour.reduce(
    (sum, instances) => sum + instances * RATE_CARD.PAAS.hourlyRateInr,
    0
  );
  const paasComputeInr = roundCurrency(paasDailyCompute * daysInMonth);

  // Option 4: SaaS (₹150/user/month)
  const saasComputeInr = roundCurrency(
    Math.max(0, input.users) * RATE_CARD.SAAS.monthlyPerUserInr
  );

  // Option 5: On-Premise (₹2,40,000 / 36 + ₹3,000 per server)
  const onPremiseServersNeeded = calculateInstancesNeeded(
    peakRps,
    RATE_CARD.ON_PREMISE.capacityRps
  );
  const onPremiseMonthlyPerServer =
    RATE_CARD.ON_PREMISE.oneTimeServerCostInr / RATE_CARD.ON_PREMISE.amortizationMonths +
    RATE_CARD.ON_PREMISE.monthlyPowerAndUpkeepInr;
  const onPremiseComputeInr = roundCurrency(onPremiseServersNeeded * onPremiseMonthlyPerServer);

  const options: MonthlyCostOption[] = [
    {
      id: "on_demand_iaas",
      label: "On-Demand IaaS",
      computeCostInr: onDemandComputeInr,
      storageCostInr,
      transferCostInr,
      totalMonthlyCostInr: roundCurrency(onDemandComputeInr + storageCostInr + transferCostInr),
      notes: `${vmTier.name} (${vmTier.vcpu} vCPU, ${vmTier.ramGb} GB), elastic hourly billing`,
    },
    {
      id: "reserved_iaas",
      label: "Reserved IaaS",
      computeCostInr: reservedComputeInr,
      storageCostInr,
      transferCostInr,
      totalMonthlyCostInr: roundCurrency(reservedComputeInr + storageCostInr + transferCostInr),
      notes: `${vmPeakInstances}x ${vmTier.name} @ 40% off for all 720 hours`,
    },
    {
      id: "paas",
      label: "PaaS",
      computeCostInr: paasComputeInr,
      storageCostInr,
      transferCostInr,
      totalMonthlyCostInr: roundCurrency(paasComputeInr + storageCostInr + transferCostInr),
      notes: `Managed instances (150 req/s each) @ ₹6/hr, scales 1 at a time`,
    },
    {
      id: "saas",
      label: "SaaS",
      computeCostInr: saasComputeInr,
      storageCostInr,
      transferCostInr,
      totalMonthlyCostInr: roundCurrency(saasComputeInr + storageCostInr + transferCostInr),
      notes: `${input.users.toLocaleString()} users × ₹150/user/month (unlimited req/s)`,
    },
    {
      id: "on_premise",
      label: "On-Premise",
      computeCostInr: onPremiseComputeInr,
      storageCostInr,
      transferCostInr,
      totalMonthlyCostInr: roundCurrency(onPremiseComputeInr + storageCostInr + transferCostInr),
      notes: `${onPremiseServersNeeded}x server(s) amortized over 36 mo + ₹3,000/mo upkeep`,
    },
  ];

  const sortedByTotal = [...options].sort(
    (a, b) => a.totalMonthlyCostInr - b.totalMonthlyCostInr
  );
  const cheapest = sortedByTotal[0];
  const mostExpensive = sortedByTotal[sortedByTotal.length - 1];

  const savingsPercentageVsMostExpensive =
    mostExpensive.totalMonthlyCostInr > 0
      ? roundCurrency(
          ((mostExpensive.totalMonthlyCostInr - cheapest.totalMonthlyCostInr) /
            mostExpensive.totalMonthlyCostInr) *
            100
        )
      : 0;

  // Cloud-only cheapest option for Break-Even Analysis
  const cloudOptions = options.filter((o) => o.id !== "on_premise");
  const cheapestCloud = [...cloudOptions].sort(
    (a, b) => a.totalMonthlyCostInr - b.totalMonthlyCostInr
  )[0];

  const mixedIaasPlan = calculateMixedIaasPlan(
    traffic,
    vmTier,
    storageCostInr,
    transferCostInr,
    onDemandComputeInr,
    reservedComputeInr
  );

  const breakEvenAnalysis = calculateBreakEvenAnalysis(
    cheapestCloud,
    onPremiseServersNeeded,
    storageCostInr,
    transferCostInr,
    onPremiseComputeInr
  );

  return {
    selectedVmTierId: vmTier.id,
    selectedVmTierName: vmTier.name,
    peakRps,
    averageRps,
    storageCostInr,
    transferCostInr,
    options,
    cheapestOptionId: cheapest.id as CostOptionId,
    cheapestOptionLabel: cheapest.label,
    mostExpensiveOptionLabel: mostExpensive.label,
    savingsPercentageVsMostExpensive,
    assumptions: [
      `30-day billing month = ${SYSTEM_PARAMETERS.HOURS_PER_MONTH} hours.`,
      `Target utilization = ${SYSTEM_PARAMETERS.TARGET_UTILIZATION * 100}% per instance; minimum ${SYSTEM_PARAMETERS.MIN_INSTANCES} instance at every hour.`,
      `Optimal IaaS VM tier selected automatically: ${vmTier.name} (₹${vmTier.hourlyRateInr}/hr, ${vmTier.capacityRps} req/s).`,
      `Storage (₹${RATE_CARD.STORAGE_PER_GB_MONTH_INR}/GB-month) and Data Transfer Out (₹${RATE_CARD.DATA_TRANSFER_OUT_PER_GB_INR}/GB) are applied identically across all 5 options.`,
      `On-Premise assumes ${onPremiseServersNeeded} server(s) at ₹2,40,000 amortized over 36 months + ₹3,000/month power & maintenance.`,
    ],
    mixedIaasPlan,
    breakEvenAnalysis,
  };
}

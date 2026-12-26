import { IAAS_VM_TIERS, SYSTEM_PARAMETERS, type VmTierId } from "@/config/cloudConfig";
import { calculateInstancesNeeded, selectOptimalVmTier } from "@/lib/costEngine";
import type { HourlyScalingPoint, ScalingSimulationResult } from "@/types/cloudwise";

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * 24-Hour Elasticity & Auto-Scaling Simulator
 *
 * Rules from Official ABES Cloud System Parameters:
 * 1. Target utilization = 70% per instance.
 * 2. Minimum instances = 1 at every hour.
 * 3. instancesNeeded(h) = max(1, ceil(traffic[h] / (capacity * 0.70))).
 * 4. Scale-up delay = 1 hour:
 *    - Hour 0 starts provisioned for hour 0's required instances.
 *    - For hour h >= 1: if required[h] > available[h - 1], new instances are
 *      requested at hour h and become available only at hour h + 1.
 *      Therefore, during hour h, available[h] = available[h - 1], and an
 *      SLA breach occurs at hour h whenever available[h] < required[h].
 *    - If required[h] <= available[h - 1], scale-down takes effect immediately
 *      (unless a scale-up from h - 1 just arrived, in which case available[h]
 *      is at least required[h - 1] and adjusts to max(required[h], ...)).
 *      Specifically, at hour h, pendingScaleTarget from hour h-1 becomes active:
 *      we track `pendingTarget` requested at hour h-1.
 */
export function simulateAutoScaling(
  hourlyTrafficRps: number[],
  overrideVmTierId?: VmTierId
): ScalingSimulationResult {
  const traffic = hourlyTrafficRps.length === 24 ? hourlyTrafficRps : Array(24).fill(0);
  const tier = overrideVmTierId ? IAAS_VM_TIERS[overrideVmTierId] : selectOptimalVmTier(traffic);

  const effectiveCapacity = tier.capacityRps * SYSTEM_PARAMETERS.TARGET_UTILIZATION;
  const requiredPerHour = traffic.map((rps) => calculateInstancesNeeded(rps, tier.capacityRps));
  const peakRps = Math.max(...traffic, 0);
  const fixedPeakInstances = Math.max(...requiredPerHour, SYSTEM_PARAMETERS.MIN_INSTANCES);

  const hourlyData: HourlyScalingPoint[] = [];
  const slaBreachHours: number[] = [];

  // Track available instances and any scale-up requested in the previous hour
  let currentAvailable = requiredPerHour[0];
  let pendingFromPrevHour: number | null = null;

  for (let hour = 0; hour < 24; hour++) {
    const required = requiredPerHour[hour];

    if (hour > 0) {
      // Apply any scale-up that was triggered in the previous hour (1-hour delay)
      if (pendingFromPrevHour !== null) {
        currentAvailable = Math.max(currentAvailable, pendingFromPrevHour);
        pendingFromPrevHour = null;
      }

      if (required > currentAvailable) {
        // Need more instances: request them now, they will arrive at hour + 1
        pendingFromPrevHour = required;
      } else {
        // Scale-down (or steady state) applies immediately
        currentAvailable = required;
      }
    }

    const available = Math.max(SYSTEM_PARAMETERS.MIN_INSTANCES, currentAvailable);
    const slaBreach = available < required;
    if (slaBreach) {
      slaBreachHours.push(hour);
    }

    const servedCapacity = available * effectiveCapacity;
    const unservedRps = slaBreach ? roundTwo(Math.max(0, traffic[hour] - servedCapacity)) : 0;

    const elasticHourlyCostInr = roundTwo(available * tier.hourlyRateInr);
    const fixedHourlyCostInr = roundTwo(fixedPeakInstances * tier.hourlyRateInr);

    hourlyData.push({
      hour,
      hourLabel: `${String(hour).padStart(2, "0")}:00`,
      trafficRps: traffic[hour],
      requiredInstances: required,
      availableInstances: available,
      fixedPeakInstances,
      slaBreach,
      unservedRps,
      elasticHourlyCostInr,
      fixedHourlyCostInr,
    });
  }

  const totalRequiredInstanceHours = hourlyData.reduce((s, d) => s + d.requiredInstances, 0);
  const totalAvailableInstanceHours = hourlyData.reduce((s, d) => s + d.availableInstances, 0);
  const totalFixedInstanceHours = fixedPeakInstances * 24;

  const overProvisioningWastePct =
    totalFixedInstanceHours > 0
      ? roundTwo(
          ((totalFixedInstanceHours - totalAvailableInstanceHours) / totalFixedInstanceHours) * 100
        )
      : 0;

  const dailyElasticCostInr = roundTwo(
    hourlyData.reduce((s, d) => s + d.elasticHourlyCostInr, 0)
  );
  const dailyFixedCostInr = roundTwo(hourlyData.reduce((s, d) => s + d.fixedHourlyCostInr, 0));

  const daysInMonth = SYSTEM_PARAMETERS.HOURS_PER_MONTH / 24;
  const monthlyElasticCostInr = roundTwo(dailyElasticCostInr * daysInMonth);
  const monthlyFixedCostInr = roundTwo(dailyFixedCostInr * daysInMonth);
  const monthlyMoneySavedInr = roundTwo(Math.max(0, monthlyFixedCostInr - monthlyElasticCostInr));

  return {
    vmTierId: tier.id,
    vmTierName: tier.name,
    instanceCapacityRps: tier.capacityRps,
    effectiveCapacityPerInstanceRps: roundTwo(effectiveCapacity),
    hourlyRateInr: tier.hourlyRateInr,
    peakRps,
    fixedPeakInstances,
    totalRequiredInstanceHours,
    totalAvailableInstanceHours,
    totalFixedInstanceHours,
    overProvisioningWastePct,
    dailyElasticCostInr,
    dailyFixedCostInr,
    monthlyElasticCostInr,
    monthlyFixedCostInr,
    monthlyMoneySavedInr,
    slaBreachHours,
    slaBreachCount: slaBreachHours.length,
    hourlyData,
  };
}

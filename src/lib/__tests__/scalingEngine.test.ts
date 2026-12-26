import { describe, expect, it } from "vitest";
import { simulateAutoScaling } from "@/lib/scalingEngine";
import { validateWorkloadInput } from "@/lib/validation";
import { DEFAULT_WORKLOAD_INPUT } from "@/lib/templates";

describe("scalingEngine & validation", () => {
  it("enforces 1-hour scale-up delay and detects SLA breach hours", () => {
    // 10 req/s for hours 0..4, then sudden spike to 200 req/s at hour 5 on Small VM (70 req/s effective)
    const traffic = Array(24).fill(10);
    traffic[5] = 200; // needs 3 instances, but only 1 available at hour 5 -> SLA breach at hour 5
    traffic[6] = 200; // 3 instances become available at hour 6 -> healthy

    const sim = simulateAutoScaling(traffic, "small");
    expect(sim.hourlyData[5].requiredInstances).toBe(3);
    expect(sim.hourlyData[5].availableInstances).toBe(1);
    expect(sim.hourlyData[5].slaBreach).toBe(true);
    expect(sim.hourlyData[6].availableInstances).toBe(3);
    expect(sim.hourlyData[6].slaBreach).toBe(false);
    expect(sim.slaBreachHours).toContain(5);
    expect(sim.overProvisioningWastePct).toBeGreaterThan(0);
    expect(sim.monthlyMoneySavedInr).toBeGreaterThan(0);
  });

  it("rejects invalid workload inputs", () => {
    const bad = validateWorkloadInput({
      ...DEFAULT_WORKLOAD_INPUT,
      applicationName: "A",
      users: -5,
      hourlyTrafficRps: [10, 20],
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.applicationName).toBeDefined();
    expect(bad.errors.users).toBeDefined();
    expect(bad.errors.hourlyTrafficRps).toBeDefined();
  });
});

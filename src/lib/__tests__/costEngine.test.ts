import { describe, expect, it } from "vitest";
import { calculateInstancesNeeded, calculateMonthlyCostComparison } from "@/lib/costEngine";
import { DEFAULT_WORKLOAD_INPUT } from "@/lib/templates";

describe("costEngine", () => {
  it("calculates instancesNeeded using 70% target utilization and minimum 1 instance", () => {
    // 0 req/s -> minimum 1 instance
    expect(calculateInstancesNeeded(0, 100)).toBe(1);
    // 70 req/s on 100 req/s capacity (effective = 70) -> 1 instance
    expect(calculateInstancesNeeded(70, 100)).toBe(1);
    // 71 req/s on 100 req/s capacity -> ceil(71/70) = 2 instances
    expect(calculateInstancesNeeded(71, 100)).toBe(2);
    // 280 req/s on 400 req/s capacity (effective = 280) -> 1 instance
    expect(calculateInstancesNeeded(280, 400)).toBe(1);
  });

  it("computes all 5 monthly cost options with separate compute, storage, and transfer", () => {
    const result = calculateMonthlyCostComparison({
      ...DEFAULT_WORKLOAD_INPUT,
      users: 1000,
      storageGb: 100,
      dataTransferOutGb: 50,
      hourlyTrafficRps: Array(24).fill(70), // 1 small VM (₹4/hr) or 1 PaaS (₹6/hr)
    });

    expect(result.storageCostInr).toBe(200); // 100 * ₹2
    expect(result.transferCostInr).toBe(250); // 50 * ₹5
    expect(result.options).toHaveLength(5);

    const onDemand = result.options.find((o) => o.id === "on_demand_iaas")!;
    const reserved = result.options.find((o) => o.id === "reserved_iaas")!;
    const paas = result.options.find((o) => o.id === "paas")!;
    const saas = result.options.find((o) => o.id === "saas")!;
    const onPrem = result.options.find((o) => o.id === "on_premise")!;

    // 1 small VM * ₹4 * 720 hrs = ₹2,880 compute
    expect(onDemand.computeCostInr).toBe(2880);
    expect(onDemand.totalMonthlyCostInr).toBe(2880 + 200 + 250);

    // Reserved: 40% off ₹2,880 = ₹1,728 compute
    expect(reserved.computeCostInr).toBe(1728);

    // PaaS: 1 instance * ₹6 * 720 hrs = ₹4,320 compute
    expect(paas.computeCostInr).toBe(4320);

    // SaaS: 1000 users * ₹150 = ₹1,50,000
    expect(saas.computeCostInr).toBe(150000);

    // On-Premise: 240000/36 + 3000 = 9666.67
    expect(onPrem.computeCostInr).toBeCloseTo(9666.67, 2);
  });

  it("handles zero users, zero storage, and zero traffic gracefully", () => {
    const result = calculateMonthlyCostComparison({
      ...DEFAULT_WORKLOAD_INPUT,
      users: 0,
      storageGb: 0,
      dataTransferOutGb: 0,
      hourlyTrafficRps: Array(24).fill(0),
    });

    expect(result.storageCostInr).toBe(0);
    expect(result.transferCostInr).toBe(0);
    const saas = result.options.find((o) => o.id === "saas")!;
    expect(saas.totalMonthlyCostInr).toBe(0);
  });
});

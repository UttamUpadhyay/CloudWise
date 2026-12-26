import { describe, expect, it } from "vitest";
import { recommendCloudArchitecture } from "@/lib/recommendationEngine";
import { DEFAULT_WORKLOAD_INPUT } from "@/lib/templates";

describe("recommendationEngine", () => {
  it("recommends IaaS when OS-level control is required", () => {
    const res = recommendCloudArchitecture({
      ...DEFAULT_WORKLOAD_INPUT,
      osControlRequired: true,
      dataMustStayOnCampus: false,
    });
    expect(res.serviceModel).toBe("IaaS");
    expect(res.deploymentModel).toBe("Public Cloud");
    expect(res.triggeredRuleIds).toContain("SVC-01");
  });

  it("recommends Hybrid Cloud when data must stay on campus and peak > 200 req/s", () => {
    const traffic = Array(24).fill(50);
    traffic[10] = 250;
    const res = recommendCloudArchitecture({
      ...DEFAULT_WORKLOAD_INPUT,
      osControlRequired: false,
      dataMustStayOnCampus: true,
      hourlyTrafficRps: traffic,
    });
    expect(res.serviceModel).toBe("PaaS");
    expect(res.deploymentModel).toBe("Hybrid Cloud");
    expect(res.triggeredRuleIds).toContain("DEP-01");
  });

  it("recommends Private Cloud when data must stay on campus and peak <= 200 req/s", () => {
    const res = recommendCloudArchitecture({
      ...DEFAULT_WORKLOAD_INPUT,
      osControlRequired: false,
      dataMustStayOnCampus: true,
      hourlyTrafficRps: Array(24).fill(100),
    });
    expect(res.deploymentModel).toBe("Private Cloud");
    expect(res.triggeredRuleIds).toContain("DEP-02");
  });

  it("recommends Community Cloud when shared by related organizations", () => {
    const res = recommendCloudArchitecture({
      ...DEFAULT_WORKLOAD_INPUT,
      dataMustStayOnCampus: false,
      sharedByRelatedOrgs: true,
    });
    expect(res.deploymentModel).toBe("Community Cloud");
  });
});

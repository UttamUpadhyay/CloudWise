import { NextResponse } from "next/server";
import { calculateMonthlyCostComparison } from "@/lib/costEngine";
import { recommendCloudArchitecture } from "@/lib/recommendationEngine";
import { simulateAutoScaling } from "@/lib/scalingEngine";
import { validateWorkloadInput } from "@/lib/validation";
import type { WorkloadInput } from "@/types/cloudwise";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<WorkloadInput>;
    const validation = validateWorkloadInput(body);

    if (!validation.valid) {
      return NextResponse.json(
        {
          error: "Invalid workload input",
          details: validation.errors,
        },
        { status: 400 }
      );
    }

    const workload = body as WorkloadInput;
    const recommendation = recommendCloudArchitecture(workload);
    const costComparison = calculateMonthlyCostComparison(workload);
    const scalingSimulation = simulateAutoScaling(
      workload.hourlyTrafficRps,
      costComparison.selectedVmTierId
    );

    return NextResponse.json(
      {
        workload,
        recommendation,
        costComparison,
        scalingSimulation,
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to process workload estimation request",
        message: error instanceof Error ? error.message : "Invalid JSON payload",
      },
      { status: 400 }
    );
  }
}

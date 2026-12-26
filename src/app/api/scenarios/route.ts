import { NextResponse } from "next/server";
import { calculateMonthlyCostComparison } from "@/lib/costEngine";
import { recommendCloudArchitecture } from "@/lib/recommendationEngine";
import { simulateAutoScaling } from "@/lib/scalingEngine";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { validateWorkloadInput } from "@/lib/validation";
import type { WorkloadInput } from "@/types/cloudwise";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error: "Supabase is not configured",
        message:
          "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your environment variables.",
      },
      { status: 503 }
    );
  }

  const { data, error } = await supabase
    .from("scenarios")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Database query failed", message: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ scenarios: data ?? [] }, { status: 200 });
}

export async function POST(request: Request) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error: "Supabase is not configured",
        message:
          "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your environment variables.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      scenario_name?: string;
      workload_inputs?: Partial<WorkloadInput>;
    };

    const scenarioName = body.scenario_name?.trim();
    if (!scenarioName || scenarioName.length < 2 || scenarioName.length > 100) {
      return NextResponse.json(
        { error: "Scenario name must be between 2 and 100 characters." },
        { status: 400 }
      );
    }

    if (!body.workload_inputs) {
      return NextResponse.json({ error: "workload_inputs is required." }, { status: 400 });
    }

    const validation = validateWorkloadInput(body.workload_inputs);
    if (!validation.valid) {
      return NextResponse.json(
        { error: "Invalid workload inputs", details: validation.errors },
        { status: 400 }
      );
    }

    const workload = body.workload_inputs as WorkloadInput;
    const recommendation = recommendCloudArchitecture(workload);
    const cost_breakdown = calculateMonthlyCostComparison(workload);
    const scaling_results = simulateAutoScaling(
      workload.hourlyTrafficRps,
      cost_breakdown.selectedVmTierId
    );

    const { data, error } = await supabase
      .from("scenarios")
      .insert([
        {
          scenario_name: scenarioName,
          workload_inputs: workload,
          recommendation,
          cost_breakdown,
          scaling_results,
        },
      ])
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Failed to save scenario", message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ scenario: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Invalid request payload",
        message: error instanceof Error ? error.message : "Failed to parse JSON",
      },
      { status: 400 }
    );
  }
}

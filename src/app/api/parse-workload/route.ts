import { NextResponse } from "next/server";
import { parseWorkloadFromTextLocal } from "@/lib/aiWorkloadParser";
import { validateWorkloadInput } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { prompt?: string };
    const prompt = body.prompt?.trim();

    if (!prompt || prompt.length < 5) {
      return NextResponse.json(
        { error: "Please provide a workload description (at least 5 characters)." },
        { status: 400 }
      );
    }

    // Use local deterministic parser first; optionally enrich via free Hugging Face API if token is set
    const parsed = parseWorkloadFromTextLocal(prompt);
    const hfToken = process.env.HUGGINGFACE_API_KEY?.trim();

    if (hfToken) {
      try {
        const response = await fetch(
          "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${hfToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              inputs: `Extract JSON with keys applicationName, users (integer), storageGb (integer), dataTransferOutGb (integer), osControlRequired (boolean), dataMustStayOnCampus (boolean) from: "${prompt}". Return ONLY valid JSON.`,
              parameters: { max_new_tokens: 180, return_full_text: false },
            }),
          }
        );

        if (response.ok) {
          const result = (await response.json()) as Array<{ generated_text?: string }>;
          const rawText = result?.[0]?.generated_text ?? "";
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const hfJson = JSON.parse(jsonMatch[0]);
            const candidate = { ...parsed, ...hfJson, hourlyTrafficRps: parsed.hourlyTrafficRps };
            if (validateWorkloadInput(candidate).valid) {
              return NextResponse.json(
                { workload: candidate, source: "huggingface" },
                { status: 200 }
              );
            }
          }
        }
      } catch {
        // Fall back silently to deterministic parser if HF is rate-limited or sleeping
      }
    }

    return NextResponse.json({ workload: parsed, source: "local-nlp" }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}

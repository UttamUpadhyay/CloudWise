import { execSync } from "child_process";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function resolveCommitHash(): string {
  // 1. Vercel automatically injects VERCEL_GIT_COMMIT_SHA during build/runtime
  if (process.env.VERCEL_GIT_COMMIT_SHA) {
    return process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7);
  }

  // 2. Explicit env override if provided
  if (process.env.GIT_COMMIT_SHA) {
    return process.env.GIT_COMMIT_SHA.slice(0, 7);
  }

  // 3. Local Git repository HEAD
  try {
    const hash = execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
    if (hash) return hash;
  } catch {
    // Git CLI unavailable or not a git repo in runtime container
  }

  // 4. Clearly identified development fallback
  return "dev-local-fallback";
}

export async function GET() {
  const rollNo = process.env.ROLL_NUMBER?.trim() || "NOT_CONFIGURED";
  const commit = resolveCommitHash();

  return NextResponse.json(
    {
      status: "ok",
      roll_no: rollNo,
      problem: 2,
      commit,
    },
    { status: 200 }
  );
}

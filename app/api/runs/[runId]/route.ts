import { NextResponse } from "next/server";

import { getRun } from "@/lib/runs";

export const dynamic = "force-dynamic";

// The UI polls this to show the execution live.
export async function GET(_req: Request, { params }: { params: Promise<{ runId: string }> }) {
  const { runId } = await params;
  const run = getRun(runId);
  if (!run) return NextResponse.json({ error: "Run not found" }, { status: 404 });
  return NextResponse.json(run);
}

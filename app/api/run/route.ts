import { NextResponse } from "next/server";

import { inngest } from "@/inngest/client";
import { createRun, failRun } from "@/lib/runs";
import { validateWorkflow, type WFEdge, type WFNode } from "@/lib/workflow";

// Starts a workflow run: validates the graph, then sends an event to Inngest.
export async function POST(req: Request) {
  const body = (await req.json()) as { nodes?: WFNode[]; edges?: WFEdge[] };
  const nodes = body.nodes ?? [];
  const edges = body.edges ?? [];

  const problem = validateWorkflow(nodes, edges);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  const input = nodes.find((n) => n.type === "start")?.data.input ?? "";
  const runId = crypto.randomUUID();
  createRun(runId);
  try {
    await inngest.send({ name: "workflow/run", data: { runId, input, nodes, edges } });
  } catch {
    failRun(runId, "Could not reach Inngest. Is the dev server running (npm run inngest)?");
    return NextResponse.json(
      { error: "Could not reach Inngest. Is the dev server running (npm run inngest)?" },
      { status: 503 }
    );
  }
  return NextResponse.json({ runId });
}

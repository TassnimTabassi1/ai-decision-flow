// Server-side view of a workflow: only what execution needs (no positions, no styling).
export type WFNode = {
  id: string;
  type: "start" | "decision" | "end";
  data: { input?: string; prompt?: string; label?: string };
};
export type WFEdge = { source: string; target: string; sourceHandle?: string | null };
export type RunEventData = { runId: string; input: string; nodes: WFNode[]; edges: WFEdge[] };

export const MAX_STEPS = 50; // protection against infinite loops in a cyclic graph

/** The node reached by following `handle` ("next", "yes" or "no") out of `sourceId`, or null. */
export function nextNodeId(edges: WFEdge[], sourceId: string, handle: "next" | "yes" | "no"): string | null {
  const edge = edges.find((e) => e.source === sourceId && (e.sourceHandle ?? "next") === handle);
  return edge ? edge.target : null;
}

/** Returns an error message if the workflow cannot run, or null if it is fine. */
export function validateWorkflow(nodes: WFNode[], edges: WFEdge[]): string | null {
  const starts = nodes.filter((n) => n.type === "start");
  if (starts.length !== 1) return "The workflow needs exactly one Start node.";
  if (!(starts[0].data.input ?? "").trim()) return "The Start node input is empty.";
  if (!nextNodeId(edges, starts[0].id, "next")) return "Connect the Start node to a first decision.";
  const emptyDecision = nodes.find((n) => n.type === "decision" && !(n.data.prompt ?? "").trim());
  if (emptyDecision) return "A decision node has an empty question.";
  return null;
}

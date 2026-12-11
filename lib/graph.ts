import { MarkerType, type Edge, type Node } from "@xyflow/react";

// ---- Node and edge types of the editor ----
export type NodeStatus = "idle" | "running" | "yes" | "no" | "done" | "error";

export type StartData = { input: string; status?: NodeStatus };
export type DecisionData = { prompt: string; status?: NodeStatus };
export type EndData = { label: string; status?: NodeStatus };

export type StartNodeType = Node<StartData, "start">;
export type DecisionNodeType = Node<DecisionData, "decision">;
export type EndNodeType = Node<EndData, "end">;
export type FlowNode = StartNodeType | DecisionNodeType | EndNodeType;

// YES path, NO path, and the plain "next" edge that leaves the Start node.
export type EdgeKind = "yes" | "no" | "next";
export type FlowEdge = Edge<{ kind: EdgeKind }>;

export const EDGE_COLORS: Record<EdgeKind, string> = { yes: "#16a34a", no: "#dc2626", next: "#64748b" };

export function edgeKindFromHandle(handle: string | null | undefined): EdgeKind {
  return handle === "yes" ? "yes" : handle === "no" ? "no" : "next";
}

export function makeEdge(source: string, sourceHandle: string | null | undefined, target: string): FlowEdge {
  const kind = edgeKindFromHandle(sourceHandle);
  return {
    id: `e-${source}-${kind}`, // one edge per source handle: a node has one YES and one NO
    source,
    sourceHandle: sourceHandle ?? null,
    target,
    type: kind,
    data: { kind },
    markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLORS[kind] },
  };
}

// ---- Example workflow (the one from the assignment) ----
export const exampleNodes: FlowNode[] = [
  { id: "start", type: "start", position: { x: 260, y: 0 },
    data: { input: "Hi, I was charged twice for my last invoice. Can you help me get a refund?" } },
  { id: "q1", type: "decision", position: { x: 240, y: 190 }, data: { prompt: "Is this a support request?" } },
  { id: "support", type: "end", position: { x: 40, y: 420 }, data: { label: "Support Node" } },
  { id: "q2", type: "decision", position: { x: 440, y: 400 },
    data: { prompt: "Is the person interested in buying something or asking about prices?" } },
  { id: "sales", type: "end", position: { x: 300, y: 640 }, data: { label: "Sales Node" } },
  { id: "general", type: "end", position: { x: 600, y: 640 }, data: { label: "General Inbox" } },
];

export const exampleEdges: FlowEdge[] = [
  makeEdge("start", "next", "q1"),
  makeEdge("q1", "yes", "support"),
  makeEdge("q1", "no", "q2"),
  makeEdge("q2", "yes", "sales"),
  makeEdge("q2", "no", "general"),
];

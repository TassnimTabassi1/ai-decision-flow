import { Badge } from "@/components/ui/badge";
import type { NodeStatus } from "@/lib/graph";

// Visual execution state of a node: border/ring colours + a small badge.
export const STATUS_CLASSES: Record<NodeStatus, string> = {
  idle: "",
  running: "border-amber-400! ring-4 ring-amber-200 animate-pulse",
  yes: "border-green-500! ring-2 ring-green-200",
  no: "border-red-500! ring-2 ring-red-200",
  done: "border-violet-500! ring-4 ring-violet-200",
  error: "border-red-600! bg-red-50! ring-2 ring-red-300",
};

const LABELS: Record<NodeStatus, string> = {
  idle: "",
  running: "running…",
  yes: "YES",
  no: "NO",
  done: "reached",
  error: "error",
};

const BADGE_CLASSES: Record<NodeStatus, string> = {
  idle: "",
  running: "bg-amber-100 text-amber-800",
  yes: "bg-green-600 text-white",
  no: "bg-red-600 text-white",
  done: "bg-violet-600 text-white",
  error: "bg-red-700 text-white",
};

export function StatusBadge({ status }: { status?: NodeStatus }) {
  if (!status || status === "idle") return null;
  return <Badge className={`ml-auto border-transparent ${BADGE_CLASSES[status]}`}>{LABELS[status]}</Badge>;
}

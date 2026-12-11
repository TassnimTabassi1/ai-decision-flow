"use client";

import { Handle, Position, useReactFlow, type NodeProps } from "@xyflow/react";
import { GitBranch } from "lucide-react";

import { Textarea } from "@/components/ui/textarea";
import type { DecisionNodeType } from "@/lib/graph";
import { EDGE_COLORS } from "@/lib/graph";
import { cn } from "@/lib/utils";
import { STATUS_CLASSES, StatusBadge } from "@/components/flow/status";

export function DecisionNode({ id, data, selected }: NodeProps<DecisionNodeType>) {
  const { updateNodeData } = useReactFlow();
  return (
    <div className={cn("w-64 rounded-lg border-2 border-blue-300 bg-white shadow-sm transition-all", selected && "ring-2 ring-blue-400", STATUS_CLASSES[data.status ?? "idle"])}>
      <Handle type="target" position={Position.Top} />
      <div className="flex items-center gap-2 border-b px-3 py-2 text-xs font-semibold">
        <GitBranch className="size-4 text-blue-600" /> AI decision (YES / NO)
        <StatusBadge status={data.status} />
      </div>
      <div className="p-2">
        <Textarea
          className="nodrag nowheel text-xs"
          rows={2}
          value={data.prompt}
          placeholder="Ask a YES/NO question about the input"
          onChange={(e) => updateNodeData(id, { prompt: e.target.value })}
        />
      </div>
      <div className="flex justify-between px-6 pb-2 text-[10px] font-bold">
        <span style={{ color: EDGE_COLORS.yes }}>YES</span>
        <span style={{ color: EDGE_COLORS.no }}>NO</span>
      </div>
      <Handle type="source" position={Position.Bottom} id="yes" style={{ left: "25%", background: EDGE_COLORS.yes }} />
      <Handle type="source" position={Position.Bottom} id="no" style={{ left: "75%", background: EDGE_COLORS.no }} />
    </div>
  );
}

"use client";

import { Handle, Position, useReactFlow, type NodeProps } from "@xyflow/react";
import { Play } from "lucide-react";

import { Textarea } from "@/components/ui/textarea";
import type { StartNodeType } from "@/lib/graph";
import { cn } from "@/lib/utils";
import { STATUS_CLASSES, StatusBadge } from "@/components/flow/status";

export function StartNode({ id, data, selected }: NodeProps<StartNodeType>) {
  const { updateNodeData } = useReactFlow();
  return (
    <div className={cn("w-72 rounded-lg border-2 border-slate-400 bg-slate-50 shadow-sm transition-all", selected && "ring-2 ring-blue-400", STATUS_CLASSES[data.status ?? "idle"])}>
      <div className="flex items-center gap-2 border-b px-3 py-2 text-xs font-semibold">
        <Play className="size-4" /> Start: workflow input
        <StatusBadge status={data.status} />
      </div>
      <div className="p-2">
        <Textarea
          className="nodrag nowheel bg-white text-xs"
          rows={3}
          value={data.input}
          placeholder="The text the workflow will decide about (e.g. a customer message)"
          onChange={(e) => updateNodeData(id, { input: e.target.value })}
        />
      </div>
      <Handle type="source" position={Position.Bottom} id="next" />
    </div>
  );
}

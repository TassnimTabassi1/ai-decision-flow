"use client";

import { Handle, Position, useReactFlow, type NodeProps } from "@xyflow/react";
import { Flag } from "lucide-react";

import { Input } from "@/components/ui/input";
import type { EndNodeType } from "@/lib/graph";
import { cn } from "@/lib/utils";
import { STATUS_CLASSES, StatusBadge } from "@/components/flow/status";

export function EndNode({ id, data, selected }: NodeProps<EndNodeType>) {
  const { updateNodeData } = useReactFlow();
  return (
    <div className={cn("w-52 rounded-lg border-2 border-violet-300 bg-violet-50 shadow-sm transition-all", selected && "ring-2 ring-blue-400", STATUS_CLASSES[data.status ?? "idle"])}>
      <Handle type="target" position={Position.Top} />
      <div className="flex items-center gap-2 border-b px-3 py-2 text-xs font-semibold">
        <Flag className="size-4 text-violet-600" /> End: result
        <StatusBadge status={data.status} />
      </div>
      <div className="p-2">
        <Input
          className="nodrag h-8 bg-white text-xs"
          value={data.label}
          placeholder="Result name, e.g. Support Node"
          onChange={(e) => updateNodeData(id, { label: e.target.value })}
        />
      </div>
    </div>
  );
}

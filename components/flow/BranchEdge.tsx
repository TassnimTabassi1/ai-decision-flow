"use client";

import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from "@xyflow/react";

import { EDGE_COLORS, type FlowEdge } from "@/lib/graph";

// One component for the 3 edge types: YES (green), NO (red), next (grey).
export function BranchEdge(props: EdgeProps<FlowEdge>) {
  const { id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, markerEnd, style } = props;
  const [path, labelX, labelY] = getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition });
  const kind = data?.kind ?? "next";
  const color = EDGE_COLORS[kind];
  return (
    <>
      <BaseEdge id={id} path={path} markerEnd={markerEnd} style={{ stroke: color, strokeWidth: 2, ...style }} />
      {kind !== "next" && (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan pointer-events-none absolute rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`, background: color }}
          >
            {kind.toUpperCase()}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

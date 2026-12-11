"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type EdgeTypes,
  type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Flag, GitBranch, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BranchEdge } from "@/components/flow/BranchEdge";
import { DecisionNode } from "@/components/flow/DecisionNode";
import { EndNode } from "@/components/flow/EndNode";
import { StartNode } from "@/components/flow/StartNode";
import { exampleEdges, exampleNodes, makeEdge, type FlowEdge, type FlowNode } from "@/lib/graph";

// Defined outside the component so React Flow does not re-create them on every render.
const nodeTypes: NodeTypes = { start: StartNode, decision: DecisionNode, end: EndNode };
const edgeTypes: EdgeTypes = { yes: BranchEdge, no: BranchEdge, next: BranchEdge };

const STORAGE_KEY = "ai-decision-flow:graph";

export function FlowEditor() {
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>(exampleNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdge>(exampleEdges);
  const [loaded, setLoaded] = useState(false);

  // Load the graph saved in this browser (once, after the first render).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const graph = JSON.parse(saved) as { nodes: FlowNode[]; edges: FlowEdge[] };
        setNodes(graph.nodes);
        setEdges(graph.edges);
      }
    } catch {
      /* storage unavailable or broken data: keep the example */
    }
    setLoaded(true);
  }, [setNodes, setEdges]);

  // Autosave every change locally.
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ nodes, edges }));
    } catch {
      /* ignore */
    }
  }, [nodes, edges, loaded]);

  // Connecting a handle: YES / NO / next decides the edge type.
  // A handle can only have one outgoing edge, so a new connection replaces the old one.
  const onConnect = useCallback(
    (c: Connection) => {
      setEdges((eds) =>
        addEdge(
          makeEdge(c.source, c.sourceHandle, c.target),
          eds.filter((e) => !(e.source === c.source && (e.sourceHandle ?? "next") === (c.sourceHandle ?? "next")))
        )
      );
    },
    [setEdges]
  );

  const addNode = (type: "decision" | "end") => {
    const id = `${type}-${Date.now()}`;
    const position = { x: 100 + Math.random() * 300, y: 100 + Math.random() * 300 };
    const node: FlowNode =
      type === "decision"
        ? { id, type, position, data: { prompt: "" } }
        : { id, type, position, data: { label: "New result" } };
    setNodes((nds) => [...nds, node]);
  };

  const resetExample = () => {
    setNodes(exampleNodes);
    setEdges(exampleEdges);
  };

  return (
    <div className="flex h-screen flex-col">
      <header className="flex flex-wrap items-center gap-2 border-b px-4 py-2">
        <h1 className="mr-4 text-lg font-semibold">AI Decision Flow</h1>
        <Button variant="outline" size="sm" onClick={() => addNode("decision")}>
          <GitBranch /> Add decision
        </Button>
        <Button variant="outline" size="sm" onClick={() => addNode("end")}>
          <Flag /> Add end
        </Button>
        <Button variant="ghost" size="sm" onClick={resetExample}>
          <RotateCcw /> Reset example
        </Button>
        <span className="ml-auto text-xs text-muted-foreground">
          Drag from a handle to connect · select + Backspace to delete · saved automatically
        </span>
      </header>
      <div className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
        >
          <Background />
          <Controls />
          <MiniMap />
        </ReactFlow>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { Download, Flag, FolderOpen, GitBranch, Loader2, Play, RotateCcw, Save, Upload, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BranchEdge } from "@/components/flow/BranchEdge";
import { DecisionNode } from "@/components/flow/DecisionNode";
import { EndNode } from "@/components/flow/EndNode";
import { LogsPanel, type HistoryEntry } from "@/components/flow/LogsPanel";
import { StartNode } from "@/components/flow/StartNode";
import {
  exampleEdges,
  exampleNodes,
  makeEdge,
  type FlowEdge,
  type FlowNode,
  type NodeStatus,
} from "@/lib/graph";
import type { RunState } from "@/lib/runs";

// Defined outside the component so React Flow does not re-create them on every render.
const nodeTypes: NodeTypes = { start: StartNode, decision: DecisionNode, end: EndNode };
const edgeTypes: EdgeTypes = { yes: BranchEdge, no: BranchEdge, next: BranchEdge };

const AUTOSAVE_KEY = "ai-decision-flow:graph";
const SAVED_KEY = "ai-decision-flow:saved";
const HISTORY_KEY = "ai-decision-flow:history";

type Graph = { nodes: FlowNode[]; edges: FlowEdge[] };

// Remove the run status before saving/exporting: it is display-only.
function cleanGraph(nodes: FlowNode[], edges: FlowEdge[]): Graph {
  return {
    nodes: nodes.map((n) => ({ ...n, selected: false, data: { ...n.data, status: undefined } }) as FlowNode),
    edges: edges.map((e) => ({ ...e, selected: false, animated: false, style: undefined })),
  };
}

function isGraph(value: unknown): value is Graph {
  const g = value as Graph;
  return !!g && Array.isArray(g.nodes) && Array.isArray(g.edges);
}

function readStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or unavailable: ignore */
  }
}

export function FlowEditor() {
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>(exampleNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdge>(exampleEdges);
  const [loaded, setLoaded] = useState(false);
  const [run, setRun] = useState<RunState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const savedRuns = useRef<Set<string>>(new Set());
  const running = run?.status === "queued" || run?.status === "running";

  // ---- Load graph + history saved in this browser ----
  useEffect(() => {
    const graph = readStorage<Graph>(AUTOSAVE_KEY);
    if (isGraph(graph)) {
      setNodes(graph.nodes);
      setEdges(graph.edges);
    }
    setHistory(readStorage<HistoryEntry[]>(HISTORY_KEY) ?? []);
    setLoaded(true);
  }, [setNodes, setEdges]);

  // ---- Autosave every change ----
  useEffect(() => {
    if (loaded) writeStorage(AUTOSAVE_KEY, cleanGraph(nodes, edges));
  }, [nodes, edges, loaded]);

  const flash = (message: string) => {
    setNotice(message);
    setTimeout(() => setNotice(null), 2500);
  };

  // ---- Editing ----
  // The handle decides the edge type (YES / NO / next). One outgoing edge per handle.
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

  const loadGraph = (graph: Graph) => {
    setRun(null);
    setNodes(graph.nodes);
    setEdges(graph.edges);
  };

  // ---- Save / load (browser) ----
  const saveWorkflow = () => {
    writeStorage(SAVED_KEY, cleanGraph(nodes, edges));
    flash("Workflow saved in this browser.");
  };
  const loadWorkflow = () => {
    const graph = readStorage<Graph>(SAVED_KEY);
    if (!isGraph(graph)) return setError("No saved workflow yet. Click “Save” first.");
    loadGraph(graph);
    flash("Saved workflow loaded.");
  };

  // ---- JSON export / import ----
  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ version: 1, ...cleanGraph(nodes, edges) }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "workflow.json";
    a.click();
    URL.revokeObjectURL(url);
  };
  const importJson = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!isGraph(parsed)) throw new Error("missing nodes/edges");
      loadGraph(parsed);
      flash(`Imported ${file.name}.`);
    } catch {
      setError("This file is not a valid workflow JSON (it needs \"nodes\" and \"edges\").");
    }
  };

  // ---- Run with Inngest ----
  const runWorkflow = async () => {
    setError(null);
    const payload = {
      nodes: nodes.map((n) => ({ id: n.id, type: n.type, data: { ...n.data, status: undefined } })),
      edges: edges.map((e) => ({ source: e.source, target: e.target, sourceHandle: e.sourceHandle })),
    };
    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) return setError(body.error ?? "Could not start the run.");
      setRun({ id: body.runId, status: "queued", createdAt: Date.now(), currentNodeId: null, steps: [] });
    } catch {
      setError("Could not reach the server. Is `npm run dev` running?");
    }
  };

  // Poll the run state while it runs.
  useEffect(() => {
    if (!run || !running) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/runs/${run.id}`);
        if (res.ok) setRun(await res.json());
      } catch {
        /* temporary network error: try again on next tick */
      }
    }, 800);
    return () => clearInterval(timer);
  }, [run, running]);

  // When a run ends, add it to the history (once).
  useEffect(() => {
    if (!run || running || savedRuns.current.has(run.id)) return;
    savedRuns.current.add(run.id);
    const entry: HistoryEntry = {
      id: run.id,
      at: run.createdAt,
      status: run.status,
      result: run.result,
      error: run.error,
      steps: run.steps.length,
      durationMs: run.finishedAt ? run.finishedAt - run.createdAt : undefined,
    };
    setHistory((h) => {
      const next = [entry, ...h].slice(0, 20);
      writeStorage(HISTORY_KEY, next);
      return next;
    });
  }, [run, running]);

  const clearHistory = () => {
    setHistory([]);
    writeStorage(HISTORY_KEY, []);
  };

  // ---- Visual execution state ----
  const nodeStatus = useMemo(() => {
    const status = new Map<string, NodeStatus>();
    for (const s of run?.steps ?? []) {
      if (s.status === "running") status.set(s.nodeId, "running");
      else if (s.status === "error") status.set(s.nodeId, "error");
      else if (s.kind === "end") status.set(s.nodeId, "done");
      else if (s.answer) status.set(s.nodeId, s.answer === "YES" ? "yes" : "no");
    }
    return status;
  }, [run]);

  // Edges actually taken by the run: Start -> first node, then the YES/NO edge chosen at each decision.
  const takenEdges = useMemo(() => {
    const taken = new Set<string>();
    if (!run || run.steps.length === 0) return taken;
    const start = nodes.find((n) => n.type === "start");
    for (const e of edges) {
      if (start && e.source === start.id) taken.add(e.id);
      const step = run.steps.find((s) => s.nodeId === e.source && s.answer);
      if (step && e.data?.kind === step.answer?.toLowerCase()) taken.add(e.id);
    }
    return taken;
  }, [run, nodes, edges]);

  const displayNodes = useMemo(
    () => nodes.map((n) => ({ ...n, data: { ...n.data, status: nodeStatus.get(n.id) ?? "idle" } }) as FlowNode),
    [nodes, nodeStatus]
  );
  const displayEdges = useMemo(
    () =>
      edges.map((e) => {
        if (!run) return e;
        const taken = takenEdges.has(e.id);
        return { ...e, animated: taken, style: taken ? { strokeWidth: 4 } : { opacity: 0.3 } };
      }),
    [edges, run, takenEdges]
  );

  return (
    <div className="flex h-screen flex-col">
      <header className="flex flex-wrap items-center gap-2 border-b px-4 py-2">
        <h1 className="mr-3 text-lg font-semibold">AI Decision Flow</h1>
        <Button variant="outline" size="sm" onClick={() => addNode("decision")}>
          <GitBranch /> Add decision
        </Button>
        <Button variant="outline" size="sm" onClick={() => addNode("end")}>
          <Flag /> Add end
        </Button>
        <Button size="sm" onClick={runWorkflow} disabled={running}>
          {running ? <Loader2 className="animate-spin" /> : <Play />} {running ? "Running…" : "Run workflow"}
        </Button>
        <div className="mx-2 h-6 w-px bg-border" />
        <Button variant="ghost" size="sm" onClick={saveWorkflow}>
          <Save /> Save
        </Button>
        <Button variant="ghost" size="sm" onClick={loadWorkflow}>
          <FolderOpen /> Load
        </Button>
        <Button variant="ghost" size="sm" onClick={exportJson}>
          <Download /> Export JSON
        </Button>
        <Button variant="ghost" size="sm" onClick={() => fileInput.current?.click()}>
          <Upload /> Import JSON
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) importJson(file);
            e.target.value = "";
          }}
        />
        <Button variant="ghost" size="sm" onClick={() => loadGraph({ nodes: exampleNodes, edges: exampleEdges })}>
          <RotateCcw /> Reset example
        </Button>
        {notice && <span className="ml-auto text-xs text-green-700">{notice}</span>}
      </header>

      {error && (
        <div className="flex items-center gap-2 border-b bg-red-50 px-4 py-2 text-sm text-red-700">
          <span className="flex-1">{error}</span>
          <Button variant="ghost" size="icon" className="size-7" onClick={() => setError(null)} aria-label="Dismiss">
            <X />
          </Button>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <div className="flex-1">
          <ReactFlow
            nodes={displayNodes}
            edges={displayEdges}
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
        <LogsPanel run={run} history={history} onClearHistory={clearHistory} />
      </div>
    </div>
  );
}

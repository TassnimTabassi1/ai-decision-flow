"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Flag, GitBranch, Loader2, RotateCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { RunState } from "@/lib/runs";
import { cn } from "@/lib/utils";

export type HistoryEntry = {
  id: string;
  at: number;
  status: RunState["status"];
  result?: string;
  error?: string;
  steps: number;
  durationMs?: number;
};

function fmtMs(ms?: number) {
  if (ms === undefined) return "";
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
}

const RUN_BADGE: Record<RunState["status"], string> = {
  queued: "bg-slate-200 text-slate-800",
  running: "bg-amber-100 text-amber-800",
  done: "bg-green-600 text-white",
  failed: "bg-red-600 text-white",
};

export function LogsPanel({ run, history, onClearHistory }: { run: RunState | null; history: HistoryEntry[]; onClearHistory: () => void }) {
  const [tab, setTab] = useState<"logs" | "history">("logs");

  return (
    <aside className="flex w-96 shrink-0 flex-col border-l bg-white">
      <div className="flex gap-1 border-b p-2">
        <Button size="sm" variant={tab === "logs" ? "secondary" : "ghost"} onClick={() => setTab("logs")}>
          Execution logs
        </Button>
        <Button size="sm" variant={tab === "history" ? "secondary" : "ghost"} onClick={() => setTab("history")}>
          History ({history.length})
        </Button>
      </div>

      {tab === "logs" && (
        <div className="flex-1 overflow-auto p-3 text-sm">
          {!run && <p className="text-muted-foreground">Press “Run workflow” to see each step here, in execution order.</p>}
          {run && (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge className={cn("border-transparent", RUN_BADGE[run.status])}>
                  {run.status === "running" || run.status === "queued" ? <Loader2 className="size-3 animate-spin" /> : null}
                  {run.status}
                </Badge>
                <span className="font-mono text-xs text-muted-foreground">run {run.id.slice(0, 8)}</span>
                {run.finishedAt && <span className="text-xs text-muted-foreground">{fmtMs(run.finishedAt - run.createdAt)}</span>}
              </div>
              {run.result && (
                <p className="mb-3 rounded-md bg-violet-50 p-2">
                  <span className="font-semibold">Result:</span> {run.result}
                </p>
              )}
              {run.error && (
                <p className="mb-3 rounded-md bg-red-50 p-2 text-red-700">
                  <span className="font-semibold">Failed:</span> {run.error}
                </p>
              )}
              <ol className="space-y-2">
                {run.steps.map((s) => (
                  <li key={s.index} className="rounded-md border p-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-mono">#{s.index + 1}</span>
                      {s.kind === "decision" ? <GitBranch className="size-3" /> : <Flag className="size-3" />}
                      <span>{s.kind === "decision" ? "AI decision" : "End"}</span>
                      <span className="ml-auto">{fmtMs(s.durationMs)}</span>
                    </div>
                    <div className="mt-1 flex items-start gap-2">
                      <span className="flex-1">{s.title}</span>
                      {s.status === "running" && <Loader2 className="size-4 animate-spin text-amber-600" />}
                      {s.answer && (
                        <Badge className={cn("border-transparent text-white", s.answer === "YES" ? "bg-green-600" : "bg-red-600")}>
                          {s.answer}
                        </Badge>
                      )}
                      {s.kind === "end" && s.status === "done" && <CheckCircle2 className="size-4 text-violet-600" />}
                    </div>
                    {s.attempt > 1 && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-amber-700">
                        <RotateCw className="size-3" /> retried by Inngest (attempt {s.attempt})
                      </p>
                    )}
                    {s.error && (
                      <p className="mt-1 flex items-start gap-1 text-xs text-red-700">
                        <AlertTriangle className="mt-0.5 size-3 shrink-0" /> {s.error}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      )}

      {tab === "history" && (
        <div className="flex-1 overflow-auto p-3 text-sm">
          {history.length === 0 && <p className="text-muted-foreground">No runs yet.</p>}
          <ul className="space-y-2">
            {history.map((h) => (
              <li key={h.id} className="rounded-md border p-2">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{new Date(h.at).toLocaleString()}</span>
                  <Badge className={cn("ml-auto border-transparent", RUN_BADGE[h.status])}>{h.status}</Badge>
                </div>
                <p className="mt-1">{h.result ?? h.error ?? "—"}</p>
                <p className="text-xs text-muted-foreground">
                  {h.steps} steps {h.durationMs !== undefined ? `· ${fmtMs(h.durationMs)}` : ""}
                </p>
              </li>
            ))}
          </ul>
          {history.length > 0 && (
            <Button className="mt-3" size="sm" variant="ghost" onClick={onClearHistory}>
              Clear history
            </Button>
          )}
        </div>
      )}
    </aside>
  );
}

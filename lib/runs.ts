// In-memory record of each run, updated by the Inngest function and read by the UI (polling).
// Kept on globalThis so every route of the Next.js dev server shares the same Map.

export type StepLog = {
  index: number;
  nodeId: string;
  kind: "decision" | "end";
  title: string; // the question, or the end label
  status: "running" | "done" | "error";
  answer?: "YES" | "NO";
  attempt: number;
  startedAt: number;
  durationMs?: number;
  error?: string;
};

export type RunState = {
  id: string;
  status: "queued" | "running" | "done" | "failed";
  createdAt: number;
  finishedAt?: number;
  currentNodeId: string | null;
  steps: StepLog[];
  result?: string;
  error?: string;
};

const g = globalThis as typeof globalThis & { __flowRuns?: Map<string, RunState> };
if (!g.__flowRuns) g.__flowRuns = new Map();
const runs = g.__flowRuns;

export function createRun(id: string): RunState {
  const run: RunState = { id, status: "queued", createdAt: Date.now(), currentNodeId: null, steps: [] };
  runs.set(id, run);
  return run;
}

export function getRun(id: string): RunState | undefined {
  return runs.get(id);
}

export function startStep(runId: string, s: { index: number; nodeId: string; kind: StepLog["kind"]; title: string }) {
  const run = runs.get(runId);
  if (!run) return;
  run.status = "running";
  run.currentNodeId = s.nodeId;
  const existing = run.steps.find((x) => x.index === s.index);
  if (existing) {
    // Inngest is retrying this step
    existing.attempt += 1;
    existing.status = "running";
    existing.error = undefined;
    existing.startedAt = Date.now();
  } else {
    run.steps.push({ ...s, status: "running", attempt: 1, startedAt: Date.now() });
  }
}

export function finishStep(runId: string, index: number, answer?: "YES" | "NO") {
  const step = runs.get(runId)?.steps.find((x) => x.index === index);
  if (!step) return;
  step.status = "done";
  step.answer = answer;
  step.durationMs = Date.now() - step.startedAt;
}

export function failStep(runId: string, index: number, error: string) {
  const step = runs.get(runId)?.steps.find((x) => x.index === index);
  if (!step) return;
  step.status = "error";
  step.error = error;
  step.durationMs = Date.now() - step.startedAt;
}

export function finishRun(runId: string, result: string) {
  const run = runs.get(runId);
  if (!run) return;
  run.status = "done";
  run.result = result;
  run.currentNodeId = null;
  run.finishedAt = Date.now();
}

export function failRun(runId: string, error: string) {
  const run = runs.get(runId);
  if (!run) return;
  run.status = "failed";
  run.error = error;
  run.finishedAt = Date.now();
}

import { inngest } from "./client";
import { askYesNo } from "@/lib/llm";
import { failRun, failStep, finishRun, finishStep, startStep } from "@/lib/runs";
import { MAX_STEPS, nextNodeId, type RunEventData } from "@/lib/workflow";

// Phase 1: a tiny function to prove the Inngest dev server can see and run our functions.
export const helloWorld = inngest.createFunction(
  { id: "hello-world" },
  { event: "test/hello" },
  async ({ event, step }) => {
    await step.sleep("wait-a-moment", "1s");
    return { message: `Hello ${event.data?.name ?? "world"}!` };
  }
);

// Phase 3: run a YES/NO workflow. Every node is one Inngest step.
export const runWorkflow = inngest.createFunction(
  {
    id: "run-workflow",
    retries: 2, // a failed step (timeout, bad answer...) is retried up to 2 times by Inngest
    onFailure: async ({ event, error }) => {
      const data = event.data.event.data as RunEventData;
      failRun(data.runId, error.message);
    },
  },
  { event: "workflow/run" },
  async ({ event, step }) => {
    const { runId, input, nodes, edges } = event.data as RunEventData;
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const start = nodes.find((n) => n.type === "start");

    let currentId = start ? nextNodeId(edges, start.id, "next") : null;
    let result = "No End node was reached";
    const path: string[] = [];

    for (let i = 0; currentId && i < MAX_STEPS; i++) {
      const node = byId.get(currentId);
      if (!node) break;

      if (node.type === "end") {
        const label = node.data.label || "End";
        await step.run(`step-${i}-end-${node.id}`, async () => {
          startStep(runId, { index: i, nodeId: node.id, kind: "end", title: label });
          finishStep(runId, i);
          return label;
        });
        path.push(label);
        result = label;
        break;
      }

      const question = node.data.prompt ?? "";
      // The LLM call happens inside step.run: Inngest records the answer, so a retry or a
      // replay never asks the model twice for a step that already succeeded.
      const answer = await step.run(`step-${i}-decide-${node.id}`, async () => {
        startStep(runId, { index: i, nodeId: node.id, kind: "decision", title: question });
        try {
          const a = await askYesNo(question, input);
          finishStep(runId, i, a);
          return a;
        } catch (err) {
          failStep(runId, i, err instanceof Error ? err.message : String(err));
          throw err;
        }
      });

      path.push(`${question} -> ${answer}`);
      currentId = nextNodeId(edges, node.id, answer === "YES" ? "yes" : "no");
      if (!currentId) result = `Stopped: no ${answer} edge after "${question}"`;
    }

    await step.run("finish", async () => {
      finishRun(runId, result);
      return result;
    });
    return { result, path };
  }
);

export const functions = [helloWorld, runWorkflow];

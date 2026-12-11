# AI Decision Flow

A visual AI workflow builder. Each node is an AI decision step that answers **YES** or **NO**; the answer chooses which edge the workflow follows next. The flow is drawn with **React Flow** and executed step by step with **Inngest**.

**Stack:** Next.js (App Router, TypeScript) · React Flow (`@xyflow/react`) · Inngest · OpenAI SDK (any OpenAI-compatible provider, e.g. OpenRouter) · shadcn/ui + Tailwind CSS

## Run it

Requirements: Node.js 20+.

~~~bash
npm install
cp .env.example .env.local     # then put your LLM key in .env.local
npm run dev                     # terminal 1 -> http://localhost:3000
npm run inngest                 # terminal 2 -> Inngest dev server, http://localhost:8288
~~~

Environment variables (`.env.local`, git-ignored):

| Variable | Meaning |
|---|---|
| `LLM_BASE_URL` | OpenAI-compatible API URL (OpenRouter: `https://openrouter.ai/api/v1`) |
| `LLM_API_KEY` | API key |
| `LLM_MODEL` | model name (e.g. `openrouter/free`) |
| `INNGEST_DEV` | `1` = use the local Inngest dev server, no account needed |

## The editor (Phase 2)

- **Start node**: the input text the workflow decides about (for example a customer message).
- **AI decision node**: an editable YES/NO question, with a green **YES** handle and a red **NO** handle.
- **End node**: a named result (for example "Support Node").
- **Edges**: three edge types, `yes` (green), `no` (red) and `next` (grey, from Start). Each handle has at most one outgoing edge: connecting it again replaces the old edge.
- The graph is **saved automatically** in the browser (localStorage) and reloaded on the next visit. "Reset example" restores the demo flow.

## How execution works (Phase 3)

1. **Run workflow** sends the graph (nodes and edges, without positions) to `POST /api/run`.
2. The API validates it (one Start node with an input, connected; no empty question) and sends the Inngest event `workflow/run`.
3. The Inngest function `run-workflow` starts at the node after Start and walks the graph:
   - **AI decision node** → one Inngest step: `step.run("step-<i>-decide-<nodeId>")` sends the question + input to the LLM. The model must answer only `YES` or `NO` (anything else is an error, and Inngest retries the step).
   - the answer picks the edge: `YES` → the green edge, `NO` → the red edge;
   - **End node** → one last step, and the run stops with that result.
4. Every step updates the run state (execution order, answer, duration, attempts). The UI polls `GET /api/runs/<runId>` to show it.

Example: *"Is this a support request?"* → `YES` → **Support Node**, `NO` → next question → **Sales Node** or **General Inbox**.

Because the LLM call is inside `step.run`, Inngest stores each answer: if a later step fails and is retried, the earlier steps are **not** sent to the model again.

## Polish (Phase 4)

Seven improvements (the assignment asks for at least 3):

| Feature | What it does |
|---|---|
| **Visual execution state** | while a run is going, each node shows its state: running (amber, pulsing), YES (green), NO (red), reached End (violet), error (red) |
| **Animated active edges** | the edges the run actually took are animated and thicker; the others fade |
| **Execution logs panel** | right-hand panel: every step in execution order, with question, YES/NO answer, duration, retries and errors |
| **Save / load workflows** | "Save" stores the workflow in the browser, "Load" restores it (plus automatic autosave) |
| **JSON export / import** | download the workflow as `workflow.json` and import it again |
| **Error handling + retry failed nodes** | clear messages (invalid graph, Inngest not running, model did not answer YES/NO); a failed step is **retried by Inngest** up to 2 times and the panel shows the attempt number; if it still fails the run is marked *failed* |
| **Execution history** | the last 20 runs (time, result, number of steps, duration), kept in the browser |

## Project structure

~~~
app/
  page.tsx              the editor page
  api/inngest/route.ts  Inngest endpoint (the dev server calls it)
  api/run/route.ts      POST: validate the graph, send the "workflow/run" event
  api/runs/[runId]/     GET: live state of a run (polled by the UI)
components/ui/          shadcn components (button, input, textarea, badge, card)
components/flow/        FlowEditor, StartNode, DecisionNode, EndNode, BranchEdge, LogsPanel, status
lib/graph.ts            node/edge types, YES/NO edge helper, example workflow
inngest/
  client.ts             Inngest client
  functions.ts          Inngest functions (run-workflow: one step per node)
lib/llm.ts              askYesNo(): OpenAI SDK call, YES/NO only
lib/workflow.ts         graph validation + "which edge next"
lib/runs.ts             in-memory run state (execution order, answers, errors)
lib/utils.ts            shadcn helper (cn)
~~~

## Limits (honest notes)

- Run state is kept **in memory** by the Next.js server (fine for local development; a real deployment would store it in a database or use Inngest Realtime).
- The UI **polls** the run state every 0.8 s instead of using a live connection.
- Free models can be slow (several seconds per decision).

## What I learned: a precise question gives a precise decision

With the input "Hello, how much does your premium plan cost per month?", the vague question *"Is this a support request?"* got **YES** from the model (a customer asking something looked like "support"), so the run went to **Support Node**: wrong branch.
After making the question precise, *"Is the customer reporting a problem or asking for help with something they already bought (an order, an account, an invoice)?"*, the model answered **NO**, then **YES** to the pricing question, and the run reached **Sales Node**: right branch.
Each node's question is effectively a prompt: the quality of the workflow depends on how clearly each YES/NO question is written.

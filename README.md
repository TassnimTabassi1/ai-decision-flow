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

## Project structure

~~~
app/
  page.tsx              the editor page
  api/inngest/route.ts  Inngest endpoint (the dev server calls it)
components/ui/          shadcn components (button, input, textarea, badge, card)
components/flow/        FlowEditor, StartNode, DecisionNode, EndNode, BranchEdge
lib/graph.ts            node/edge types, YES/NO edge helper, example workflow
inngest/
  client.ts             Inngest client
  functions.ts          Inngest functions
lib/utils.ts            shadcn helper (cn)
~~~

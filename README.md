# AI Decision Flow

A visual AI workflow builder. Every node is a binary decision step —
an LLM prompt that must answer **YES** or **NO** — and the answer picks
which branch the workflow follows next. The graph is edited visually with
**React Flow** and executed durably with **Inngest**, which runs each node
as its own retryable step and calls **OpenAI** to get the decision.

```
Start → "Is this a support request?" → YES → Support
                                      → NO  → Sales
```

## Stack

- **Next.js 14** (App Router) + TypeScript
- **React Flow** for the visual graph editor
- **Inngest** for durable, step-based workflow execution
- **OpenAI SDK** for the YES/NO decision calls
- **shadcn-style UI** (Radix primitives + Tailwind) for the panels
- **Zustand** for client-side graph/run state

## Project structure

```
app/
  page.tsx                 Main screen: canvas + right sidebar
  api/execute/route.ts     Starts a run (sends an Inngest event)
  api/execute/status/route.ts  Polled by the frontend for live progress
  api/inngest/route.ts     Inngest's serve() handler
inngest/
  client.ts                Inngest client + event schema
  functions.ts              The workflow-execution function (Phase 3 core)
  run-store.ts              In-memory run/log store shared across routes
lib/
  types.ts                  Shared graph/run types
  graph-utils.ts             Graph traversal + validation helpers
  openai.ts                  Strict YES/NO OpenAI wrapper
components/
  flow/                      Custom nodes, edges, canvas, toolbar, panels
  ui/                        Button/Input/Card/Tabs/Dialog/... primitives
store/
  flow-store.ts              Nodes/edges + save/load/export (Zustand)
  run-store.ts                Client-side run + history state (Zustand)
```

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   ```bash
   cp .env.example .env.local
   ```

   Then edit `.env.local`:

   ```
   OPENAI_API_KEY=sk-...
   OPENAI_MODEL=gpt-4o-mini   # optional
   INNGEST_DEV=1              # forces local dev mode (no Inngest Cloud keys needed)
   ```

3. **Run the Next.js app**

   ```bash
   npm run dev
   ```

   App runs at http://localhost:3000.

4. **Run the Inngest dev server** (separate terminal)

   ```bash
   npx inngest-cli dev -u http://localhost:3000/api/inngest
   ```

   This opens a dashboard at http://localhost:8288 where you can watch
   every step of a run (including retries and errors) in real time. The
   Next app talks to it automatically because of `INNGEST_DEV=1`.

With both running, open http://localhost:3000, type something in the
**"Run workflow"** box, and click **Run**.

## How it works

### The graph (Phase 2)

- **Start** node — the single entry point.
- **Decision** node — holds a prompt (e.g. *"Is this a support request?"*)
  and has exactly two outgoing edges, one **YES** and one **NO**.
- **Terminal / Outcome** node — a dead end; the run finishes here.

Click a node to edit its label/prompt in the right-hand panel. Drag from
a node's handle to another node to connect them — new edges default to
YES; **click any edge to flip it** between YES and NO. The whole graph
autosaves to nothing by default, but you can **Save**/**Load** to
`localStorage`, or **Export**/**Import** as a `.json` file you can commit
to the repo or share.

### Execution (Phase 3)

`POST /api/execute` validates the graph (exactly one Start node, every
Decision node has both a YES and a NO edge) and sends a `workflow/execute`
event to Inngest with the graph and the user's input text.

`inngest/functions.ts` then walks the graph:

- Every node visited is its own `step.run(...)`, so Inngest persists
  progress after each one and retries a failed step independently of the
  rest of the run (see `retries: 2` on the function, plus per-call retry
  inside `askYesNo`'s caller).
- For a Decision node, the step calls `askYesNo(prompt, input)`
  (`lib/openai.ts`), which forces the model to answer with exactly `YES`
  or `NO` (temperature 0, tiny `max_tokens`, a strict system prompt, and
  a thrown error if the model doesn't comply — which Inngest will retry).
- The returned answer picks the matching outgoing edge
  (`edgeForBranch` in `lib/graph-utils.ts`), and the walk continues from
  that edge's target node.
- Reaching a Terminal node ends the run successfully; exceeding
  `MAX_STEPS` (50) fails it, guarding against an accidental cycle.

Progress is written to an in-memory, process-wide store
(`inngest/run-store.ts`) as the walk proceeds, and the frontend polls
`GET /api/execute/status?runId=...` every ~700ms to animate the active
node/edge and stream log lines into the **Logs** panel. This works
because the Next dev server and the Inngest function execute in the same
Node process; for a real deployment (functions running as separate
serverless invocations) swap `run-store.ts` for Redis, Postgres, or
Inngest's realtime/publish API.

### Polish (Phase 4)

- **Visual execution state** — the active node pulses blue, completed
  nodes turn green (red on error), and the edge just taken animates.
- **Execution logs panel** — a live, timestamped log of every node
  visited and every model answer.
- **Save/load + JSON export/import** — round-trip the whole graph.
- **Error handling** — invalid graphs are rejected before a run starts;
  a node-level failure (e.g. a non-YES/NO model reply) is caught, logged,
  and retried by Inngest rather than crashing the whole run.
- **Animated active edges** — a dashed, moving stroke on the edge
  currently being traversed.
- **Execution history** — every completed/failed run is kept (in
  `localStorage`) with its final outcome and the path it took.

## Notes / trade-offs

- The in-memory run store is intentionally simple for a project of this
  scope — it's process-local and not persisted to disk. It's clearly
  called out in `inngest/run-store.ts` as the first thing to swap out
  for a production deployment.
- `MAX_STEPS` guards against cycles in a hand-edited graph; there's no
  cycle-detection UI yet, just a runtime cap.
- The OpenAI wrapper uses `gpt-4o-mini` by default for speed/cost; change
  `OPENAI_MODEL` in `.env.local` to use a different model.

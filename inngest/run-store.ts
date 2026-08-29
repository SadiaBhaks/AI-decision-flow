import type { ExecutionLogEntry, RunState } from "@/lib/types";

// In-memory store for run progress, shared between the Inngest function
// (which writes progress as it walks the graph) and the /api/execute/status
// route (which the frontend polls for live updates).
//
// This works because in local development the Next.js app and the Inngest
// function both execute inside the same Node.js process (the Inngest dev
// server just tells your app when to invoke /api/inngest). For a production
// deployment where functions may run in separate serverless invocations,
// swap this for a shared store such as Redis, Postgres, or Inngest's
// realtime/publish API.
//
// IMPORTANT: Next.js dev mode compiles each route handler on demand, which
// can give /api/execute, /api/inngest, and /api/execute/status separate
// module instances even though they run in the same process. A plain
// module-level `Map` would then be a different Map in each route, so the
// status endpoint would never see what the Inngest function wrote. Stashing
// the Map on `globalThis` keyed by a fixed symbol keeps a single instance
// alive for the whole process regardless of how many times the module is
// re-evaluated.

const GLOBAL_KEY = Symbol.for("ai-decision-flow.run-store");

type GlobalWithRuns = typeof globalThis & {
  [GLOBAL_KEY]?: Map<string, RunState>;
};

const globalWithRuns = globalThis as GlobalWithRuns;

if (!globalWithRuns[GLOBAL_KEY]) {
  globalWithRuns[GLOBAL_KEY] = new Map<string, RunState>();
}

const runs = globalWithRuns[GLOBAL_KEY]!;

export function createRun(runId: string): RunState {
  const run: RunState = {
    runId,
    status: "running",
    startedAt: Date.now(),
    visitedNodeIds: [],
    logs: [],
    path: [],
  };
  runs.set(runId, run);
  return run;
}

export function getRun(runId: string): RunState | undefined {
  return runs.get(runId);
}

export function updateRun(runId: string, patch: Partial<RunState>) {
  const run = runs.get(runId);
  if (!run) return;
  Object.assign(run, patch);
}

export function appendLog(runId: string, entry: ExecutionLogEntry) {
  const run = runs.get(runId);
  if (!run) return;
  run.logs.push(entry);
}

export function appendPath(runId: string, step: RunState["path"][number]) {
  const run = runs.get(runId);
  if (!run) return;
  run.path.push(step);
}

"use client";
import { useEffect, useRef, useState } from "react";
import { Loader2, Play, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFlowStore } from "@/store/flow-store";
import { useRunStore } from "@/store/run-store";
import { validateGraph } from "@/lib/graph-utils";
import type { RunState } from "@/lib/types";

const POLL_MS = 700;

export default function RunPanel() {
  const [input, setInput] = useState(
    "I was charged twice for my subscription this month and need a refund."
  );
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const exportGraph = useFlowStore((s) => s.exportGraph);
  const setNodeStatus = useFlowStore((s) => s.setNodeStatus);
  const setEdgeActive = useFlowStore((s) => s.setEdgeActive);
  const resetRunVisuals = useFlowStore((s) => s.resetRunVisuals);
  const nodes = useFlowStore((s) => s.nodes);

  const run = useRunStore((s) => s.run);
  const setRun = useRunStore((s) => s.setRun);
  const commitToHistory = useRunStore((s) => s.commitToHistory);

  function applyRunToCanvas(next: RunState) {
    for (const step of next.path) {
      setNodeStatus(step.nodeId, step.error ? "error" : "success");
    }
    if (next.status === "running" && next.currentNodeId) {
      setNodeStatus(next.currentNodeId, "active");
    }
    setEdgeActive(next.status === "running" ? next.activeEdgeId ?? null : null);
  }

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }

  async function pollStatus(runId: string) {
    try {
      const res = await fetch(`/api/execute/status?runId=${runId}`);
      const data = (await res.json()) as RunState | { runId: string; status: "pending" };
      if (data.status === "pending") return;
      const next = data as RunState;
      setRun(next);
      applyRunToCanvas(next);

      if (next.status === "completed" || next.status === "failed") {
        stopPolling();
        commitToHistory({
          runId: next.runId,
          startedAt: next.startedAt,
          finishedAt: next.finishedAt,
          status: next.status,
          finalNodeLabel: next.path[next.path.length - 1]?.label,
          pathLabels: next.path.map((p) => p.label),
        });
      }
    } catch {
      // transient network hiccup while polling — next tick will retry
    }
  }

  async function handleRun() {
    setError(null);
    const graph = exportGraph();
    const problems = validateGraph(graph);
    if (problems.length > 0) {
      setError(problems.join(" "));
      return;
    }

    setStarting(true);
    resetRunVisuals();
    setRun(null);

    try {
      const res = await fetch("/api/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ graph, input }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to start the workflow.");
        setStarting(false);
        return;
      }
      stopPolling();
      pollRef.current = setInterval(() => pollStatus(data.runId), POLL_MS);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to reach the server.");
    } finally {
      setStarting(false);
    }
  }

  useEffect(() => stopPolling, []);

  const isRunning = run?.status === "running" || starting;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Run workflow</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="run-input">Input the workflow will evaluate</Label>
          <Textarea
            id="run-input"
            rows={3}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe the request each decision node should judge..."
          />
        </div>
        <Button className="w-full" onClick={handleRun} disabled={isRunning || nodes.length === 0}>
          {isRunning ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Play className="mr-2 h-4 w-4" />
          )}
          {isRunning ? "Running…" : "Run workflow"}
        </Button>

        {error && (
          <div className="flex items-start gap-1.5 rounded-md bg-red-50 p-2 text-xs text-red-700">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {error}
          </div>
        )}

        {run && (
          <div className="flex items-center justify-between rounded-md border p-2 text-xs">
            <span className="text-muted-foreground">Run {run.runId}</span>
            <Badge
              variant={
                run.status === "completed"
                  ? "success"
                  : run.status === "failed"
                    ? "destructive"
                    : "secondary"
              }
            >
              {run.status}
            </Badge>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

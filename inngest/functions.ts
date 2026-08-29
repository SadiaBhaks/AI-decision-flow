import { NonRetriableError } from "inngest";
import { inngest } from "@/inngest/client";
import { askYesNo } from "@/lib/openai";
import { edgeForBranch, findStartNode, validateGraph } from "@/lib/graph-utils";
import { appendLog, appendPath, createRun, updateRun } from "@/inngest/run-store";
import type { SerializedGraph } from "@/lib/types";

const MAX_STEPS = 50; // guards against accidental cycles in the graph

/**
 * Phase 3: executes a workflow graph node-by-node.
 *
 * - Each traversed node maps to its own `step.run`, so Inngest gives us
 *   automatic retries, durability, and a visible timeline per node.
 * - Decision nodes call the LLM (also wrapped in its own step so a flaky
 *   OpenAI call retries independently of the rest of the walk).
 * - The YES/NO answer picks which outgoing edge to follow, so branching
 *   is driven entirely by the graph data plus the model's answer.
 */
export const executeWorkflow = inngest.createFunction(
  { id: "execute-workflow", retries: 2 },
  { event: "workflow/execute" },
  async ({ event, step }) => {
    const { runId, graph, input } = event.data as {
      runId: string;
      graph: SerializedGraph;
      input: string;
    };

    await step.run("init-run", async () => {
      createRun(runId);
      const problems = validateGraph(graph);
      if (problems.length > 0) {
        updateRun(runId, { status: "failed", finishedAt: Date.now() });
        appendLog(runId, {
          timestamp: Date.now(),
          nodeId: "graph",
          label: "Graph",
          message: `Invalid graph: ${problems.join(" ")}`,
          level: "error",
        });
        throw new NonRetriableError(`Invalid graph: ${problems.join(" ")}`);
      }
    });

    const start = findStartNode(graph);
    let currentId = start.id;
    let steps = 0;

    while (steps < MAX_STEPS) {
      steps++;
      const node = graph.nodes.find((n) => n.id === currentId);
      if (!node) {
        throw new NonRetriableError(`Node "${currentId}" no longer exists in the graph.`);
      }

      if (node.type === "start") {
        await step.run(`visit-${node.id}`, async () => {
          updateRun(runId, { currentNodeId: node.id });
          appendPath(runId, { nodeId: node.id, label: node.data.label });
          appendLog(runId, {
            timestamp: Date.now(),
            nodeId: node.id,
            label: node.data.label,
            message: "Workflow started.",
            level: "info",
          });
        });
        const edge = graph.edges.find((e) => e.source === node.id);
        if (!edge) throw new NonRetriableError("Start node has no outgoing edge.");
        currentId = edge.target;
        continue;
      }

      if (node.type === "terminal") {
        await step.run(`visit-${node.id}`, async () => {
          updateRun(runId, {
            currentNodeId: node.id,
            status: "completed",
            finishedAt: Date.now(),
          });
          appendPath(runId, { nodeId: node.id, label: node.data.label });
          appendLog(runId, {
            timestamp: Date.now(),
            nodeId: node.id,
            label: node.data.label,
            message: `Reached final outcome: "${node.data.label}".`,
            level: "success",
          });
        });
        return { runId, finalNode: node.data.label, steps };
      }

      // Decision node: ask the LLM, then branch.
      const decisionData = node.data; // narrowed to DecisionNodeData below
      if (decisionData.kind !== "decision") {
        throw new NonRetriableError(`Node "${node.id}" has type "decision" but bad data.`);
      }
      const answer = await step.run(`decide-${node.id}`, async () => {
        updateRun(runId, { currentNodeId: node.id });
        appendLog(runId, {
          timestamp: Date.now(),
          nodeId: node.id,
          label: decisionData.label,
          message: `Evaluating: "${decisionData.prompt}"`,
          level: "info",
        });
        try {
          const result = await askYesNo(decisionData.prompt, input);
          appendPath(runId, { nodeId: node.id, label: node.data.label, answer: result });
          appendLog(runId, {
            timestamp: Date.now(),
            nodeId: node.id,
            label: node.data.label,
            message: `Model answered ${result}.`,
            level: "success",
          });
          return result;
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          appendPath(runId, { nodeId: node.id, label: node.data.label, error: message });
          appendLog(runId, {
            timestamp: Date.now(),
            nodeId: node.id,
            label: node.data.label,
            message: `Error: ${message}`,
            level: "error",
          });
          throw err; // let Inngest's step retry policy handle transient failures
        }
      });

      const edge = edgeForBranch(graph, node.id, answer);
      if (!edge) {
        updateRun(runId, { status: "failed", finishedAt: Date.now() });
        throw new NonRetriableError(
          `Decision node "${node.data.label}" has no ${answer} edge.`
        );
      }
      await step.run(`traverse-${edge.id}`, async () => {
        updateRun(runId, { activeEdgeId: edge.id });
      });
      currentId = edge.target;
    }

    updateRun(runId, { status: "failed", finishedAt: Date.now() });
    throw new NonRetriableError(
      `Workflow exceeded ${MAX_STEPS} steps — check the graph for a cycle.`
    );
  }
);

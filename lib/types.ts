// Shared types for the visual AI workflow system.
// A "decision" node holds a prompt that gets sent to an LLM which must
// answer YES or NO. A "start" node marks the entry point. A "terminal"
// node is a leaf outcome (e.g. "Support", "Sales") with no outgoing edges.

export type FlowNodeKind = "start" | "decision" | "terminal";

export interface DecisionNodeData {
  kind: "decision";
  label: string;
  prompt: string;
  status?: NodeRunStatus;
}

export interface StartNodeData {
  kind: "start";
  label: string;
  status?: NodeRunStatus;
}

export interface TerminalNodeData {
  kind: "terminal";
  label: string;
  status?: NodeRunStatus;
}

export type FlowNodeData = DecisionNodeData | StartNodeData | TerminalNodeData;

export type NodeRunStatus = "idle" | "active" | "success" | "error" | "skipped";

export type YesNoEdgeData = {
  branch: "YES" | "NO";
  active?: boolean;
};

// Serializable graph shape used for save/load/export and sent to Inngest.
export interface SerializedGraph {
  nodes: {
    id: string;
    type: FlowNodeKind;
    position: { x: number; y: number };
    data: FlowNodeData;
  }[];
  edges: {
    id: string;
    source: string;
    target: string;
    data: YesNoEdgeData;
  }[];
}

// One log line produced during execution, shown in the Logs panel.
export interface ExecutionLogEntry {
  timestamp: number;
  nodeId: string;
  label: string;
  message: string;
  level: "info" | "success" | "error";
}

export type RunStatus = "idle" | "running" | "completed" | "failed";

export interface RunState {
  runId: string;
  status: RunStatus;
  startedAt: number;
  finishedAt?: number;
  currentNodeId?: string;
  activeEdgeId?: string;
  visitedNodeIds: string[];
  logs: ExecutionLogEntry[];
  path: { nodeId: string; label: string; answer?: "YES" | "NO"; error?: string }[];
}

// One entry in the execution history panel.
export interface HistoryEntry {
  runId: string;
  startedAt: number;
  finishedAt?: number;
  status: RunStatus;
  finalNodeLabel?: string;
  pathLabels: string[];
}

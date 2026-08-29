"use client";

import { create } from "zustand";
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from "reactflow";
import { nanoid } from "nanoid";
import type {
  FlowNodeData,
  FlowNodeKind,
  SerializedGraph,
  YesNoEdgeData,
} from "@/lib/types";

const STORAGE_KEY = "ai-decision-flow:graph:v1";

function defaultGraph(): { nodes: Node<FlowNodeData>[]; edges: Edge<YesNoEdgeData>[] } {
  const startId = "start";
  const q1 = "q1";
  const support = "support";
  const sales = "sales";
  return {
    nodes: [
      {
        id: startId,
        type: "start",
        position: { x: 60, y: 200 },
        data: { kind: "start", label: "Start" },
      },
      {
        id: q1,
        type: "decision",
        position: { x: 320, y: 200 },
        data: {
          kind: "decision",
          label: "Is this a support request?",
          prompt: "Is this a support request?",
        },
      },
      {
        id: support,
        type: "terminal",
        position: { x: 620, y: 80 },
        data: { kind: "terminal", label: "Support" },
      },
      {
        id: sales,
        type: "terminal",
        position: { x: 620, y: 320 },
        data: { kind: "terminal", label: "Sales" },
      },
    ],
    edges: [
      {
        id: `${startId}-${q1}`,
        source: startId,
        target: q1,
        type: "yesno",
        data: { branch: "YES" },
      },
      {
        id: `${q1}-${support}`,
        source: q1,
        target: support,
        type: "yesno",
        data: { branch: "YES" },
      },
      {
        id: `${q1}-${sales}`,
        source: q1,
        target: sales,
        type: "yesno",
        data: { branch: "NO" },
      },
    ],
  };
}

interface FlowState {
  nodes: Node<FlowNodeData>[];
  edges: Edge<YesNoEdgeData>[];
  selectedNodeId: string | null;

  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;

  addNode: (kind: FlowNodeKind, position: { x: number; y: number }) => void;
  updateNodeData: (id: string, data: Partial<FlowNodeData>) => void;
  deleteNode: (id: string) => void;
  setSelectedNodeId: (id: string | null) => void;
  setEdgeBranch: (edgeId: string, branch: "YES" | "NO") => void;
  deleteEdge: (id: string) => void;

  setNodeStatus: (id: string, status: FlowNodeData["status"]) => void;
  setEdgeActive: (id: string | null) => void;
  resetRunVisuals: () => void;

  saveToLocalStorage: () => void;
  loadFromLocalStorage: () => boolean;
  exportGraph: () => SerializedGraph;
  importGraph: (graph: SerializedGraph) => void;
  resetToDefault: () => void;
}

export const useFlowStore = create<FlowState>((set, get) => ({
  ...defaultGraph(),
  selectedNodeId: null,

  onNodesChange: (changes) =>
    set((state) => ({ nodes: applyNodeChanges(changes, state.nodes) })),

  onEdgesChange: (changes) =>
    set((state) => ({ edges: applyEdgeChanges(changes, state.edges) })),

  onConnect: (connection) =>
    set((state) => {
      // Default new connections to a YES branch; user can flip it via the panel.
      const edge: Edge<YesNoEdgeData> = {
        id: `${connection.source}-${connection.target}-${nanoid(4)}`,
        source: connection.source!,
        target: connection.target!,
        type: "yesno",
        data: { branch: "YES" },
      };
      return { edges: addEdge(edge, state.edges) };
    }),

  addNode: (kind, position) =>
    set((state) => {
      const id = `${kind}-${nanoid(6)}`;
      const data: FlowNodeData =
        kind === "decision"
          ? { kind: "decision", label: "New question", prompt: "Is this...?" }
          : kind === "start"
            ? { kind: "start", label: "Start" }
            : { kind: "terminal", label: "Outcome" };
      const node: Node<FlowNodeData> = { id, type: kind, position, data };
      return { nodes: [...state.nodes, node] };
    }),

  updateNodeData: (id, partial) =>
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, ...partial } as FlowNodeData } : n
      ),
    })),

  deleteNode: (id) =>
    set((state) => ({
      nodes: state.nodes.filter((n) => n.id !== id),
      edges: state.edges.filter((e) => e.source !== id && e.target !== id),
      selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
    })),

  setSelectedNodeId: (id) => set({ selectedNodeId: id }),

  setEdgeBranch: (edgeId, branch) =>
    set((state) => ({
      edges: state.edges.map((e) =>
        e.id === edgeId ? { ...e, data: { ...e.data, branch } as YesNoEdgeData } : e
      ),
    })),

  deleteEdge: (id) =>
    set((state) => ({ edges: state.edges.filter((e) => e.id !== id) })),

  setNodeStatus: (id, status) =>
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, status } } : n
      ),
    })),

  setEdgeActive: (id) =>
    set((state) => ({
      edges: state.edges.map((e) => ({
        ...e,
        data: { ...e.data, active: id ? e.id === id : false } as YesNoEdgeData,
      })),
    })),

  resetRunVisuals: () =>
    set((state) => ({
      nodes: state.nodes.map((n) => ({ ...n, data: { ...n.data, status: "idle" as const } })),
      edges: state.edges.map((e) => ({
        ...e,
        data: { ...e.data, active: false } as YesNoEdgeData,
      })),
    })),

  saveToLocalStorage: () => {
    const graph = get().exportGraph();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(graph));
  },

  loadFromLocalStorage: () => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    try {
      const graph = JSON.parse(raw) as SerializedGraph;
      get().importGraph(graph);
      return true;
    } catch {
      return false;
    }
  },

  exportGraph: () => {
    const { nodes, edges } = get();
    return {
      nodes: nodes.map((n) => ({
        id: n.id,
        type: n.type as FlowNodeKind,
        position: n.position,
        data: n.data,
      })),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        data: e.data as YesNoEdgeData,
      })),
    };
  },

  importGraph: (graph) =>
    set({
      nodes: graph.nodes.map((n) => ({
        id: n.id,
        type: n.type,
        position: n.position,
        data: n.data,
      })),
      edges: graph.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        type: "yesno",
        data: e.data,
      })),
      selectedNodeId: null,
    }),

  resetToDefault: () => set({ ...defaultGraph(), selectedNodeId: null }),
}));

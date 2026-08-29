"use client";
import { useCallback, useMemo } from "react";
import ReactFlow, {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  type Edge,
  type Node,
  type OnEdgeUpdateFunc,
} from "reactflow";
import { useFlowStore } from "@/store/flow-store";
import StartNode from "./StartNode";
import DecisionNode from "./DecisionNode";
import TerminalNode from "./TerminalNode";
import YesNoEdge from "./YesNoEdge";
import Toolbar from "./Toolbar";

const nodeTypes = { start: StartNode, decision: DecisionNode, terminal: TerminalNode };
const edgeTypes = { yesno: YesNoEdge };

export default function FlowCanvas() {
  const nodes = useFlowStore((s) => s.nodes);
  const edges = useFlowStore((s) => s.edges);
  const onNodesChange = useFlowStore((s) => s.onNodesChange);
  const onEdgesChange = useFlowStore((s) => s.onEdgesChange);
  const onConnect = useFlowStore((s) => s.onConnect);
  const setSelectedNodeId = useFlowStore((s) => s.setSelectedNodeId);
  const setEdgeBranch = useFlowStore((s) => s.setEdgeBranch);

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => setSelectedNodeId(node.id),
    [setSelectedNodeId]
  );

  const onPaneClick = useCallback(() => setSelectedNodeId(null), [setSelectedNodeId]);

  // Clicking a YES/NO edge flips its branch — a quick way to change the
  // edge type without opening a separate dialog.
  const onEdgeClick = useCallback(
    (_: React.MouseEvent, edge: Edge) => {
      const current = (edge.data?.branch as "YES" | "NO") ?? "YES";
      setEdgeBranch(edge.id, current === "YES" ? "NO" : "YES");
    },
    [setEdgeBranch]
  );

  const defaultEdgeOptions = useMemo(
    () => ({ type: "yesno" as const, data: { branch: "YES" as const } }),
    []
  );

  return (
    <div className="reactflow-wrapper relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        defaultEdgeOptions={defaultEdgeOptions}
        fitView
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={16} size={1} />
        <Controls />
        <MiniMap pannable zoomable className="!bottom-4 !right-4" />
      </ReactFlow>
      <div className="pointer-events-none absolute left-4 top-4 z-10">
        <Toolbar />
      </div>
      <div className="pointer-events-none absolute bottom-4 left-4 z-10 max-w-xs rounded-md bg-white/90 p-2 text-[11px] text-slate-500 shadow-sm">
        Click an edge to flip it between <span className="font-semibold text-emerald-600">YES</span> and{" "}
        <span className="font-semibold text-red-600">NO</span>.
      </div>
    </div>
  );
}

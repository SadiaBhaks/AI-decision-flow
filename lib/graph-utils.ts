import type { SerializedGraph } from "@/lib/types";

export function findStartNode(graph: SerializedGraph) {
  const start = graph.nodes.find((n) => n.type === "start");
  if (!start) throw new Error("Graph has no Start node.");
  return start;
}

export function getNode(graph: SerializedGraph, id: string) {
  const node = graph.nodes.find((n) => n.id === id);
  if (!node) throw new Error(`Node "${id}" not found in graph.`);
  return node;
}

/** All edges leaving a node. */
export function outgoingEdges(graph: SerializedGraph, nodeId: string) {
  return graph.edges.filter((e) => e.source === nodeId);
}

/** The single outgoing edge for a given node + a YES/NO answer. */
export function edgeForBranch(
  graph: SerializedGraph,
  nodeId: string,
  branch: "YES" | "NO"
) {
  return graph.edges.find((e) => e.source === nodeId && e.data.branch === branch);
}

/** Basic structural validation before we try to execute a graph. */
export function validateGraph(graph: SerializedGraph): string[] {
  const problems: string[] = [];
  const startNodes = graph.nodes.filter((n) => n.type === "start");
  if (startNodes.length !== 1) {
    problems.push(`Graph must have exactly one Start node (found ${startNodes.length}).`);
  }

  for (const node of graph.nodes) {
    if (node.type === "decision") {
      const yes = edgeForBranch(graph, node.id, "YES");
      const no = edgeForBranch(graph, node.id, "NO");
      if (!yes) problems.push(`Decision node "${node.data.label}" is missing a YES edge.`);
      if (!no) problems.push(`Decision node "${node.data.label}" is missing a NO edge.`);
    }
    if (node.type === "start") {
      const out = outgoingEdges(graph, node.id);
      if (out.length !== 1) {
        problems.push(`Start node must have exactly one outgoing edge (found ${out.length}).`);
      }
    }
  }

  return problems;
}

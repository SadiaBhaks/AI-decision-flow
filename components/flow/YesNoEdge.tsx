"use client";
import { memo } from "react";
import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from "reactflow";
import type { YesNoEdgeData } from "@/lib/types";

function YesNoEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
}: EdgeProps<YesNoEdgeData>) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const isYes = data?.branch === "YES";
  const color = isYes ? "#059669" : "#dc2626";

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke: color,
          strokeWidth: data?.active ? 3 : 1.75,
          transition: "stroke 150ms ease, stroke-width 150ms ease",
          ...(data?.active
            ? { strokeDasharray: "6 4", animation: "flow-dash 0.6s linear infinite" }
            : {}),
        }}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            color,
            background: "white",
            padding: "1px 6px",
            borderRadius: 999,
            border: `1px solid ${color}`,
            fontSize: 10,
            fontWeight: 700,
            pointerEvents: "all",
          }}
          className="nodrag nopan"
        >
          {data?.branch ?? "YES"}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

export default memo(YesNoEdge);

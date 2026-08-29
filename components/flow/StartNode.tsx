"use client";
import { memo } from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StartNodeData } from "@/lib/types";

function StartNode({ data, selected }: NodeProps<StartNodeData>) {
  const status = data.status ?? "idle";
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-full border-2 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-900 shadow-sm",
        selected && "ring-2 ring-ring",
        status === "active" && "border-emerald-500 shadow-emerald-300 shadow-md",
        status === "idle" && "border-emerald-300"
      )}
    >
      <Play className="h-3.5 w-3.5" />
      {data.label}
      <Handle type="source" position={Position.Right} className="!bg-emerald-500" />
    </div>
  );
}

export default memo(StartNode);

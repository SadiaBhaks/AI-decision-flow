"use client";
import { memo } from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import { Flag } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TerminalNodeData } from "@/lib/types";

function TerminalNode({ data, selected }: NodeProps<TerminalNodeData>) {
  const status = data.status ?? "idle";
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg border-2 border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-800 shadow-sm",
        selected && "ring-2 ring-ring",
        status === "active" && "border-blue-500 shadow-md shadow-blue-200",
        status === "success" && "border-emerald-500 bg-emerald-50 text-emerald-900"
      )}
    >
      <Handle type="target" position={Position.Left} className="!bg-slate-400" />
      <Flag className="h-3.5 w-3.5" />
      {data.label}
    </div>
  );
}

export default memo(TerminalNode);

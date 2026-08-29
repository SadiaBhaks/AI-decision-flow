"use client";
import { memo } from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import { HelpCircle, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DecisionNodeData } from "@/lib/types";

function statusStyles(status: DecisionNodeData["status"]) {
  switch (status) {
    case "active":
      return "border-blue-500 shadow-md shadow-blue-200";
    case "success":
      return "border-emerald-500";
    case "error":
      return "border-red-500";
    default:
      return "border-slate-300";
  }
}

function StatusIcon({ status }: { status: DecisionNodeData["status"] }) {
  if (status === "active") return <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />;
  if (status === "success") return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />;
  if (status === "error") return <XCircle className="h-3.5 w-3.5 text-red-600" />;
  return <HelpCircle className="h-3.5 w-3.5 text-slate-400" />;
}

function DecisionNode({ data, selected }: NodeProps<DecisionNodeData>) {
  const status = data.status ?? "idle";
  return (
    <div
      className={cn(
        "w-56 rounded-lg border-2 bg-white p-3 text-sm shadow-sm",
        statusStyles(status),
        selected && "ring-2 ring-ring"
      )}
    >
      <Handle type="target" position={Position.Left} className="!bg-slate-400" />
      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
        <StatusIcon status={status} />
        Decision
      </div>
      <div className="mt-1 font-medium text-slate-900">{data.label}</div>
      <p className="mt-1 line-clamp-2 text-xs text-slate-500">{data.prompt}</p>
      <div className="mt-2 flex justify-between text-[10px] font-semibold">
        <span className="text-emerald-600">YES ↓</span>
        <span className="text-red-600">NO ↓</span>
      </div>
      <Handle
        id="yes"
        type="source"
        position={Position.Right}
        className="!bg-emerald-500"
        style={{ top: "35%" }}
      />
      <Handle
        id="no"
        type="source"
        position={Position.Right}
        className="!bg-red-500"
        style={{ top: "65%" }}
      />
    </div>
  );
}

export default memo(DecisionNode);

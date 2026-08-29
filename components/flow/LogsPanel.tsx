"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useRunStore } from "@/store/run-store";

function levelColor(level: "info" | "success" | "error") {
  if (level === "success") return "text-emerald-600";
  if (level === "error") return "text-red-600";
  return "text-slate-500";
}

export default function LogsPanel() {
  const run = useRunStore((s) => s.run);

  return (
    <Card className="flex min-h-0 flex-1 flex-col">
      <CardHeader>
        <CardTitle>Execution logs</CardTitle>
      </CardHeader>
      <CardContent className="min-h-0 flex-1 p-0">
        <ScrollArea className="h-full px-4 pb-4">
          {!run || run.logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Run the workflow to see step-by-step logs here.
            </p>
          ) : (
            <ul className="space-y-1.5 font-mono text-xs">
              {run.logs.map((log, i) => (
                <li key={i} className={cn("leading-snug", levelColor(log.level))}>
                  <span className="text-slate-400">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>{" "}
                  <span className="font-semibold">[{log.label}]</span> {log.message}
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

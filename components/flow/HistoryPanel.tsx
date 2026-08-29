"use client";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useRunStore } from "@/store/run-store";

export default function HistoryPanel() {
  const history = useRunStore((s) => s.history);
  const clearHistory = useRunStore((s) => s.clearHistory);

  return (
    <Card className="flex min-h-0 flex-1 flex-col">
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>Execution history</CardTitle>
        {history.length > 0 && (
          <Button size="icon" variant="ghost" onClick={clearHistory}>
            <Trash2 className="h-4 w-4 text-muted-foreground" />
          </Button>
        )}
      </CardHeader>
      <CardContent className="min-h-0 flex-1 p-0">
        <ScrollArea className="h-full px-4 pb-4">
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">Past runs will appear here.</p>
          ) : (
            <ul className="space-y-2">
              {history.map((h) => (
                <li key={h.runId} className="rounded-md border p-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{h.finalNodeLabel ?? "—"}</span>
                    <Badge
                      variant={
                        h.status === "completed"
                          ? "success"
                          : h.status === "failed"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {h.status}
                    </Badge>
                  </div>
                  <div className="mt-1 text-slate-500">{h.pathLabels.join(" → ")}</div>
                  <div className="mt-1 text-[10px] text-slate-400">
                    {new Date(h.startedAt).toLocaleString()}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

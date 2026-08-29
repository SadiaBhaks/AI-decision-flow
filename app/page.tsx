"use client";
import { ReactFlowProvider } from "reactflow";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import FlowCanvas from "@/components/flow/FlowCanvas";
import NodeEditorPanel from "@/components/flow/NodeEditorPanel";
import RunPanel from "@/components/flow/RunPanel";
import LogsPanel from "@/components/flow/LogsPanel";
import HistoryPanel from "@/components/flow/HistoryPanel";

export default function Home() {
  return (
    <main className="flex h-full w-full">
      <div className="min-w-0 flex-1">
        <ReactFlowProvider>
          <FlowCanvas />
        </ReactFlowProvider>
      </div>

      <aside className="flex h-full w-96 shrink-0 flex-col gap-3 overflow-hidden border-l bg-slate-50 p-3">
        <div>
          <h1 className="text-sm font-semibold">AI Decision Flow</h1>
          <p className="text-xs text-muted-foreground">
            Build a YES/NO decision tree, then run it through Inngest.
          </p>
        </div>

        <NodeEditorPanel />
        <RunPanel />

        <Tabs defaultValue="logs" className="flex min-h-0 flex-1 flex-col">
          <TabsList className="w-full">
            <TabsTrigger value="logs" className="flex-1">
              Logs
            </TabsTrigger>
            <TabsTrigger value="history" className="flex-1">
              History
            </TabsTrigger>
          </TabsList>
          <TabsContent value="logs" className="flex min-h-0 flex-1 flex-col">
            <LogsPanel />
          </TabsContent>
          <TabsContent value="history" className="flex min-h-0 flex-1 flex-col">
            <HistoryPanel />
          </TabsContent>
        </Tabs>
      </aside>
    </main>
  );
}

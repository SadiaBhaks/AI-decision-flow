"use client";
import { Trash2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFlowStore } from "@/store/flow-store";

export default function NodeEditorPanel() {
  const selectedNodeId = useFlowStore((s) => s.selectedNodeId);
  const node = useFlowStore((s) => s.nodes.find((n) => n.id === s.selectedNodeId));
  const updateNodeData = useFlowStore((s) => s.updateNodeData);
  const deleteNode = useFlowStore((s) => s.deleteNode);

  if (!selectedNodeId || !node) {
    return (
      <Card>
        <CardContent className="p-4 text-sm text-muted-foreground">
          Select a node on the canvas to edit its label and prompt, or drag from a
          node&apos;s handle to create a new connection.
        </CardContent>
      </Card>
    );
  }

  const isDecision = node.data.kind === "decision";
  const isTerminal = node.data.kind === "terminal";

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>
          {isDecision ? "Decision node" : isTerminal ? "Outcome node" : "Start node"}
        </CardTitle>
        {node.data.kind !== "start" && (
          <Button size="icon" variant="ghost" onClick={() => deleteNode(node.id)}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="node-label">Label</Label>
          <Input
            id="node-label"
            value={node.data.label}
            onChange={(e) => updateNodeData(node.id, { label: e.target.value })}
          />
        </div>
        {isDecision && (
          <div className="space-y-1.5">
            <Label htmlFor="node-prompt">Prompt sent to the LLM</Label>
            <Textarea
              id="node-prompt"
              rows={4}
              value={node.data.kind === "decision" ? node.data.prompt : ""}
              onChange={(e) => updateNodeData(node.id, { prompt: e.target.value })}
              placeholder='e.g. "Is this a support request?"'
            />
            <p className="text-xs text-muted-foreground">
              The model always answers exactly YES or NO — connect the outgoing
              edges to decide what happens next for each answer.
            </p>
          </div>
        )}
        {isTerminal && (
          <p className="text-xs text-muted-foreground">
            Outcome nodes are dead ends — the workflow finishes here when reached.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

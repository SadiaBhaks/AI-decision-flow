"use client";
import { useRef } from "react";
import { Plus, Flag, Save, FolderOpen, Download, Upload, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useFlowStore } from "@/store/flow-store";
import type { SerializedGraph } from "@/lib/types";

export default function Toolbar() {
  const addNode = useFlowStore((s) => s.addNode);
  const exportGraph = useFlowStore((s) => s.exportGraph);
  const importGraph = useFlowStore((s) => s.importGraph);
  const saveToLocalStorage = useFlowStore((s) => s.saveToLocalStorage);
  const loadFromLocalStorage = useFlowStore((s) => s.loadFromLocalStorage);
  const resetToDefault = useFlowStore((s) => s.resetToDefault);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleAddDecision() {
    addNode("decision", { x: 240 + Math.random() * 120, y: 120 + Math.random() * 200 });
  }

  function handleAddTerminal() {
    addNode("terminal", { x: 560 + Math.random() * 120, y: 120 + Math.random() * 200 });
  }

  function handleExport() {
    const graph = exportGraph();
    const blob = new Blob([JSON.stringify(graph, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "workflow.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportClick() {
    fileInputRef.current?.click();
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    try {
      const graph = JSON.parse(text) as SerializedGraph;
      importGraph(graph);
    } catch {
      alert("That file isn't valid workflow JSON.");
    } finally {
      e.target.value = "";
    }
  }

  return (
    <div className="pointer-events-auto flex items-center gap-1 rounded-lg border bg-white/95 p-1.5 shadow-md backdrop-blur">
      <Button size="sm" variant="secondary" onClick={handleAddDecision}>
        <Plus className="mr-1 h-3.5 w-3.5" /> Decision
      </Button>
      <Button size="sm" variant="secondary" onClick={handleAddTerminal}>
        <Flag className="mr-1 h-3.5 w-3.5" /> Outcome
      </Button>
      <Separator orientation="vertical" className="mx-1 h-6" />
      <Button size="sm" variant="ghost" onClick={saveToLocalStorage} title="Save to browser storage">
        <Save className="mr-1 h-3.5 w-3.5" /> Save
      </Button>
      <Button size="sm" variant="ghost" onClick={loadFromLocalStorage} title="Load from browser storage">
        <FolderOpen className="mr-1 h-3.5 w-3.5" /> Load
      </Button>
      <Separator orientation="vertical" className="mx-1 h-6" />
      <Button size="sm" variant="ghost" onClick={handleExport} title="Export as JSON">
        <Download className="mr-1 h-3.5 w-3.5" /> Export
      </Button>
      <Button size="sm" variant="ghost" onClick={handleImportClick} title="Import JSON">
        <Upload className="mr-1 h-3.5 w-3.5" /> Import
      </Button>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleImportFile}
      />
      <Separator orientation="vertical" className="mx-1 h-6" />
      <Button size="sm" variant="ghost" onClick={resetToDefault} title="Reset to example workflow">
        <RotateCcw className="mr-1 h-3.5 w-3.5" /> Reset
      </Button>
    </div>
  );
}

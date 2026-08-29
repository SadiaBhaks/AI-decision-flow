import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { inngest } from "@/inngest/client";
import { validateGraph } from "@/lib/graph-utils";
import type { SerializedGraph } from "@/lib/types";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { graph: SerializedGraph; input: string };

  if (!body?.graph) {
    return NextResponse.json({ error: "Missing graph in request body." }, { status: 400 });
  }

  const problems = validateGraph(body.graph);
  if (problems.length > 0) {
    return NextResponse.json({ error: problems.join(" ") }, { status: 400 });
  }

  const runId = nanoid(10);

  await inngest.send({
    name: "workflow/execute",
    data: {
      runId,
      graph: body.graph,
      input: body.input ?? "",
    },
  });

  return NextResponse.json({ runId });
}

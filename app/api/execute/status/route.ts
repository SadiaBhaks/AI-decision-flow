import { NextRequest, NextResponse } from "next/server";
import { getRun } from "@/inngest/run-store";

export async function GET(req: NextRequest) {
  const runId = req.nextUrl.searchParams.get("runId");
  if (!runId) {
    return NextResponse.json({ error: "Missing runId query param." }, { status: 400 });
  }

  const run = getRun(runId);
  if (!run) {
    // The event may not have reached the function yet — tell the client to keep polling.
    return NextResponse.json({ runId, status: "pending" });
  }

  return NextResponse.json(run);
}

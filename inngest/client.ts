import { Inngest, EventSchemas } from "inngest";
import type { SerializedGraph } from "@/lib/types";

type Events = {
  "workflow/execute": {
    data: {
      runId: string;
      graph: SerializedGraph;
      input: string;
    };
  };
};

export const inngest = new Inngest({
  id: "ai-decision-flow",
  schemas: new EventSchemas().fromRecord<Events>(),
});

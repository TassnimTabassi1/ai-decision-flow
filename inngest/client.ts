import { Inngest } from "inngest";

// With INNGEST_DEV=1 the SDK sends events to the local Inngest dev server (http://localhost:8288).
export const inngest = new Inngest({ id: "ai-decision-flow" });

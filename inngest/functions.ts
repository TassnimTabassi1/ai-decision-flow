import { inngest } from "./client";

// Phase 1: a tiny function to prove the Inngest dev server can see and run our functions.
export const helloWorld = inngest.createFunction(
  { id: "hello-world" },
  { event: "test/hello" },
  async ({ event, step }) => {
    await step.sleep("wait-a-moment", "1s");
    return { message: `Hello ${event.data?.name ?? "world"}!` };
  }
);

export const functions = [helloWorld];

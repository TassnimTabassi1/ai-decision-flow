import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-2xl font-semibold">AI Decision Flow</h1>
      <p className="text-muted-foreground">Phase 1: setup is working (Next.js + Tailwind + shadcn).</p>
      <Button>Ready</Button>
    </main>
  );
}

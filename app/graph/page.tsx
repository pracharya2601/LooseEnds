import Link from "next/link";
import { SiteHeader } from "@/components/PageContainer";
import { MemoryGraph } from "@/components/MemoryGraph";
import { Button } from "@/components/ui/button";
import { recallGraph, hydraEnabled } from "@/lib/hydra";

export const dynamic = "force-dynamic";

export default async function GraphPage() {
  const triplets = await recallGraph(150);

  return (
    <div className="flex h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col overflow-hidden px-5 py-5 sm:px-6 sm:py-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-sage">
              Memory graph
            </p>
            <h1 className="mt-0.5 font-serif text-2xl text-ink sm:text-3xl">
              The shape of what she remembers
            </h1>
          </div>
          <Link href="/">
            <Button variant="secondary">Back to threads</Button>
          </Link>
        </div>

        <div className="min-h-0 flex-1">
          {triplets.length > 0 ? (
            <MemoryGraph triplets={triplets} />
          ) : (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-paper/60 p-12 text-center">
              <h2 className="font-serif text-2xl text-ink">
                The graph is still forming
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-ink-soft">
                {hydraEnabled()
                  ? "HydraDB hasn't returned any relationships yet. Seed the demo data and give it a moment to index."
                  : "Set HYDRA_DB_API_KEY to see the inferred memory graph."}
              </p>
              <div className="mt-6 flex justify-center">
                <Link href="/">
                  <Button variant="secondary">Back to threads</Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

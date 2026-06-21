import Link from "next/link";
import { SiteHeader, PageContainer } from "@/components/PageContainer";
import { Button } from "@/components/ui/button";
import {
  ActivityTimeline,
  type ActivityEvent,
} from "@/components/ActivityTimeline";
import { recentAgentEvents } from "@/lib/activity";

export const dynamic = "force-dynamic";

export default async function ActivityPage() {
  const rows = await recentAgentEvents(60);

  const events: ActivityEvent[] = rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    summary: r.summary,
    personName: r.personName,
    tabId: r.tabId,
    createdAt: r.createdAt.toISOString(),
    detail: r.detail ?? {},
  }));

  return (
    <>
      <SiteHeader />
      <PageContainer className="py-10 sm:py-14">
        <header className="mb-8 max-w-2xl">
          <p className="text-sm font-medium uppercase tracking-wide text-sage">
            Activity
          </p>
          <h1 className="mt-1 font-serif text-4xl text-ink">
            What the agent has been doing
          </h1>
          <p className="mt-3 text-ink-soft">
            Every interpretation, deliberation, and close — with the memory it
            drew on. Open any entry to see the agent&apos;s work.
          </p>
        </header>

        {events.length > 0 ? (
          <ActivityTimeline events={events} />
        ) : (
          <div className="rounded-2xl border border-dashed border-line bg-paper/60 p-12 text-center">
            <h2 className="font-serif text-2xl text-ink">Nothing yet</h2>
            <p className="mx-auto mt-2 max-w-sm text-ink-soft">
              Share a thought or ask the Committee about a tab, and the agent&apos;s
              work will show up here.
            </p>
            <div className="mt-6 flex justify-center">
              <Link href="/">
                <Button variant="secondary">Back to threads</Button>
              </Link>
            </div>
          </div>
        )}
      </PageContainer>
    </>
  );
}

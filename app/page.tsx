import { prisma } from "@/lib/db";
import { SiteHeader, PageContainer } from "@/components/PageContainer";
import { DashboardGrid } from "@/components/DashboardGrid";
import { Composer } from "@/components/Composer";
import { ConnectionsSection } from "@/components/ConnectionsSection";
import type { TabCardData } from "@/components/TabCard";
import type { Kind } from "@/lib/kinds";

export default async function DashboardPage() {
  const startOfYear = new Date(new Date().getFullYear(), 0, 1);

  const [openTabs, closedThisYear] = await Promise.all([
    prisma.tab.findMany({
      where: { status: "open" },
      include: { person: true },
      orderBy: { openedAt: "asc" },
    }),
    prisma.tab.count({
      where: {
        status: { in: ["closed", "released"] },
        closedAt: { gte: startOfYear },
      },
    }),
  ]);

  const allTabs: TabCardData[] = openTabs.map((t) => ({
    id: t.id,
    title: t.title,
    kind: t.kind as Kind,
    openedAt: t.openedAt.toISOString(),
    personName: t.person.name,
  }));
  const tabs = allTabs.filter((t) => t.kind !== "connect");
  const connections = allTabs.filter((t) => t.kind === "connect");

  return (
    <>
      <SiteHeader />
      <PageContainer className="py-10 sm:py-14">
        <header className="mb-9">
          <h1 className="font-serif text-4xl leading-tight text-ink sm:text-[2.6rem]">
            The open threads
          </h1>
          <p className="mt-2.5 text-[0.95rem] text-ink-faint">
            <span className="font-medium text-ink-soft">
              {tabs.length} {tabs.length === 1 ? "tab" : "tabs"} open
            </span>
            {connections.length > 0 ? (
              <>
                {" · "}
                {connections.length}{" "}
                {connections.length === 1 ? "connection" : "connections"}
              </>
            ) : null}
            {closedThisYear > 0 ? (
              <> {" · "}{closedThisYear} closed this year</>
            ) : null}
          </p>
        </header>

        <Composer />

        {tabs.length > 0 ? (
          <DashboardGrid tabs={tabs} />
        ) : (
          <div className="rounded-2xl border border-dashed border-line bg-paper/60 p-12 text-center">
            <h2 className="font-serif text-2xl text-ink">No open threads</h2>
            <p className="mx-auto mt-2 max-w-sm text-ink-soft">
              Use the box above — share a thought to open a tab, or log someone
              you just met.
            </p>
          </div>
        )}

        <ConnectionsSection connections={connections} />
      </PageContainer>
    </>
  );
}

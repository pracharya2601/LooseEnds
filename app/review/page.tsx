import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { SiteHeader, PageContainer } from "@/components/PageContainer";
import { Card, CardBody } from "@/components/ui/card";
import { KINDS, type Kind, type Goal } from "@/lib/kinds";

export const dynamic = "force-dynamic";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// Headline cards map closed tabs to the choice each one represents.
const HEADLINE: { goal: Goal | "all"; label: string }[] = [
  { goal: "all", label: "tabs closed" },
  { goal: "reconnect", label: "reconnections" },
  { goal: "apologize", label: "honest apologies" },
  { goal: "let_go", label: "honorable goodbyes" },
];

const KIND_ORDER: Kind[] = [
  "silence", "conflict", "apology", "drift", "decision", "connect",
];

export default async function ReviewPage() {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const [closedTabs, openCount, peopleCount] = await Promise.all([
    prisma.tab.findMany({
      where: {
        status: { in: ["closed", "released"] },
        closedAt: { gte: startOfYear },
      },
      select: { kind: true, goal: true, closedAt: true },
    }),
    prisma.tab.count({ where: { status: "open" } }),
    prisma.person.count(),
  ]);

  const totalClosed = closedTabs.length;

  const goalCount = (g: Goal) =>
    closedTabs.filter((t) => t.goal === g).length;

  const headline = HEADLINE.map((h) => ({
    label: h.label,
    n: h.goal === "all" ? totalClosed : goalCount(h.goal as Goal),
  }));

  // Closed per month, Jan → current month.
  const monthsElapsed = now.getMonth();
  const byMonth = Array.from({ length: monthsElapsed + 1 }, (_, m) => ({
    label: MONTHS[m],
    n: closedTabs.filter((t) => t.closedAt && t.closedAt.getMonth() === m)
      .length,
  }));
  const monthMax = Math.max(1, ...byMonth.map((d) => d.n));

  // Distribution across tab kinds.
  const byKind = KIND_ORDER.map((k) => ({
    kind: k,
    label: KINDS[k].label,
    n: closedTabs.filter((t) => t.kind === k).length,
  })).filter((d) => d.n > 0);
  const kindMax = Math.max(1, ...byKind.map((d) => d.n));

  return (
    <>
      <SiteHeader />
      <PageContainer className="max-w-5xl py-10 sm:py-14">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-soft transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" /> Back
        </Link>

        <header className="mb-8 max-w-2xl">
          <p className="text-sm uppercase tracking-wider text-ink-faint">
            This year
          </p>
          <h1 className="mt-1 font-serif text-4xl text-ink">
            What you chose to close
          </h1>
          <p className="mt-3 text-ink-soft">
            None of these closed by accident. Each one you carried, then chose to
            set down — alongside the {openCount} still open across{" "}
            {peopleCount} {peopleCount === 1 ? "person" : "people"}.
          </p>
        </header>

        {totalClosed === 0 ? (
          <Card className="overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-sage-soft via-clay-soft to-sage-soft" />
            <CardBody className="space-y-2 p-10 text-center">
              <h2 className="font-serif text-2xl text-ink">
                Nothing closed yet this year
              </h2>
              <p className="mx-auto max-w-sm text-ink-soft">
                When you set a tab down, it shows up here — a record of what you
                chose to resolve. The shape of your memory is still below.
              </p>
            </CardBody>
          </Card>
        ) : (
          <div className="space-y-5">
            {/* Headline stat cards */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {headline.map((s) => (
                <Card key={s.label} className="overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-sage-soft to-clay-soft" />
                  <CardBody className="p-5 text-center sm:p-6">
                    <div className="font-serif text-5xl text-sage-deep">
                      {s.n}
                    </div>
                    <div className="mt-1.5 text-sm text-ink-soft">
                      {s.label}
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>

            {/* Charts */}
            <div className="grid gap-5 lg:grid-cols-2">
              {/* Closed by month */}
              <Card>
                <CardBody>
                  <h2 className="font-serif text-xl text-ink">
                    Closed by month
                  </h2>
                  <p className="mt-1 text-sm text-ink-soft">
                    When you chose to set things down.
                  </p>
                  <div className="mt-6 flex h-32 items-end gap-2">
                    {byMonth.map((d) => (
                      <div
                        key={d.label}
                        className="flex flex-1 flex-col items-center gap-2"
                      >
                        <div className="flex w-full flex-1 items-end">
                          <div
                            className="w-full rounded-t-md bg-sage/70 transition-all"
                            style={{
                              height: `${Math.max(
                                d.n === 0 ? 3 : 10,
                                Math.round((d.n / monthMax) * 100),
                              )}%`,
                            }}
                            title={`${d.n} closed in ${d.label}`}
                          />
                        </div>
                        <span className="text-[11px] text-ink-faint">
                          {d.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardBody>
              </Card>

              {/* By kind */}
              <Card>
                <CardBody>
                  <h2 className="font-serif text-xl text-ink">By kind</h2>
                  <p className="mt-1 text-sm text-ink-soft">
                    The kinds of threads you let go of.
                  </p>
                  <ul className="mt-6 space-y-3.5">
                    {byKind.map((d) => (
                      <li key={d.kind} className="flex items-center gap-3">
                        <span className="w-16 shrink-0 text-sm text-ink-soft">
                          {d.label}
                        </span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-cream-deep">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.max(
                                6,
                                Math.round((d.n / kindMax) * 100),
                              )}%`,
                              background: `var(--color-${d.kind}-ink)`,
                            }}
                          />
                        </div>
                        <span className="w-5 shrink-0 text-right text-sm tabular-nums text-ink">
                          {d.n}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardBody>
              </Card>
            </div>
          </div>
        )}
      </PageContainer>
    </>
  );
}

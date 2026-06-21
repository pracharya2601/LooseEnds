import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { SiteHeader, PageContainer } from "@/components/PageContainer";
import { Card, CardBody } from "@/components/ui/card";
import { KindBadge } from "@/components/ui/badge";
import { ReflectionView } from "@/components/ReflectionView";
import { FollowUpView } from "@/components/FollowUpView";
import { GOALS, type Kind, type Goal } from "@/lib/kinds";
import { relativeAge } from "@/lib/utils";

export default async function TabDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const tab = await prisma.tab.findUnique({
    where: { id },
    include: { person: true },
  });
  if (!tab) notFound();

  const isOpen = tab.status === "open";

  return (
    <>
      <SiteHeader />
      <PageContainer className="max-w-2xl py-10 sm:py-12">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-soft transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" /> All threads
        </Link>

        {/* Tab context */}
        <div className="mb-8 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-ink-soft">
              {tab.person.name}
              {tab.person.relationshipToUser
                ? ` · ${tab.person.relationshipToUser}`
                : ""}
            </p>
            <KindBadge kind={tab.kind as Kind} />
          </div>
          <h1 className="font-serif text-3xl leading-tight text-ink">
            {tab.title}
          </h1>
          {tab.description ? (
            <p className="leading-relaxed text-ink/90">{tab.description}</p>
          ) : null}
          <p className="text-xs text-ink-faint">
            {relativeAge(tab.openedAt)} · hoping to{" "}
            {GOALS[tab.goal as Goal].toLowerCase()}
          </p>
        </div>

        {isOpen ? (
          tab.kind === "connect" ? (
            <FollowUpView tabId={tab.id} />
          ) : (
            <ReflectionView tabId={tab.id} />
          )
        ) : (
          <Card>
            <CardBody className="space-y-3">
              <p className="text-sm uppercase tracking-wide text-ink-faint">
                {tab.status === "released" ? "Released" : "Closed"}
              </p>
              <p className="leading-relaxed text-ink/90">
                {tab.outcomeNote || "You set this one down."}
              </p>
            </CardBody>
          </Card>
        )}
      </PageContainer>
    </>
  );
}

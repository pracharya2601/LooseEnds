import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { createTab } from "@/app/actions";
import { SiteHeader, PageContainer } from "@/components/PageContainer";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/field";
import { KIND_OPTIONS, GOAL_OPTIONS } from "@/lib/kinds";

export default async function NewTabPage({
  searchParams,
}: {
  searchParams: Promise<{ person?: string }>;
}) {
  const { person: preselected } = await searchParams;
  const people = await prisma.person.findMany({ orderBy: { name: "asc" } });

  if (people.length === 0) {
    return (
      <>
        <SiteHeader />
        <PageContainer className="max-w-xl py-14">
          <Card>
            <CardBody className="space-y-4 text-center">
              <h1 className="font-serif text-2xl text-ink">
                Add someone first
              </h1>
              <p className="text-ink-soft">
                A tab is always about a person. Let&apos;s start there.
              </p>
              <div className="flex justify-center pt-2">
                <Link href="/people/new">
                  <Button>Add someone</Button>
                </Link>
              </div>
            </CardBody>
          </Card>
        </PageContainer>
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      <PageContainer className="max-w-xl py-10 sm:py-14">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-soft transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" /> Back
        </Link>

        <header className="mb-7 space-y-2">
          <h1 className="font-serif text-3xl text-ink">Open a tab</h1>
          <p className="text-ink-soft">One unresolved thread, in your words.</p>
        </header>

        <Card>
          <CardBody>
            <form action={createTab} className="space-y-5">
              <Field label="Who is this about?" htmlFor="personId">
                <Select
                  id="personId"
                  name="personId"
                  defaultValue={preselected ?? ""}
                  required
                >
                  <option value="" disabled>
                    Choose a person
                  </option>
                  {people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                      {p.relationshipToUser ? ` — ${p.relationshipToUser}` : ""}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Title" htmlFor="title" hint="Short. For you.">
                <Input
                  id="title"
                  name="title"
                  placeholder="she went quiet after my promotion"
                  required
                />
              </Field>

              <Field label="What's unresolved?" htmlFor="description">
                <Textarea
                  id="description"
                  name="description"
                  placeholder="Describe what happened and what's been sitting with you..."
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Kind" htmlFor="kind">
                  <Select id="kind" name="kind" defaultValue="" required>
                    <option value="" disabled>
                      Choose a kind
                    </option>
                    {KIND_OPTIONS.map((k) => (
                      <option key={k.value} value={k.value}>
                        {k.label}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="What would closing it look like?" htmlFor="goal">
                  <Select id="goal" name="goal" defaultValue="" required>
                    <option value="" disabled>
                      Choose a goal
                    </option>
                    {GOAL_OPTIONS.map((g) => (
                      <option key={g.value} value={g.value}>
                        {g.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="flex justify-end gap-3 pt-1">
                <Link href="/">
                  <Button type="button" variant="ghost">
                    Cancel
                  </Button>
                </Link>
                <Button type="submit">Open the tab</Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </PageContainer>
    </>
  );
}

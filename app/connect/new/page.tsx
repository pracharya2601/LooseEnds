import Link from "next/link";
import { ArrowLeft, Handshake } from "lucide-react";
import { createConnection } from "@/app/actions";
import { SiteHeader, PageContainer } from "@/components/PageContainer";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/field";

export default function NewConnectionPage() {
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
          <div className="flex size-11 items-center justify-center rounded-full bg-connect text-connect-ink">
            <Handshake className="size-5" />
          </div>
          <h1 className="font-serif text-3xl text-ink">Someone you just met</h1>
          <p className="text-ink-soft">
            Jot it down now, while it&apos;s fresh. Later you can draft a message
            that helps them remember you.
          </p>
        </header>

        <Card>
          <CardBody>
            <form action={createConnection} className="space-y-5">
              <Field label="Their name" htmlFor="name">
                <Input id="name" name="name" placeholder="Priya" required />
              </Field>

              <Field
                label="Where did you meet?"
                htmlFor="metAt"
                hint="The event, the place — whatever will jog their memory."
              >
                <Input
                  id="metAt"
                  name="metAt"
                  placeholder="the AI agents hackathon in SF"
                />
              </Field>

              <Field
                label="What did you talk about?"
                htmlFor="topics"
                hint="The specifics are what make a follow-up land. This becomes memory."
              >
                <Textarea
                  id="topics"
                  name="topics"
                  placeholder="she's building a memory layer for voice agents; we got into how retrieval beats bigger context windows; she just moved from Berlin"
                />
              </Field>

              <Field
                label="Anything you want to follow up on?"
                htmlFor="hook"
                hint="Optional — a reason to reconnect."
              >
                <Input
                  id="hook"
                  name="hook"
                  placeholder="send her the HydraDB docs; grab coffee next week"
                />
              </Field>

              <div className="flex justify-end gap-3 pt-1">
                <Link href="/">
                  <Button type="button" variant="ghost">
                    Cancel
                  </Button>
                </Link>
                <Button type="submit">Save connection</Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </PageContainer>
    </>
  );
}

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createPerson } from "@/app/actions";
import { SiteHeader, PageContainer } from "@/components/PageContainer";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/field";

export default function NewPersonPage() {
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
          <h1 className="font-serif text-3xl text-ink">Add someone</h1>
          <p className="text-ink-soft">
            Just enough to remember who they are to you.
          </p>
        </header>

        <Card>
          <CardBody>
            <form action={createPerson} className="space-y-5">
              <Field label="Their name" htmlFor="name">
                <Input id="name" name="name" placeholder="Jamie" required />
              </Field>

              <Field label="Who are they to you?" htmlFor="relationshipToUser">
                <Input
                  id="relationshipToUser"
                  name="relationshipToUser"
                  placeholder="best friend since college"
                />
              </Field>

              <Field
                label="A little context"
                htmlFor="context"
                hint="History, how they communicate, what matters to them. This becomes memory."
              >
                <Textarea
                  id="context"
                  name="context"
                  placeholder="We met freshman year. She texts in essays when she's happy and goes quiet when she's overwhelmed..."
                />
              </Field>

              <div className="flex justify-end gap-3 pt-1">
                <Link href="/">
                  <Button type="button" variant="ghost">
                    Cancel
                  </Button>
                </Link>
                <Button type="submit">Save & open a tab</Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </PageContainer>
    </>
  );
}

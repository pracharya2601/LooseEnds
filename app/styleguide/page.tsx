import { SiteHeader, PageContainer } from "@/components/PageContainer";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/field";
import { KindBadge } from "@/components/ui/badge";
import { TabCard } from "@/components/TabCard";
import { CommitteeVoice } from "@/components/CommitteeVoice";
import { DraftCard } from "@/components/DraftCard";
import { KIND_OPTIONS, type Kind } from "@/lib/kinds";

const swatches = [
  ["cream", "bg-cream"],
  ["paper", "bg-paper"],
  ["ink", "bg-ink"],
  ["ink-soft", "bg-ink-soft"],
  ["sage", "bg-sage"],
  ["sage-tint", "bg-sage-tint"],
  ["clay", "bg-clay"],
  ["clay-tint", "bg-clay-tint"],
];

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <h2 className="text-sm font-medium uppercase tracking-wider text-ink-faint">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function StyleguidePage() {
  return (
    <>
      <SiteHeader />
      <PageContainer className="space-y-12 py-12">
        <header className="space-y-2">
          <h1 className="font-serif text-4xl text-ink">Design language</h1>
          <p className="text-ink-soft">
            Calm, warm, and quiet. The tab-close should feel like exhaling.
          </p>
        </header>

        <Section title="Palette">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {swatches.map(([name, cls]) => (
              <div key={name} className="space-y-1.5">
                <div className={`h-16 rounded-xl border border-line ${cls}`} />
                <p className="text-xs text-ink-soft">{name}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Type">
          <div className="space-y-3">
            <h1 className="font-serif text-5xl text-ink">Close them on purpose</h1>
            <h2 className="font-serif text-2xl text-ink">
              The friend you keep meaning to text
            </h2>
            <p className="max-w-prose leading-relaxed text-ink/90">
              Body text is Inter — clean and quiet. Every adult carries a few
              dozen unfinished relational things. This is a place to hold them.
            </p>
            <p className="font-serif text-lg italic text-ink-soft">
              Italic Fraunces, for the softer moments.
            </p>
          </div>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Ask the Committee</Button>
            <Button variant="secondary">Keep open</Button>
            <Button variant="clay">Released — let it rest</Button>
            <Button variant="ghost">Cancel</Button>
            <Button variant="quiet">Skip for now</Button>
          </div>
        </Section>

        <Section title="Inputs">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Their name" hint="Who is this about?">
              <Input placeholder="Jamie" />
            </Field>
            <Field label="Kind">
              <Select defaultValue="">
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
            <Field
              label="What's unresolved?"
              hint="In your own words."
              className="sm:col-span-2"
            >
              <Textarea placeholder="She went quiet after my promotion..." />
            </Field>
          </div>
        </Section>

        <Section title="Kind badges">
          <div className="flex flex-wrap gap-2">
            {KIND_OPTIONS.map((k) => (
              <KindBadge key={k.value} kind={k.value as Kind} />
            ))}
          </div>
        </Section>

        <Section title="Tab cards">
          <div className="grid gap-4 sm:grid-cols-2">
            <TabCard
              tab={{
                id: "demo1",
                title: "She went quiet after my promotion",
                kind: "drift",
                openedAt: new Date(Date.now() - 12 * 864e5).toISOString(),
                personName: "Jamie",
              }}
            />
            <TabCard
              tab={{
                id: "demo2",
                title: "I owe him an apology for Christmas",
                kind: "apology",
                openedAt: new Date(Date.now() - 40 * 864e5).toISOString(),
                personName: "Dad",
              }}
            />
          </div>
        </Section>

        <Section title="Committee voices">
          <Card>
            <CardBody className="space-y-6">
              <CommitteeVoice
                voice="steady"
                text="On May 30th you wrote that Jamie's silences almost always mean she's overwhelmed at work, not distant from you. That pattern has held for two years."
              />
              <CommitteeVoice voice="protector" pending />
            </CardBody>
          </Card>
        </Section>

        <Section title="Draft card">
          <DraftCard initial="Hey Jamie — no pressure at all, I just realized it'd been a while. Thinking of you. Coffee sometime soon?" />
        </Section>
      </PageContainer>
    </>
  );
}

import Link from "next/link";
import { cn } from "@/lib/utils";

export function PageContainer({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-3xl px-5 sm:px-6", className)}>
      {children}
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line/60 bg-cream/80 backdrop-blur-md">
      <PageContainer className="flex h-16 items-center justify-between">
        <Link
          href="/"
          className="font-serif text-xl tracking-tight text-ink transition-opacity hover:opacity-70"
        >
          Loose<span className="text-sage">Ends</span>
        </Link>
        <nav className="flex items-center gap-3.5 text-sm text-ink-soft sm:gap-5">
          <Link href="/graph" className="transition-colors hover:text-ink">
            Memory graph
          </Link>
          <Link href="/activity" className="transition-colors hover:text-ink">
            Activity
          </Link>
          <Link
            href="/review"
            className="hidden transition-colors hover:text-ink sm:inline"
          >
            Year in review
          </Link>
        </nav>
      </PageContainer>
    </header>
  );
}

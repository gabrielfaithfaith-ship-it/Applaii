"use client";

import Link from "next/link";
import { Container } from "@/components/ui/primitives";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main-content" className="grid min-h-dvh place-items-center">
      <Container className="max-w-lg text-center">
        <p className="mono text-error">Something went wrong</p>
        <h1 className="mt-3 text-3xl">This view could not be loaded.</h1>
        <p className="mt-3 text-sm text-muted">
          Try again. If the problem continues, check that the environment and database migration are
          configured.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-[var(--radius-sm)] bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Try again
          </button>
          <Link
            href="/"
            className="rounded-[var(--radius-sm)] border border-border px-4 py-2.5 text-sm font-medium hover:bg-surface"
          >
            Return home
          </Link>
        </div>
      </Container>
    </main>
  );
}

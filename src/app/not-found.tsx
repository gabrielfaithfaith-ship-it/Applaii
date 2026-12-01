import Link from "next/link";
import { Container } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <main id="main-content" className="grid-paper grid min-h-dvh place-items-center">
      <Container className="max-w-lg text-center">
        <p className="mono text-primary">404</p>
        <h1 className="mt-3 text-3xl">This page does not exist.</h1>
        <p className="mt-3 text-sm text-muted">
          The link may be old, or the page may belong to a later phase of the product.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex rounded-[var(--radius-sm)] bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Return home
        </Link>
      </Container>
    </main>
  );
}

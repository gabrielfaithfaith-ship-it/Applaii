import Link from "next/link";
import { ButtonLink, Container } from "@/components/ui/primitives";
import { siteConfig } from "@/lib/site";

export function Footer() {
  return (
    <footer className="border-t border-border bg-[#171717] text-white">
      <Container className="grid gap-7 py-10 md:grid-cols-[1.4fr_2fr]">
        <div className="max-w-sm">
          <p className="text-base font-semibold">{siteConfig.brand.name}</p>
          <p className="mt-3 text-sm leading-relaxed text-white/60">
            {siteConfig.brand.description}
          </p>
          <ButtonLink
            href="/free"
            variant="secondary"
            className="mt-4 border-white/20 bg-transparent text-white hover:bg-white/10"
          >
            Try the free tools
          </ButtonLink>
        </div>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
          {siteConfig.footer.columns.map((column) => (
            <div key={column.title}>
              <p className="mono text-primary-light">{column.title}</p>
              <ul className="mt-3 grid gap-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/60 transition-colors duration-150 ease-[var(--ease-out)] hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Container>
      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-2 py-5 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 {siteConfig.brand.name}. All rights reserved.</p>
          <p>Career intelligence with evidence, not promises.</p>
        </Container>
      </div>
    </footer>
  );
}

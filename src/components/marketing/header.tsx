"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/marketing/logo";
import { ButtonLink } from "@/components/ui/primitives";
import { siteConfig } from "@/lib/site";

export function Header() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-border border-t-2 border-t-primary bg-background">
      <div className="shell flex h-16 items-center justify-between gap-6">
        <Link href="/" className="flex items-center gap-2 text-base font-semibold">
          <span
            aria-hidden="true"
            className="grid size-7 place-items-center rounded-[var(--radius-sm)] bg-primary text-primary-foreground"
          >
            <LogoMark className="size-5" />
          </span>
          {siteConfig.brand.name}
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex">
          {siteConfig.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm text-muted transition-colors duration-150 ease-[var(--ease-out)] hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ButtonLink href="/free" className="hidden lg:inline-flex">
            {siteConfig.hero.primaryCta}
          </ButtonLink>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-[var(--radius-sm)] border border-border lg:hidden"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div
        id="mobile-navigation"
        hidden={!open}
        className="overscroll-contain border-t border-border bg-background lg:hidden"
      >
        <nav aria-label="Mobile navigation" className="shell grid gap-1 py-4">
          {siteConfig.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="rounded-[var(--radius-sm)] px-2 py-2.5 text-sm hover:bg-surface"
            >
              {item.label}
            </Link>
          ))}
          <div className="mt-3 border-t border-border pt-4">
            <ButtonLink href="/free" onClick={() => setOpen(false)} className="w-full">
              {siteConfig.hero.primaryCta}
            </ButtonLink>
          </div>
        </nav>
      </div>
    </header>
  );
}

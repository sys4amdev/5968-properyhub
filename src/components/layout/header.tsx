import Link from "next/link";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";

import { NavLinks } from "./nav-link";

export function SiteHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          5968-PropertyHub
        </Link>
        <ThemeToggle />
        <nav
          aria-label="Main"
          className="order-last flex w-full gap-1 sm:order-0 sm:w-auto"
        >
          {NavLinks.map((link) => (
            <Button
              key={link.href}
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<Link href={link.href}>{link.label}</Link>}
            />
          ))}
        </nav>
      </div>
    </header>
  );
}

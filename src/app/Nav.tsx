"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isOwnersPage } from "./owners-chrome";

export type NavItem = { href: string; label: string; external?: boolean };

// Centred pill nav from the design comps. usePathname() returns the path
// WITHOUT the /spartansscout basePath, so these compare cleanly.
export default function Nav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  // Owners' pages: an empty slot the portal fills with its tabs (OwnerPortal, createPortal), so the
  // masthead and the portal's tab bar are one bar (Nikhil, 11 Dec 2026). Full-width second row on phones.
  const slotClass = "order-last flex w-full min-w-0 pb-2 lg:order-none lg:w-auto lg:flex-1 lg:justify-center lg:pb-0";
  // The sign-in page shows the same tabs (Nikhil, 11 Dec 2026). Each one signs the owner straight into that tab.
  if (pathname === "/login")
    return (
      <div id="owner-tabs-slot" className={slotClass}>
        <LoginTabs />
      </div>
    );
  if (isOwnersPage(pathname)) return <div id="owner-tabs-slot" className={slotClass} />;

  return (
    <nav className="flex items-center gap-1 overflow-x-auto whitespace-nowrap [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {items.map((it) => {
        if (it.external) {
          return (
            <a
              key={it.href}
              href={it.href}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full px-3.5 py-2 font-mono text-[0.688rem] uppercase tracking-[0.12em] text-white/60 transition hover:text-white"
            >
              {it.label} ↗
            </a>
          );
        }
        const active =
          it.href === "/" ? pathname === "/" : pathname.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            data-active={active}
            className="rounded-full border border-transparent px-3.5 py-2 font-mono text-[0.688rem] uppercase tracking-[0.12em] text-white/60 transition hover:text-white data-[active=true]:border-white/20 data-[active=true]:bg-white/12 data-[active=true]:text-white"
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}

// The portal's tabs, as they look in the masthead once signed in (OwnerPortal), for the sign-in page.
const LOGIN_TABS = [
  { key: "plan", label: "Plan", short: "Plan" },
  { key: "pool", label: "Final pool", short: "Pool" },
  { key: "owners", label: "Owners’ Circle", short: "Owners" },
  { key: "live", label: "War Zone", short: "War Zone" },
];
function LoginTabs() {
  const signInTo = (next: string) => `/login?next=${encodeURIComponent(next)}`;
  return (
    <nav className="flex w-full min-w-0 items-center gap-1 lg:w-auto" aria-label="Owners’ portal">
      {LOGIN_TABS.map((t) => (
        <Link
          key={t.key}
          href={signInTo(`/owners?tab=${t.key}`)}
          className="flex-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-center text-[0.8rem] font-medium text-white/65 transition hover:text-white sm:px-4 sm:text-sm lg:flex-none"
        >
          <span className="sm:hidden">{t.short}</span>
          <span className="hidden sm:inline">{t.label}</span>
          {t.key === "live" && <span className="ml-1.5 hidden rounded-full bg-gold-fill px-1.5 py-0.5 align-middle text-[0.6rem] font-semibold uppercase tracking-wide text-gold sm:inline">soon</span>}
        </Link>
      ))}
      <Link
        href={signInTo("/api/library")}
        className="ml-1 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FF1F8E] px-3 py-1.5 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(255,31,142,.35)] transition hover:bg-[#E0127A] sm:px-3.5"
      >
        <span aria-hidden>▶</span>
        <span className="hidden sm:inline">Ball Library</span>
        <span className="sr-only sm:hidden">Library</span>
      </Link>
      <a
        href="https://playfulventures.co.in/rules"
        target="_blank"
        rel="noopener noreferrer"
        className="hidden shrink-0 rounded-full px-3 py-1.5 text-sm text-white/65 hover:text-white sm:inline-flex"
      >
        Rules ↗
      </a>
    </nav>
  );
}

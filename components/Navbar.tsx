'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/linked-list', label: 'Doubly Linked List' },
  { href: '/tree', label: 'Tree' },
  { href: '/graph', label: 'Graph' },
];

export function Navbar() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-brand-blue/60 bg-navy/90 backdrop-blur">
      <nav aria-label="Main" className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 rounded-md text-lg font-bold text-slate-100 hover:text-white">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-md bg-brand-blue font-mono text-sm text-brand-yellow">
            *p
          </span>
          C Programming Tutor
        </Link>
        <ul className="flex flex-wrap gap-2">
          {LINKS.map(({ href, label }) => {
            const active = pathname === href;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-block rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? 'border-brand-yellow bg-brand-yellow text-navy'
                      : 'border-brand-sky/60 text-slate-100 hover:border-brand-yellow hover:text-brand-lemon'
                  }`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}

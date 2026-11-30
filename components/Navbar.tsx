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
    <header className="border-b border-black bg-white">
      <nav aria-label="Main" className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4">
        <Link href="/" className="text-lg font-bold text-black">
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
                  className={`inline-block rounded-md border border-black px-3 py-1.5 text-sm font-medium transition-colors ${
                    active ? 'bg-black text-white' : 'bg-white text-black hover:bg-black hover:text-white'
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

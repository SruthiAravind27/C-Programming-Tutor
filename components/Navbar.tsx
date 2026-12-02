'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/linked-list', label: 'Doubly Linked List' },
  { href: '/tree', label: 'Tree' },
  { href: '/graph', label: 'Graph' },
];

/** Switches between dark (default) and light, remembering the choice in this browser. */
function ThemeToggle() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  }, []);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {}
    setTheme(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      className="inline-block rounded-md border border-ink bg-paper px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-ink hover:text-paper"
    >
      {theme === 'dark' ? '☀ Light' : '☾ Dark'}
    </button>
  );
}

export function Navbar() {
  const pathname = usePathname();
  return (
    <header className="border-b border-ink bg-paper">
      <nav aria-label="Main" className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4">
        <Link href="/" className="text-lg font-bold text-ink">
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
                  className={`inline-block rounded-md border border-ink px-3 py-1.5 text-sm font-medium transition-colors ${
                    active ? 'bg-ink text-paper' : 'bg-paper text-ink hover:bg-ink hover:text-paper'
                  }`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
          <li>
            <ThemeToggle />
          </li>
        </ul>
      </nav>
    </header>
  );
}

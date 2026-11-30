import Link from 'next/link';
import { PointerLoop } from '@/components/visualizations/PointerLoop';
import { StackMemory } from '@/components/visualizations/StackMemory';
import { DefinitionCards } from '@/components/home/DefinitionCards';

export default function HomePage() {
  return (
    <>
      <section className="mb-6 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
          See what your <span className="text-brand-yellow">pointers</span> are really doing.
        </h1>
        <p className="mt-3 text-slate-300">
          Every variable lives at an address. A pointer is just a variable that stores one of those addresses. Explore the
          loop below, then watch pointers build{' '}
          <Link href="/linked-list" className="text-brand-lemon underline underline-offset-2 hover:text-brand-yellow">
            linked lists
          </Link>
          ,{' '}
          <Link href="/tree" className="text-brand-lemon underline underline-offset-2 hover:text-brand-yellow">
            trees
          </Link>{' '}
          and{' '}
          <Link href="/graph" className="text-brand-lemon underline underline-offset-2 hover:text-brand-yellow">
            graphs
          </Link>
          .
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-labelledby="loop-heading" className="card p-4 sm:p-6">
          <h2 id="loop-heading" className="text-lg font-semibold text-slate-100">
            A loop of pointers
          </h2>
          <p className="mb-2 text-sm text-slate-400">
            <code className="font-mono text-sky-300">struct Cell {'{'} struct Cell *next; {'}'} c[6];</code>
          </p>
          <PointerLoop />
        </section>

        <aside aria-labelledby="stack-heading" className="card p-4 sm:p-5">
          <h2 id="stack-heading" className="text-lg font-semibold text-slate-100">
            Stack &amp; heap
          </h2>
          <p className="mb-3 text-sm text-slate-400">Push and pop function frames, then free the heap block.</p>
          <StackMemory />
        </aside>
      </div>

      <DefinitionCards />
    </>
  );
}

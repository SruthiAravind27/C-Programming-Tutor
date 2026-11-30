import Link from 'next/link';
import { PointerLoop } from '@/components/visualizations/PointerLoop';
import { StackMemory } from '@/components/visualizations/StackMemory';
import { DefinitionCards } from '@/components/home/DefinitionCards';

export default function HomePage() {
  return (
    <>
      <section className="mb-10 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">See what your pointers are really doing.</h1>
        <p className="mt-4 leading-relaxed">
          Every variable lives at an address. A pointer is just a variable that stores one of those addresses. Explore the
          loop below, then watch pointers build{' '}
          <Link href="/linked-list" className="underline underline-offset-2">
            linked lists
          </Link>
          ,{' '}
          <Link href="/tree" className="underline underline-offset-2">
            trees
          </Link>{' '}
          and{' '}
          <Link href="/graph" className="underline underline-offset-2">
            graphs
          </Link>
          .
        </p>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-labelledby="loop-heading" className="card p-6">
          <h2 id="loop-heading" className="text-lg font-bold">
            A loop of pointers
          </h2>
          <p className="mb-4 font-mono text-sm">struct Cell {'{'} struct Cell *next; {'}'} c[6];</p>
          <PointerLoop />
        </section>

        <aside aria-labelledby="stack-heading" className="card p-6">
          <h2 id="stack-heading" className="text-lg font-bold">
            Stack &amp; heap
          </h2>
          <p className="mb-4 text-sm">Push and pop function frames, then free the heap block.</p>
          <StackMemory />
        </aside>
      </div>

      <DefinitionCards />
    </>
  );
}

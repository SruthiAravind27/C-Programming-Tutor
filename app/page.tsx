import Link from 'next/link';
import { PointerExample } from '@/components/home/PointerExample';
import { DefinitionCards } from '@/components/home/DefinitionCards';

export default function HomePage() {
  return (
    <>
      <DefinitionCards />

      <section className="mb-10 max-w-3xl">
        <p className="text-lg leading-relaxed sm:text-xl">
          Explore the loop below, then watch pointers build{' '}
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

      <PointerExample />
    </>
  );
}

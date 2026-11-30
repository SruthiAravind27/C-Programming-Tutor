import { CodeBlock } from '@/components/CodePanel/CodeBlock';

const CARDS = [
  {
    title: 'Memory allocation',
    points: [
      'Stack: local variables, created automatically when a function is called and destroyed when it returns. Fast, but small and short-lived.',
      'Heap: memory you request at run time with malloc (uninitialised) or calloc (zero-filled). It lives until you free it.',
    ],
    code: 'int local = 5;                        // stack\nint *arr = malloc(10 * sizeof(int));   // heap',
  },
  {
    title: 'Deallocation',
    points: [
      'free(p) returns heap memory to the allocator. Every malloc needs exactly one free.',
      'Forgetting free leaks memory. Using p after free is a dangling pointer, so set p = NULL afterwards.',
    ],
    code: 'free(arr);\narr = NULL;   // no dangling pointer',
  },
  {
    title: 'Pointers',
    points: [
      'A pointer is a variable whose value is a memory address.',
      '&x gives the address of x; *p dereferences p (follows the address). NULL means "points nowhere", so check before dereferencing.',
    ],
    code: 'int x = 7;\nint *p = &x;   // p holds x\'s address\n*p = 8;        // writes to x',
  },
  {
    title: 'Arrays',
    points: [
      'Array elements sit next to each other in memory (contiguous).',
      'In most expressions an array decays to a pointer to its first element, and p + i moves i elements (i * sizeof(*p) bytes), not i bytes.',
    ],
    code: 'int a[3] = {1, 2, 3};\nint *p = a;          // same as &a[0]\nprintf("%d", *(p + 2)); // 3',
  },
];

export function DefinitionCards() {
  return (
    <section aria-labelledby="defs-heading" className="mt-16">
      <h2 id="defs-heading" className="mb-6 text-2xl font-bold">
        Key ideas
      </h2>
      <div className="grid gap-6 md:grid-cols-2">
        {CARDS.map((c) => (
          <article key={c.title} className="card flex min-w-0 flex-col gap-4 p-6">
            <h3 className="text-lg font-bold">{c.title}</h3>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
              {c.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <CodeBlock code={c.code} lineNumbers={false} className="mt-auto border-t border-black pt-3" />
          </article>
        ))}
      </div>
    </section>
  );
}

const CARDS = [
  {
    title: 'Memory address',
    text: 'Every piece of data in your program is stored somewhere in memory. Its address is the number that says exactly where, like a house number on a street.',
  },
  {
    title: 'Pointer',
    text: 'A pointer is a variable that holds an address instead of a regular value. It tells you where to find something, so you can go there and read or change it.',
  },
  {
    title: 'Memory allocation',
    text: 'Allocation means asking the computer for a block of memory while your program is running. You get back the address of that block and can use it for as long as you need.',
  },
  {
    title: 'Memory deallocation',
    text: 'Deallocation means giving that memory back when you are finished with it. If you forget, the memory is wasted. If you keep using it afterwards, your program can break.',
  },
];

export function DefinitionCards() {
  return (
    <section aria-labelledby="defs-heading" className="mb-12">
      <h1 id="defs-heading" className="mb-6 text-3xl font-bold tracking-tight sm:text-4xl">
        Key ideas
      </h1>
      <div className="grid gap-6 md:grid-cols-2">
        {CARDS.map((c) => (
          <article key={c.title} className="card flex min-w-0 flex-col gap-3 p-6">
            <h2 className="text-2xl font-bold">{c.title}</h2>
            <p className="text-lg leading-relaxed sm:text-xl">{c.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

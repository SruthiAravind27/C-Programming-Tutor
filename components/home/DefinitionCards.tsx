const CARDS = [
  {
    title: 'Memory address',
    text: 'Every piece of data in your program is stored somewhere in memory. Its address is the number that says exactly where, like a house number on a street.',
  },
  {
    title: 'Pointers',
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
    <section aria-labelledby="defs-heading" className="mb-6">
      <h1 id="defs-heading" className="mb-3 text-3xl font-bold tracking-tight">
        Key Terms:
      </h1>
      <ul className="grid list-disc gap-x-10 gap-y-2 pl-6 text-lg leading-snug lg:grid-cols-2 lg:text-base xl:text-lg">
        {CARDS.map((c) => (
          <li key={c.title}>
            <span className="font-bold">{c.title}:</span> {c.text}
          </li>
        ))}
      </ul>
    </section>
  );
}

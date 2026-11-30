# C Programming Tutor

Interactive C Programming Tool for visualizing pointers, addresses, memory allocation, and ADTs.

- **Home:** a ring of pointers you can hover and step through with `p = p->next`, a stack and heap view with push/pop frames and `free()`, and beginner reference cards.
- **ADTs:** Doubly Linked List, Binary Search Tree, and Graph (adjacency list). Each operation animates step by step, highlights the C line responsible for each pointer change, and explains what happened in memory. Removing a node shows the would-be dangling pointers in red before they are rewired, and then shows the `free()`.

Built with Next.js (App Router), React, TypeScript, Tailwind CSS, and Framer Motion. There is no database; all state lives in the browser.

## Getting started

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Other scripts:

| Command             | What it does                    |
| ------------------- | ------------------------------- |
| `npm run build`     | Production build                |
| `npm start`         | Serve the production build      |
| `npm run typecheck` | Type-check without emitting     |

## Deploying to Vercel

**Option A: dashboard**

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. In Vercel, click **Add New… → Project** and import the repository.
3. Keep the detected defaults (Framework: Next.js, build command `next build`) and click **Deploy**.

**Option B: CLI**

```bash
npm i -g vercel
vercel          # preview deployment
vercel --prod   # production deployment
```

No environment variables are needed.

## Project structure

```
app/
  layout.tsx                 Root layout: navbar, theme, reduced-motion support
  page.tsx                   Home: pointer loop, stack/heap, definitions
  linked-list/page.tsx       Doubly linked list lab
  tree/page.tsx              Binary search tree lab
  graph/page.tsx             Graph (adjacency list) lab
  api/snippets/route.ts      GET /api/snippets: list of operations
  api/snippets/[op]/route.ts GET /api/snippets/:op: C code + line markers
components/
  Navbar.tsx
  CodePanel/                 Syntax-highlighted code with active-line highlighting
  adt/                       Shared lab layout, playback controls, explanations, and one *Lab per ADT
  visualizations/            SVG renderers: PointerLoop, StackMemory, LinkedListViz, TreeViz, GraphViz
  home/DefinitionCards.tsx
hooks/useStepPlayer.ts       Plays an operation's steps (play/pause/step/speed)
lib/
  adt/                       Pure TypeScript logic: linkedList.ts, bst.ts, graph.ts
  snippets/data.ts           Every C snippet, keyed by operation id
  addresses.ts               Fake heap allocator (stable, realistic addresses)
  trace.ts                   Step/Operation types and the Tracer
  highlight.ts               Tiny C tokenizer
```

## How it works

- **Logic is separate from rendering.** Each operation in `lib/adt` (for example `insertTail`) is a pure function that returns an `Operation`: a list of steps, each holding a full snapshot of the data structure, the code lines that ran, and an explanation. The visualizations only draw the current snapshot, and Framer Motion animates the difference between snapshots.
- **Code lines are tagged by name, not by number.** In `lib/snippets/data.ts`, a line ending in `⟦malloc⟧` can be referenced as `'malloc'` by a step. The API route strips the markers and returns `{ code, marks }`, so editing a snippet never breaks the highlighting.
- **Addresses are stable.** `lib/addresses.ts` assigns each node an address once at `malloc` time, using 16-byte-aligned chunks. Like glibc, it reuses freed chunks, so you can sometimes watch `malloc` return memory that was just freed.

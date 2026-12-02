# C Programming Tutor

An interactive website that helps beginners **see** what pointers and memory are doing in C. Instead of reading about addresses, `malloc` and `free`, you click through animated diagrams. Each one shows the value, the address, and the pointer arrows changing one step at a time.

**Who it's for:** students learning C who find pointers, memory addresses, and dynamic memory hard to picture.

**What makes it useful:**

- Every pointer is drawn as an arrow, and every memory cell shows its address.
- Operations run step by step, so you can pause, go back, and replay.
- The C line that causes each change is highlighted next to the diagram.
- Dangerous moments, such as a pointer to memory that is about to be freed, are flagged in red.
- It's easy on the eyes and accessible:
  - dark mode by default, with a light mode toggle
  - colour-blind-safe colours (the Okabe-Ito blue and yellow)
  - keyboard support, and reduced motion when your system asks for it

Built with Next.js (App Router), React, TypeScript, Tailwind CSS and Framer Motion. There is no database or login; everything runs in the browser.

---

## The four pages

The navigation bar at the top of every page links to all four pages. It also has the **☀ Light / ☾ Dark** button, and your choice is remembered.

### 1. Home (`/`)

The starting point. It introduces the core ideas, then walks through a hands-on example.

- **Key Terms:** short, plain-English definitions of four ideas:
  - **Memory address:** where a piece of data lives
  - **Pointers:** variables that hold an address
  - **Memory allocation:** asking for memory while the program runs
  - **Memory deallocation:** giving memory back when you're done
- **Example:** the array `A = ['P','O','I','N','T','E','R','S']`, with a four-step loop for any letter:

  **A[i]** (the value) → **&A[i]** (ask for its address) → **Memory address** (where it lives) → **\*(A + i)** (go to that address and read the value back) → back to **A[i]**

  For the first letter the labels are `&A` and `*A`.
  - Press **Start / Next** to walk through every letter, or click any letter or box to jump to it.
  - The arrow being used is drawn bold, and a sentence under the loop explains each step.
- **Memory panel:** a table of the 8 memory boxes that hold `A`, showing each one's address, value and name.
  - The box being used is highlighted.
  - On the address steps the address is emphasised; on the value steps, the value is.
  - This shows that reading a value uses a memory box without changing it.

### 2. Doubly Linked List (`/linked-list`)

A list where every node is a separate `malloc`'d block holding a value and two pointers, `next` and `prev`.

- **Add Node:** insert at the **Head**, the **Tail**, or a chosen **Index**.
- **Remove Node:** delete the first node with a given value.
- **Reset / Clear:** return to the starting list, or empty it.
- Watch `malloc` hand out an address, then see `next` and `prev` get rewired one pointer at a time.
- When a node is removed, the pointers that would dangle turn red before they are fixed. Then `free()` runs.

### 3. Binary Search Tree (`/tree`)

A pointer-based binary search tree with `left` and `right` child pointers.

- **Add Node:** the new key walks down the tree, comparing at each node, until it finds its spot.
- **Remove Node:** shows all three textbook cases, each with a quick-pick button:
  - **Leaf:** no children, so the node is simply unlinked.
  - **One child:** the child is spliced up into the node's place.
  - **Two children:** the in-order successor's value is copied in, then the successor is removed.
- Every parent-pointer change is animated before `free()` runs.

### 4. Graph (`/graph`)

A graph stored as an **adjacency list**: an array `adj[]` where each slot points to a linked list of neighbours.

- **Add Vertex / Remove Vertex** and **Add Edge / Remove Edge** between chosen vertices.
- The drawn graph and the linked lists in memory update together, so you can see that an edge is really just a node in two lists.
- Edge removal uses the pointer-to-pointer (`Node **`) technique, followed by `free()`.

**On the three data-structure pages**, the layout has the same three parts:

- a **visualization**
- a **code panel** that highlights the C line responsible for each change
- a **"What happened in memory"** explanation

The playback controls let you play, pause, step forward or back, and change the speed.

---

## Viewing the project

### Run it locally with live reload

Requires **Node.js 20 or newer**.

```bash
git clone https://github.com/SruthiAravind27/C-Programming-Tutor.git
cd C-Programming-Tutor
npm install
npm run dev
```

Then open **http://localhost:3000** in your browser. The development server reloads the page automatically whenever you save a file, so you can see changes live as you edit.

### View it on another device on your network

To try it on a phone or tablet connected to the same Wi-Fi:

```bash
npm run dev -- -H 0.0.0.0
```

Then visit `http://<your-computer's-IP>:3000` on the other device. On a Mac, `ipconfig getifaddr en0` prints your IP.

### Run the production build

```bash
npm run build
npm start
```

This also serves at http://localhost:3000, but optimised as it would be in production.

### Publish a live public site (Vercel)

**Option A: dashboard**

1. Push this repository to GitHub.
2. In [Vercel](https://vercel.com), click **Add New… → Project** and import the repository.
3. Keep the detected defaults (Framework: Next.js, build command `next build`) and click **Deploy**.

Vercel gives you a public URL. Every push to `main` then redeploys the live site automatically.

**Option B: command line**

```bash
npm i -g vercel
vercel          # preview deployment
vercel --prod   # production deployment
```

No environment variables are needed.

### Scripts

| Command             | What it does                                   |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Start the development server with live reload  |
| `npm run build`     | Create a production build                      |
| `npm start`         | Serve the production build                     |
| `npm run typecheck` | Check TypeScript types without building        |

---

## Project structure

```
C-Programming-Tutor/
├── app/                          Pages and API routes (Next.js App Router)
│   ├── layout.tsx                Shared layout: navbar, dark/light theme, page container
│   ├── globals.css               Theme colours (light + dark) and shared styles
│   ├── icon.svg                  Browser tab icon
│   ├── page.tsx                  Home page: Key Terms + Example
│   ├── linked-list/page.tsx      Doubly Linked List page
│   ├── tree/page.tsx             Binary Search Tree page
│   ├── graph/page.tsx            Graph page
│   └── api/snippets/
│       ├── route.ts              GET /api/snippets: list of operations
│       └── [op]/route.ts         GET /api/snippets/:op: C code + highlighted-line markers
│
├── components/
│   ├── Navbar.tsx                Top bar: page links + light/dark toggle
│   ├── MotionProvider.tsx        Turns animations down when reduced motion is requested
│   ├── home/
│   │   ├── DefinitionCards.tsx   "Key Terms" bullet list
│   │   └── PointerExample.tsx    Example section: links the loop and the memory panel
│   ├── visualizations/
│   │   ├── svg.tsx               Shared colours, arrows and arrowheads
│   │   ├── PointerLoop.tsx       Home: the A[i] → &A[i] → address → *A loop
│   │   ├── StackMemory.tsx       Home: the memory table for array A
│   │   ├── LinkedListViz.tsx     Draws the doubly linked list
│   │   ├── TreeViz.tsx           Draws the binary search tree
│   │   └── GraphViz.tsx          Draws the graph and its adjacency lists
│   ├── adt/
│   │   ├── AdtLayout.tsx         Shared layout for the three data-structure pages
│   │   ├── PlaybackControls.tsx  Play / pause / step / speed
│   │   ├── ExplanationPanel.tsx  "What happened in memory" text
│   │   ├── LinkedListLab.tsx     Controls + state for the linked list page
│   │   ├── TreeLab.tsx           Controls + state for the tree page
│   │   ├── GraphLab.tsx          Controls + state for the graph page
│   │   └── parseInput.ts         Validates numbers typed into the controls
│   └── CodePanel/
│       ├── CodePanel.tsx         Loads a C snippet and shows it
│       └── CodeBlock.tsx         Renders code and highlights the active line
│
├── hooks/
│   └── useStepPlayer.ts          Plays an operation's steps (play/pause/step/speed)
│
├── lib/
│   ├── adt/
│   │   ├── linkedList.ts         Linked list operations (insert head/tail/index, delete)
│   │   ├── bst.ts                Tree operations (insert, remove)
│   │   └── graph.ts              Graph operations (add/remove vertex and edge)
│   ├── snippets/
│   │   ├── data.ts               Every C code snippet, with named line markers
│   │   └── index.ts              Strips the line markers and builds each snippet
│   ├── addresses.ts              Fake heap allocator that gives realistic, stable addresses
│   ├── trace.ts                  Step/Operation types and the Tracer that records steps
│   └── highlight.ts              Tiny C syntax highlighter
│
├── tailwind.config.ts            Tailwind setup and theme colour names
├── next.config.ts                Next.js settings
├── tsconfig.json                 TypeScript settings
└── package.json                  Dependencies and scripts
```

## How it works

- **Logic is separate from drawing.**
  - Each operation in `lib/adt` (for example `insertTail`) is a plain function that returns a list of steps.
  - Each step holds a snapshot of the data structure, the code lines that ran, and an explanation.
  - The visualizations draw the current snapshot, and Framer Motion animates the difference between snapshots.
- **Code lines are tagged by name, not by number.**
  - In `lib/snippets/data.ts`, a line ending in `⟦malloc⟧` can be referred to as `'malloc'` by a step.
  - The API route strips the markers before sending the code, so editing a snippet never breaks the highlighting.
- **Addresses stay stable.**
  - `lib/addresses.ts` gives each node an address once, when it is `malloc`'d.
  - Like a real allocator, it reuses freed memory, so sometimes `malloc` returns an address that was just freed.
- **Theme colours live in one place.**
  - Light and dark colours are CSS variables in `app/globals.css`.
  - Tailwind (`ink`, `paper`, `node`, `pointer`) and the SVG diagrams (`components/visualizations/svg.tsx`) both read from those variables.

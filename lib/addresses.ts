/**
 * A tiny fake heap allocator that hands out realistic-looking addresses.
 *
 * - Addresses are assigned once at malloc time and stored on the node, so a
 *   node's address never changes during its lifetime.
 * - Like glibc's tcache, freed chunks are reused LIFO, so students can see
 *   that `malloc` may hand back memory that was just `free`d.
 * - Everything is deterministic (no Math.random), so server and client
 *   renders always agree.
 */

export interface Heap {
  /** Next never-used address (bump pointer). */
  next: number;
  /** Freed chunk addresses, reused last-in-first-out. */
  free: number[];
}

export const createHeap = (base: number): Heap => ({ next: base, free: [] });

/** glibc chunk size: payload + 8-byte header, rounded up to 16, minimum 32. */
export const chunkSize = (bytes: number): number => Math.max(32, Math.ceil((bytes + 8) / 16) * 16);

export function heapAlloc(heap: Heap, bytes: number): { addr: number; reused: boolean } {
  const recycled = heap.free.pop();
  if (recycled !== undefined) return { addr: recycled, reused: true };
  const addr = heap.next;
  heap.next += chunkSize(bytes);
  return { addr, reused: false };
}

export function heapFree(heap: Heap, addr: number): void {
  heap.free.push(addr);
}

/** Format a number as a lowercase C-style hex address, e.g. 0x5581a0. */
export const hex = (n: number): string => `0x${n.toString(16)}`;

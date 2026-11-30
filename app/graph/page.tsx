import type { Metadata } from 'next';
import { GraphLab } from '@/components/adt/GraphLab';

export const metadata: Metadata = {
  title: 'Graph',
  description: 'An adjacency-list graph in C: arrays of linked lists, pointer-to-pointer removal and free().',
};

export default function GraphPage() {
  return <GraphLab />;
}

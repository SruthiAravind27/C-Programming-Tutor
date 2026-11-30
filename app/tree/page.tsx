import type { Metadata } from 'next';
import { TreeLab } from '@/components/adt/TreeLab';

export const metadata: Metadata = {
  title: 'Binary Search Tree',
  description: 'Insert and delete in a pointer-based binary search tree, with every left/right pointer change animated.',
};

export default function TreePage() {
  return <TreeLab />;
}

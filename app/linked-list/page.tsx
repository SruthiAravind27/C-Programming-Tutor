import type { Metadata } from 'next';
import { LinkedListLab } from '@/components/adt/LinkedListLab';

export const metadata: Metadata = {
  title: 'Doubly Linked List',
  description: 'Watch malloc, free and pointer rewiring in a doubly linked list, line by line.',
};

export default function LinkedListPage() {
  return <LinkedListLab />;
}

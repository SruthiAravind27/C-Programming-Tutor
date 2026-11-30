import type { Metadata, Viewport } from 'next';
import { Navbar } from '@/components/Navbar';
import { MotionProvider } from '@/components/MotionProvider';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'C Programming Tutor', template: '%s · C Programming Tutor' },
  description:
    'Interactive visualizations of C pointers, memory addresses, dynamic memory allocation, and pointer-based data structures.',
};

export const viewport: Viewport = {
  themeColor: '#FFFFFF',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <MotionProvider>
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 py-8 sm:py-12">{children}</main>
        </MotionProvider>
      </body>
    </html>
  );
}

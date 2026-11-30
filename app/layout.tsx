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
  themeColor: '#0F172A',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <MotionProvider>
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8">{children}</main>
          <footer className="mx-auto max-w-7xl px-4 pb-8 pt-4 text-xs text-slate-400">
            Addresses shown are simulated but follow real 64-bit layout rules (8-byte pointers, 16-byte malloc alignment).
          </footer>
        </MotionProvider>
      </body>
    </html>
  );
}

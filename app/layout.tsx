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
  themeColor: '#121212',
};

/** Dark is the default; apply a saved "light" choice before first paint so the page doesn't flash. */
const THEME_SCRIPT = `try{if(localStorage.getItem('theme')==='light')document.documentElement.dataset.theme='light'}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen">
        <MotionProvider>
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
        </MotionProvider>
      </body>
    </html>
  );
}

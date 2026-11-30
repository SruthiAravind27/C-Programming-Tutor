import type { Config } from 'tailwindcss';

/**
 * The UI is strictly black and white. The only colours are used inside the
 * visualizations: blue for nodes and yellow for pointers (see components/visualizations/svg.tsx).
 */
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        node: '#3B82F6',
        pointer: '#FACC15',
      },
      fontFamily: {
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'Liberation Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;

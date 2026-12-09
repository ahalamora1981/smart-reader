import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/newsreader/400.css';
import '@fontsource/newsreader/400-italic.css';
import '@fontsource/source-serif-4/400.css';
import '@fontsource/jetbrains-mono/400.css';

import 'katex/dist/katex.min.css';

import './design/index.css';
import App from './App';

if (import.meta.env.DEV) {
  // Dev-only handle so the Playwright suites (and the browser console) can drive
  // stores directly. Stripped from production builds.
  void Promise.all([
    import('./lib/store/chat'),
    import('./lib/store/lookup'),
    import('./lib/store/reader'),
    import('./lib/store/scan'),
    import('./components/lookup/InlineText'),
  ]).then(([chat, lookup, reader, scan, inline]) => {
    (window as unknown as Record<string, unknown>).__sr = {
      chat: chat.useChat,
      lookup: lookup.useLookup,
      reader: reader.useReader,
      scan: scan.useScan,
      /** Renders inline markdown/math into a detached node — used by probe scripts. */
      renderInline: (text: string) => {
        const host = document.createElement('div');
        createRoot(host).render(<inline.InlineText text={text} />);
        return host;
      },
    };
  });
}

const root = document.getElementById('root');
if (!root) throw new Error('#root not found');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
);

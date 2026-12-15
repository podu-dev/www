import localFont from 'next/font/local';

// Self-hosted: no Google Fonts requests. The display and body faces are preloaded: nearly every page shows both above
// the fold, and with them in hand before first paint headings and paragraphs don't rewrap on the swap. The mono face
// isn't preloaded (less above the fold, and the fallback matches its 0.6em advance exactly, so a late swap moves
// nothing). Every face uses a metric-adjusted fallback from font-fallbacks.css instead of next/font's Arial-only one.
export const display = localFont({
  src: '../fonts/space-grotesk-500.woff2',
  weight: '500',
  display: 'swap',
  preload: true,
  variable: '--font-display',
  adjustFontFallback: false,
  fallback: ['Podu Display Fallback', 'ui-sans-serif', 'system-ui', 'sans-serif'],
});

export const body = localFont({
  src: '../fonts/instrument-sans.woff2',
  weight: '400 600',
  display: 'swap',
  preload: true,
  variable: '--font-body',
  adjustFontFallback: false,
  fallback: ['Podu Body Fallback', 'ui-sans-serif', 'system-ui', 'sans-serif'],
});

export const mono = localFont({
  src: '../fonts/jetbrains-mono-500.woff2',
  weight: '500',
  display: 'swap',
  preload: false,
  variable: '--font-mono',
  adjustFontFallback: false,
  fallback: ['Podu Mono Fallback', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
});

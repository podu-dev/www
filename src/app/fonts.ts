import localFont from 'next/font/local';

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

// <head> bits shared by both root layouts (portfolio and print).
// The favicon is the file-based src/app/icon.svg, which Next.js links on every page.
import { preload } from 'react-dom';

const FONTS = ['/assets/fonts/Geist-Variable.woff2', '/assets/fonts/GeistMono-Variable.woff2'];

/** Preload the two variable fonts every page uses (call from a root layout; React dedupes and hoists). */
export function preloadFonts(): void {
  FONTS.forEach((href) => preload(href, { as: 'font', type: 'font/woff2', crossOrigin: '' }));
}

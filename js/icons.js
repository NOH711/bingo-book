// Icônes au trait des univers (dessin vectoriel, net à toutes les tailles).
import { esc } from './util.js';

const line = (body) => `<svg class="ico-line" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${body}</svg>`;

const ICONS = {
  rp: line('<path d="M24 3 35 6l1 5 9-1-3 7 1 9c0 9-9 14-19 19C14 40 5 35 5 26l1-9-3-7 9 1 1-5Z"/><path d="M15 9.5c6-2 12-2 18 0M12 33l12 7 12-7"/><path d="M14 30V17h5a4 4 0 0 1 0 8h-5m5 0 4 5M27 30V17h5a4 4 0 0 1 0 8h-5"/>'),
  fortnite: line('<path d="M16 4h17v8h-8v7h7v8h-7v16l-9 2Z"/><path d="M16 9H3l2 15-2 16 13-2M33 9h12l-2 15 2 15-20-2"/>'),
  roblox: line('<path d="M13 3 45 13 35 45 3 35Z"/><path d="m21.500 18.500 8 2.500-2.500 8-8-2.500Z"/>'),
  discussion: line('<path d="M19 6c9 0 16 5.500 16 12.500S28 31 19 31c-2 0-4-.3-5.800-.8L5 33l2.500-6C4.700 24.700 3 21.800 3 18.500 3 11.500 10 6 19 6Z"/><path d="M12 16h14M12 21h10M38 18c4 2 7 5.500 7 9.700 0 2.800-1.300 5.200-3.400 7L43 41l-7-2.600c-1.300.3-2.600.5-4 .5-5 0-9.400-2.300-11.500-5.600"/>'),
};
export const BOOK_ICON = line('<path d="M10 5h26a3 3 0 0 1 3 3v35H12a4 4 0 0 1-4-4V7a2 2 0 0 1 2-2Z"/><path d="M8 39a4 4 0 0 1 4-4h27"/><path d="m23.500 11 7.500 4.300v8.700l-7.500 4.300L16 24v-8.700Z"/>');

/** Icône d'un univers. Un nouvel univers sans dessin garde son emoji de config.js. */
export const universIcon = (u) => (Object.hasOwn(ICONS, u.id) ? ICONS[u.id] : `<div class="ico">${esc(u.icon)}</div>`);

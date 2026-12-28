/**
 * English is written where it is used and doubles as the key; other languages are tables from English to translation.
 * Text put on the page through `text()` stays connected to its source, so switching language updates it in place.
 */
export type Lang = 'en' | 'de';
export type Var = string | number;
/** A line of text, or a line with {0}, {1}… filled in. String values are translated too. */
export type Line = string | [string, ...Var[]];

const KEY = 'shipwreck.lang';
const tables: Partial<Record<Lang, Record<string, string>>> = {};
const live = new WeakMap<Text, Line>();
const watchers: (() => void)[] = [];
/** Texts that were shown without a translation. The playtest fails when this is not empty. */
export const missing = new Set<string>();

function detect(): Lang {
  const asked = new URLSearchParams(location.search).get('lang');
  let saved: string | null = null; try { saved = localStorage.getItem(KEY); } catch { /* storage blocked */ }
  const pick = [asked, saved].find((l) => l === 'en' || l === 'de');
  return (pick as Lang | undefined) ?? (/^de\b/i.test(navigator.languages?.[0] ?? navigator.language) ? 'de' : 'en');
}
let lang = detect();
export const language = () => lang;

export function register(l: Lang, table: Record<string, string>) { tables[l] = { ...tables[l], ...table }; }

export function tr(line: Line): string {
  const [en, ...vars] = typeof line === 'string' ? [line] : line;
  let s = en;
  if (lang !== 'en' && /\p{L}/u.test(en)) { const t = tables[lang]?.[en]; if (t === undefined) missing.add(en); else s = t; }
  return vars.length ? s.replace(/\{(\d)\}/g, (_, i: string) => { const v = vars[Number(i)]; return typeof v === 'string' ? tr(v) : String(v); }) : s;
}
export function text(line: Line) { const n = document.createTextNode(tr(line)); live.set(n, line); return n; }
/** Replace the content of an element with translated text. */
export function put(el: Element, line: Line) { el.replaceChildren(text(line)); }
/** Runs now and again after every language change. */
export function watch(fn: () => void) { watchers.push(fn); fn(); }

export function setLanguage(l: Lang) {
  lang = l; try { localStorage.setItem(KEY, l); } catch { /* storage blocked: the choice lasts until reload */ }
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) { const line = live.get(n); if (line) n.data = tr(line); }
  watchers.forEach((f) => f());
}

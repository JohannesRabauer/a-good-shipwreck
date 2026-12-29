import { load } from './engine/stage';
import { h } from './engine/ui';

/** `last` is the stage of the final scene: whoever got that far has every lesson. */
export const CHAPTERS = [
  { id: 'stoicism', key: 'shipwreck.stoicism', last: 6, title: 'A Good Shipwreck', topic: 'Stay calm when things go wrong. Stoicism', wait: 'Rowing out to the island' },
  { id: 'nvc', key: 'shipwreck.nvc', last: 6, title: 'Half a Bridge', topic: 'Talk without fighting. Nonviolent communication', wait: 'Walking down to the river' },
] as const;
export type ChapterId = (typeof CHAPTERS)[number]['id'];
const KEY = 'shipwreck.chapter';

function pick() {
  const asked = new URLSearchParams(location.search).get('chapter'); let saved: string | null = null; try { saved = localStorage.getItem(KEY); } catch { /* storage blocked */ }
  return CHAPTERS.find((c) => c.id === asked) ?? CHAPTERS.find((c) => c.id === saved) ?? CHAPTERS[0];
}
export const chapter = pick();

/** Each chapter is its own world, so changing it loads the page again. The address says which one, so it can be shared. */
export function open(id: ChapterId) {
  try { localStorage.setItem(KEY, id); } catch { /* the address carries the choice */ }
  const q = new URLSearchParams(location.search); q.set('chapter', id); q.delete('scene'); location.search = q.toString();
}

export function chapterTabs() {
  const nav = h('nav', 'chapters', ...CHAPTERS.map((c, i) => {
    const s = load(c.key)?.stage ?? 0, b = h('button', '', h('small', '', [s >= c.last ? 'Chapter {0}, finished' : s > 0 ? 'Chapter {0}, started' : 'Chapter {0}', i + 1]), h('strong', '', c.title), h('span', '', c.topic)); b.type = 'button';
    if (c === chapter) b.setAttribute('aria-current', 'page'); else b.onclick = () => open(c.id);
    return b;
  }));
  return nav;
}

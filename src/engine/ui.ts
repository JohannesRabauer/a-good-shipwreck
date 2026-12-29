import { put, text, tr, watch, type Line } from './i18n';

export interface Lesson { id: string; teacher: string; title: string; idea: string; why: string; quote: string; source: string; practice: string; ask: string; not?: string }
type Child = Node | Line;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Child[]) {
  const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.map((k) => (k instanceof Node ? k : text(k)))); return e;
}
const button = (cls: string, label: Line, fn: () => void) => { const b = h('button', cls, label); b.type = 'button'; b.onclick = (e) => { e.stopPropagation(); fn(); }; return b; };
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** What the interface is waiting for. The automated playtest reads this. */
export type Pending = { kind: 'say' | 'choose' | 'note' | 'lesson' | 'title'; n?: number } | null;

export class UI {
  root = document.getElementById('ui')!;
  pending: Pending = null;
  private talk = h('section', 'talk'); private who = h('h2'); private words = h('p', 'words'); private opts = h('div', 'opts'); private more = h('span', 'more');
  private goal = h('p', 'goal'); private lamps = h('div', 'lamps'); hud = h('header', 'hud');
  marker = h('div', 'marker'); act = h('button', 'act'); stick = h('div', 'stick', h('i'));
  veil = h('div', 'veil'); tray = h('div', 'tray');
  private advance: (() => void) | null = null; private line: Line | null = null; private finish = () => {}; private lit: [number, number] = [0, 0];
  overlay: HTMLElement | null = null;
  onLogbook = () => {}; onSound = () => false; onLanguage = () => {};

  constructor() {
    this.talk.setAttribute('aria-live', 'polite'); this.goal.setAttribute('aria-live', 'polite');
    this.talk.append(this.who, this.words, this.opts, this.more); this.talk.hidden = true;
    this.talk.onclick = () => this.advance?.();
    const book = button('tool', 'Logbook', () => { book.blur(); this.onLogbook(); });
    const snd = button('tool', 'Sound on', () => { snd.blur(); put(snd, this.onSound() ? 'Sound off' : 'Sound on'); });
    const lang = this.languageButton();
    snd.id = 'sound';
    this.hud.append(h('div', 'where', this.lamps, this.goal), h('nav', '', book, snd, lang));
    this.act.type = 'button'; this.act.hidden = true; this.marker.hidden = true; this.stick.hidden = true; this.hud.hidden = true;
    this.root.append(this.marker, this.tray, this.stick, this.act, this.hud, this.talk, this.veil);
    // While a line is still being typed, a language change simply shows all of it.
    watch(() => { if (this.line !== null && !this.talk.hidden) { this.finish(); this.words.textContent = tr(this.line); } this.setLamps(...this.lit); });
    addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement).tagName === 'TEXTAREA') return;
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return; } // a held key must not pick an answer
      if (this.overlay) { if (e.key === 'Escape') (this.overlay.querySelector('[data-close]') as HTMLElement | null)?.click(); return; }
      if (this.talk.hidden) return;
      const n = Number(e.key);
      const buttons = [...this.opts.querySelectorAll('button')];
      if (n >= 1 && n <= buttons.length) buttons[n - 1].click();
      else if ((e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'e') && !buttons.length) { e.preventDefault(); this.advance?.(); }
    });
  }
  get busy() { return !this.talk.hidden || !!this.overlay; }
  /** Named in the other language, so whoever needs it can read it. */
  languageButton() { const b = button('tool', 'Auf Deutsch', () => { b.blur(); this.onLanguage(); }); watch(() => { b.lang = tr('Auf Deutsch') === 'In English' ? 'en' : 'de'; }); return b; }
  setGoal(t: Line) { put(this.goal, t); this.goal.hidden = !t; }
  setLamps(done: number, total: number) {
    this.lit = [done, total];
    this.lamps.replaceChildren(...Array.from({ length: total }, (_, i) => h('i', i < done ? 'lit' : '')));
    this.lamps.setAttribute('role', 'img'); this.lamps.setAttribute('aria-label', tr(['{0} of {1} lessons learned', done, total]));
  }

  private type(line: Line, done: () => void) {
    this.line = line; const text = tr(line); let i = 0, over = false;
    const full = () => { if (over) return; over = true; clearInterval(timer); this.words.textContent = tr(line); done(); };
    this.finish = full;
    if (reduced) { over = true; this.words.textContent = text; done(); return () => {}; }
    // Reserve the final height at once so the panel does not grow while typing.
    const shown = h('span'), rest = h('span', 'unread'); this.words.replaceChildren(shown, rest); rest.textContent = text;
    const timer = window.setInterval(() => { i += 3; if (i >= text.length) return full(); shown.textContent = text.slice(0, i); rest.textContent = text.slice(i); }, 24);
    return full;
  }
  say(name: string, text: Line) {
    return new Promise<void>((res) => {
      this.talk.hidden = false; put(this.who, name); this.who.hidden = !name; this.talk.classList.toggle('narrator', !name);
      this.opts.replaceChildren(); this.more.hidden = true; this.pending = { kind: 'say' };
      let ready = false; const finish = this.type(text, () => { ready = true; this.more.hidden = false; });
      this.advance = () => { if (!ready) { finish(); return; } this.advance = null; this.pending = null; res(); };
    });
  }
  choose(name: string, text: Line, options: string[], spoiled?: { index: number; instead: string }) {
    return new Promise<number>((res) => {
      this.talk.hidden = false; put(this.who, name); this.who.hidden = !name; this.talk.classList.toggle('narrator', !name);
      this.more.hidden = true; this.opts.replaceChildren(); this.pending = null;
      const show = () => {
        this.advance = null;
        const row = (label: string, fn: () => void, i: number) => { const b = button('', label, fn); b.style.setProperty('--i', String(i)); return b; };
        this.opts.replaceChildren(...options.map((o, i) => {
          const pick = () => { this.pending = null; this.opts.replaceChildren(); res(i); };
          if (spoiled?.index === i) {
            // Bad company at work: the kinder words are struck out and others come instead.
            const b = row('', pick, i); b.append(h('s', '', o), h('span', 'instead', spoiled.instead)); return b;
          }
          return row(o, pick, i);
        }));
        this.pending = { kind: 'choose', n: options.length };
        if (matchMedia('(hover: hover)').matches) (this.opts.firstElementChild as HTMLElement)?.focus({ preventScroll: true });
      };
      this.advance = this.type(text, show);
    });
  }
  hush() { this.talk.hidden = true; this.advance = null; }

  async fade(on: boolean, ms = 900) { this.veil.style.transitionDuration = `${ms}ms`; this.veil.classList.toggle('on', on); await new Promise((r) => setTimeout(r, ms)); }

  private open(el: HTMLElement) { this.overlay?.remove(); this.overlay = el; this.root.append(el); (el.querySelector<HTMLElement>(matchMedia('(hover: hover)').matches ? 'textarea' : '.primary') ?? el.querySelector<HTMLElement>('.primary') ?? el.querySelector('button'))?.focus({ preventScroll: true }); }
  private close() { this.overlay?.remove(); this.overlay = null; this.pending = null; }

  private page(l: Lesson, note: string, save: (t: string) => void) {
    const ta = h('textarea'); ta.value = note; ta.rows = 3; ta.maxLength = 1200; ta.placeholder = tr('Write a line or two'); ta.oninput = () => save(ta.value);
    const label = h('label', 'note', h('span', '', l.ask), ta, h('small', '', 'Only you see this. It stays in this browser.'));
    return h('article', 'page', h('h2', '', l.title), h('p', 'by', ['Learned from {0}', l.teacher]), h('p', 'idea', l.idea),
      h('blockquote', '', h('p', '', l.quote), h('cite', '', l.source)),
      h('h3', '', 'Why bother'), h('p', '', l.why), ...(l.not ? [h('h3', '', 'What it does not mean'), h('p', '', l.not)] : []),
      h('h3', '', 'Try it today'), h('p', '', l.practice), label);
  }
  lesson(l: Lesson, note: string, save: (t: string) => void) {
    return new Promise<void>((res) => {
      this.hush();
      const go = button('primary', 'Keep it in the logbook', () => { this.close(); res(); }); go.dataset.close = '';
      this.open(h('div', 'sheet', h('div', 'inner', this.page(l, note, save), h('div', 'foot', go)))); this.pending = { kind: 'lesson' };
      (this.overlay!.querySelector('.inner') as HTMLElement).scrollTop = 0;
    });
  }
  logbook(lessons: Lesson[], total: number, notes: Record<string, string>, save: (id: string, t: string) => void, extra: { label: string; fn: () => void }[]) {
    this.open(h('div', 'sheet', h('div', 'inner',
      h('div', 'top', h('h1', '', 'Logbook'), (() => { const b = button('tool', 'Close', () => this.close()); b.dataset.close = ''; return b; })()),
      ...(lessons.length ? lessons.map((l) => this.page(l, notes[l.id] ?? '', (t) => save(l.id, t))) : [h('p', 'empty', 'Your logbook is empty. Every lesson adds a page.')]),
      ...(lessons.length && lessons.length < total ? [h('p', 'empty', ['{0} more to find.', total - lessons.length])] : []),
      h('div', 'foot', ...extra.map((x) => button('tool', x.label, () => { this.close(); x.fn(); }))))));
  }
  confirm(text: string, yes: string, no: string) {
    return new Promise<boolean>((res) => {
      const n = button('tool', no, () => { this.close(); res(false); }); n.dataset.close = '';
      this.open(h('div', 'sheet', h('div', 'inner small', h('p', 'idea', text), h('div', 'foot', button('primary', yes, () => { this.close(); res(true); }), n))));
    });
  }
  title(name: string, sub: string, actions: { label: string; fn: () => void }[], foot: string, top: HTMLElement) {
    this.open(h('div', 'title', top, h('div', 'mast', h('h1', '', name), h('p', '', sub), h('div', 'go', ...actions.map((a, i) => button(i ? 'tool' : 'primary', a.label, () => { this.close(); a.fn(); })), this.languageButton())), h('p', 'credit', foot)));
    this.pending = { kind: 'title' };
  }
  show(el: HTMLElement) { this.open(el); return () => this.close(); }
  button = button;
}

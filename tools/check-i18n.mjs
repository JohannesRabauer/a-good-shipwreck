// Fails when a text the player can see has no German version, or a German entry is no longer used.
//   node tools/check-i18n.mjs           check
//   node tools/check-i18n.mjs --list    print the texts without a translation, one per line
import fs from 'node:fs';
import { parseSync } from 'vite';

const root = 'src/journeys/', areas = fs.readdirSync(root).filter((d) => fs.statSync(root + d).isDirectory());
// Shared texts live in src/text.de.ts and count for every chapter.
const ts = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith('.ts') && !/world\.ts$|\.de\.ts$/.test(f)).map((f) => dir + f);
const shared = ['src/engine/ui.ts', 'src/engine/stage.ts', 'src/main.ts', 'src/chapters.ts', root + 'run.ts'];
const each = (n, fn) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach((x) => each(x, fn)); if (n.type && fn(n) === false) return; for (const k in n) if (k !== 'type') each(n[k], fn); };
const parse = (f) => parseSync(f, fs.readFileSync(f, 'utf8')).program;
// Single lower-case words are identifiers here (class names, moods, keys); so are selectors, colours and shader code.
const code = /^[a-z0-9_.-]+$|^[#.[&?^]|^\s*(uniform|attribute|varying)|rgba?\(|^[A-Z]$|^(TEXTAREA|Escape|Enter)$/;
const clips = new Set(['play', 'gesture', 'rest', 'querySelector', 'querySelectorAll', 'load', 'key', 'person', 'setProperty', 'getElementById', 'setAttribute', 'matchMedia', 'toggle', 'startsWith', 'includes']);
const found = new Map(), dynamic = [];
const isText = (n) => n.type === 'Literal' && typeof n.value === 'string';
/** Visit the arguments of a call that can hold player text; literals given to `clips` are names, but calls inside them may not be. */
const visit = (f) => function go(n) {
  if (/^(ImportDeclaration|TS\w+)$/.test(n.type) && !/^TS(As|NonNull|Satisfies)/.test(n.type)) return false;
  // A compared literal is never shown, the other side may well contain text: (await g.ask(…)) === 0
  if (n.type === 'BinaryExpression' && /^[=!]==?$/.test(n.operator)) { each([n.left, n.right].filter((x) => !isText(x)), go); return false; }
  if (n.type === 'CallExpression' || n.type === 'NewExpression') {
    const name = n.callee.property?.name ?? n.callee.name, skip = { h: 2, button: 1 }[name] ?? 0; each(n.callee, go);
    if (/Material|Geometry|Color/.test(name ?? '')) return false;
    each(n.arguments.slice(skip).filter((x) => !(clips.has(name) && (isText(x) || x.type === 'ConditionalExpression'))), go); return false;
  }
  if (n.type === 'TemplateLiteral' && n.expressions.length) { const s = n.quasis.map((q) => q.value.cooked).join('${}'); if (/[A-Za-z]{2,} [a-z]{2,}/.test(s) && !/translate|clamp/.test(s)) dynamic.push(`${f}: ${s}`); return true; }
  if (isText(n) && /[A-Za-z]/.test(n.value) && !code.test(n.value)) found.set(n.value, f);
  return true;
};
const read = (files) => { found.clear(); for (const f of files) each(parse(f), visit(f)); return new Map(found); };
const german = (file) => { const de = new Map(); if (fs.existsSync(file)) each(parse(file), (n) => { if (n.type === 'Property') de.set(n.key.value ?? n.key.name, n.value.value); return true; }); return de; };
const holes = (s) => (s.match(/\{\d\}/g) ?? []).sort().join(), list = process.argv.includes('--list');
const common = german('src/text.de.ts'), usedAnywhere = new Set(); let bad = 0;
const report = (name, texts, own) => {
  const missing = [...texts.keys()].filter((s) => !own.has(s) && !common.has(s)), unused = [...own.keys()].filter((s) => !(own === common ? usedAnywhere : texts).has(s)), uneven = [...own].filter(([en, d]) => holes(en) !== holes(d) || !d.trim()), twice = own === common ? [] : [...own.keys()].filter((s) => common.has(s));
  if (list) { if (missing.length) console.log(missing.join('\n')); } else {
    missing.forEach((s) => console.log(`no German (${texts.get(s)}): ${s}`)); unused.forEach((s) => console.log(`unused German entry (${name}): ${s}`)); uneven.forEach(([s]) => console.log(`placeholders differ: ${s}`)); twice.forEach((s) => console.log(`already in src/text.de.ts: ${s}`));
    console.log(`${name}: ${texts.size} texts, ${missing.length} without German, ${unused.length} unused, ${uneven.length} uneven`);
  }
  bad += missing.length + unused.length + uneven.length + twice.length;
};
for (const a of areas) { const t = read(ts(`${root}${a}/`)); t.forEach((_, s) => usedAnywhere.add(s)); report(a, t, german(`${root}${a}/text.de.ts`)); }
const t = read(shared); t.forEach((_, s) => usedAnywhere.add(s)); report('shared', t, common);
dynamic.forEach((s) => console.log(`built at runtime, cannot be translated: ${s}`));
process.exit(bad + dynamic.length ? 1 : 0);

// Fails when a text the player can see has no German version, or a German entry is no longer used.
//   node tools/check-i18n.mjs           check
//   node tools/check-i18n.mjs --list    print the texts without a translation, one per line
import fs from 'node:fs';
import { parseSync } from 'vite';

const dir = 'src/journeys/stoicism/', table = `${dir}text.de.ts`;
const files = [...fs.readdirSync(dir).map((f) => dir + f), 'src/engine/ui.ts', 'src/main.ts'].filter((f) => !/world\.ts$|\.de\.ts$/.test(f));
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
for (const f of files) each(parse(f), visit(f));
const de = new Map();
if (fs.existsSync(table)) each(parse(table), (n) => { if (n.type === 'Property') de.set(n.key.value ?? n.key.name, n.value.value); return true; });
const missing = [...found.keys()].filter((s) => !de.has(s)), unused = [...de.keys()].filter((s) => !found.has(s));
const holes = (s) => (s.match(/\{\d\}/g) ?? []).sort().join();
const uneven = [...de].filter(([en, d]) => holes(en) !== holes(d) || !d.trim());
if (process.argv.includes('--list')) console.log(missing.join('\n'));
else { missing.forEach((s) => console.log(`no German (${found.get(s)}): ${s}`)); unused.forEach((s) => console.log(`unused German entry: ${s}`)); uneven.forEach(([s]) => console.log(`placeholders differ: ${s}`)); }
dynamic.forEach((s) => console.log(`built at runtime, cannot be translated: ${s}`));
if (!process.argv.includes('--list')) console.log(`${found.size} texts, ${missing.length} without German, ${unused.length} unused, ${uneven.length} uneven`);
process.exit(missing.length + unused.length + uneven.length + dynamic.length ? 1 : 0);

// Opens the built site (or URL) in a browser in both languages and with both chapters: does it load, pick the right language, switch and start?
//   npm run build && npm run smoke
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = process.env.URL ? null : await preview({ preview: { port: 0 }, logLevel: 'warn' });
const url = process.env.URL ?? `http://localhost:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const chapters = {
  stoicism: { titles: { de: 'Ein guter Schiffbruch', en: 'A Good Shipwreck' }, first: { de: /^Du hast in Phönizien/, en: /^You bought purple dye/ } },
  nvc: { titles: { de: 'Eine halbe Brücke', en: 'Half a Bridge' }, first: { de: /^Du bist seit drei Tagen/, en: /^You have been walking home/ } },
};
async function visit(locale, lang, chapter) {
  const { titles, first } = chapters[chapter];
  const page = await (await browser.newContext({ locale, viewport: { width: 480, height: 320 } })).newPage(), errors = [];
  page.setDefaultTimeout(90000);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  const is = (sel, want) => page.waitForFunction(([s, w]) => document.querySelector(s)?.textContent === w, [sel, want]);
  await page.goto(url); await is('.title h1', chapters.stoicism.titles[lang]);
  if (chapter !== 'stoicism') await page.locator('.chapters button', { hasText: titles[lang] }).click(); // as a player would
  await is('.title h1', titles[lang]);
  const other = lang === 'de' ? 'en' : 'de';
  await page.locator('.title .tool').last().click(); await is('.title h1', titles[other]);
  await page.locator('.title .tool').last().click(); await is('.title h1', titles[lang]);
  await page.locator('.title .primary').click();
  await page.waitForFunction((re) => new RegExp(re).test(document.querySelector('.words')?.textContent ?? ''), first[lang].source);
  if (errors.length) throw new Error(errors.join(' | '));
  console.log(`${locale} ${chapter}: ok`);
}
const results = await Promise.allSettled(Object.keys(chapters).flatMap((c) => [visit('de-DE', 'de', c), visit('en-US', 'en', c)]));
results.forEach((r) => r.reason && console.log('FAIL', r.reason.message));
await browser.close(); await server?.close(); process.exit(results.some((r) => r.reason) ? 1 : 0);

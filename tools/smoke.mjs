// Opens the built site (or URL) in a browser in both languages: does it load, pick the right language, switch and start?
//   npm run build && npm run smoke
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = process.env.URL ? null : await preview({ preview: { port: 0 }, logLevel: 'warn' });
const url = process.env.URL ?? `http://localhost:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const titles = { de: 'Ein guter Schiffbruch', en: 'A Good Shipwreck' }, first = { de: /^Du hast in Phönizien/, en: /^You bought purple dye/ };
async function visit(locale, lang) {
  const page = await (await browser.newContext({ locale, viewport: { width: 480, height: 320 } })).newPage(), errors = [];
  page.setDefaultTimeout(90000);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  const is = (sel, want) => page.waitForFunction(([s, w]) => document.querySelector(s)?.textContent === w, [sel, want]);
  await page.goto(url); await is('.title h1', titles[lang]);
  const other = lang === 'de' ? 'en' : 'de';
  await page.locator('.title .tool').last().click(); await is('.title h1', titles[other]);
  await page.locator('.title .tool').last().click(); await is('.title h1', titles[lang]);
  await page.locator('.title .primary').click();
  await page.waitForFunction((re) => new RegExp(re).test(document.querySelector('.words')?.textContent ?? ''), first[lang].source);
  if (errors.length) throw new Error(errors.join(' | '));
  console.log(`${locale}: ok`);
}
const results = await Promise.allSettled([visit('de-DE', 'de'), visit('en-US', 'en')]);
results.forEach((r) => r.reason && console.log('FAIL', r.reason.message));
await browser.close(); await server?.close(); process.exit(results.some((r) => r.reason) ? 1 : 0);

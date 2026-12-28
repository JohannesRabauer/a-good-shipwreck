// Dev helper: node tools/shot.mjs <url> <out.png> [js to evaluate] [WxH]
// Connects to the browser whose address is in .playtest/ws.txt, or starts its own.
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, out, js, size = '1400x700'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const ws = fs.existsSync('.playtest/ws.txt') && fs.readFileSync('.playtest/ws.txt', 'utf8');
const b = ws ? await chromium.connect(ws) : await chromium.launch();
const p = await b.newPage({ viewport: { width, height } });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/powerPreference|GPU stall/.test(m.text()) && console.log(m.text()));
p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await p.goto(url);
await p.waitForFunction('window.ready', null, { timeout: 15000, polling: 100 }).catch(() => console.log('not ready in 15 s'));
if (js) console.log(JSON.stringify(await p.evaluate(js)));
await p.screenshot({ path: out, timeout: 10000 });
await p.close();
process.exit(0);

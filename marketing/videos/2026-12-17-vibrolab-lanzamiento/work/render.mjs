// Renderiza fotogramas del compositor: node render.mjs stills 1.2 4.0 ...  |  node render.mjs all
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const [mode, ...rest] = process.argv.slice(2);
const times = mode === 'all' ? Array.from({ length: 600 }, (_, i) => i / 30) : rest.map(Number);
const out = mode === 'all' ? 'frames' : 'stills';
fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log('ERR', e.message));
await page.goto('http://127.0.0.1:8137/marketing/videos/2026-12-17-vibrolab-lanzamiento/work/compose.html', { waitUntil: 'networkidle0' });
for (let i = 0; i < times.length; i++) {
  const t = times[i];
  await page.evaluate((t) => window.render(t), t);
  const name = mode === 'all' ? String(i).padStart(4, '0') : 't' + t.toFixed(2);
  await page.screenshot({ path: `${out}/${name}.png` });
}
await browser.close();
console.log('ok', times.length);

import puppeteer from 'puppeteer-core';
import fs from 'fs';
const shim = fs.readFileSync('shim.js', 'utf8');
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
const urls = process.argv.slice(2);
fs.mkdirSync('survey', { recursive: true });
for (const u of urls) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.evaluateOnNewDocument(shim);
  page.on('pageerror', e => console.log('ERR', u, e.message));
  await page.goto('http://127.0.0.1:8137/' + u, { waitUntil: 'networkidle0' });
  const t = Date.now();
  for (let i = 0; i < 90; i++) await page.evaluate(() => __step(33.333));
  const name = u.replace(/[^a-z0-9]+/gi, '_');
  await page.screenshot({ path: `survey/${name}.png` });
  console.log(u, 'ms/frame', (Date.now() - t) / 90);
  await page.close();
}
await browser.close();

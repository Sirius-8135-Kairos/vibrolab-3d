// Captura de clips reales de VibroLab 3D con reloj virtual
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const shim = fs.readFileSync('shim.js', 'utf8');
const FPS = 30, DT = 1000 / FPS;

const $click = (sel) => `document.querySelector(${JSON.stringify(sel)}).click()`;
const CLIPS = {
  diag: {
    url: 'scenes/diagnostico.html?libre', warm: 1.5, dur: 10,
    init: `document.getElementById('gain').value=2.6;document.getElementById('gain').dispatchEvent(new Event('input'));`,
    // desbalance 0→100 % entre 0.4 s y 2.2 s; rayos X en 7.0 s
    each: (t) => {
      const out = [];
      if (t >= 0.4 && t <= 2.3) {
        const v = Math.round(Math.min(1, (t - 0.4) / 1.8) * 100);
        out.push(`(()=>{const i=document.querySelector('#f_unbalance input');i.value=${v};i.dispatchEvent(new Event('input'));})()`);
      }
      if (Math.abs(t - 7.0) < DT / 2000) out.push(`(()=>{const x=document.getElementById('xray');x.checked=true;x.dispatchEvent(new Event('change'));})()`);
      return out;
    },
  },
  hub: { url: 'index.html', warm: 0.5, dur: 7.5 },
  espectro: {
    url: 'scenes/espectro.html?leccion=1', warm: 1.0, dur: 4.5,
    each: (t) => [0.2, 0.9, 1.6, 2.3].some((a) => Math.abs(t - a) < DT / 2000) ? [$click('#guide .gnext')] : [],
  },
  rodamiento: {
    url: 'scenes/rodamiento.html?libre', warm: 1.0, dur: 1.2,
    init: `${$click('button[data-d="outer"]')};(()=>{const s=document.getElementById('stage');s.value=3;s.dispatchEvent(new Event('input'));})()`,
  },
  turbo: { url: 'scenes/turbo.html?libre', warm: 4.0, dur: 1.2, init: $click('#btnUp') },
  motor: { url: 'scenes/motor.html?libre', warm: 2.0, dur: 1.2,
    init: `(()=>{const f=document.getElementById('fault');f.value='bars';f.dispatchEvent(new Event('change'));const b=document.getElementById('bars');b.value=3;b.dispatchEvent(new Event('input'));})()` },
  bomba: { url: 'scenes/bomba.html?libre', warm: 1.5, dur: 1.2 },
};

const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CLIPS);
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
for (const name of names) {
  const c = CLIPS[name];
  const dir = `clips/${name}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 2 });
  await page.evaluateOnNewDocument(shim);
  page.on('pageerror', (e) => console.log('ERR', name, e.message));
  await page.goto('http://127.0.0.1:8080/' + c.url, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  // calentamiento (la acción init ocurre al inicio del calentamiento en turbo para que ya esté girando)
  if (c.init) await page.evaluate(c.init);
  for (let i = 0; i < Math.round(c.warm * FPS); i++) await page.evaluate((d) => __step(d), DT);
  const n = Math.round(c.dur * FPS);
  for (let f = 0; f < n; f++) {
    const t = f / FPS;
    for (const js of c.each ? c.each(t) : []) await page.evaluate(js);
    await page.evaluate((d) => __step(d), DT);
    await page.screenshot({ path: `${dir}/${String(f).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 90 });
  }
  console.log(name, n, 'frames');
  await page.close();
}
await browser.close();

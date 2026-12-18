// Rasteriza PDFs con pdf.js dentro de Edge sin interfaz: node pdf2png.mjs <pdf> [escala]
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const files = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const p = await b.newPage();
await p.goto('http://127.0.0.1:8080/marketing/videos/2026-12-17-vibrolab-rebranding/work/', { waitUntil: 'domcontentloaded' }).catch(() => {});
await p.setContent('<html><body></body></html>');
await p.addScriptTag({ type: 'module', content: `import * as pdfjs from 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.7.76/build/pdf.min.mjs';
  pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.7.76/build/pdf.worker.min.mjs'; window.pdfjs = pdfjs;` });
await p.waitForFunction(() => window.pdfjs, { timeout: 60000 });
for (const f of files) {
  const data = fs.readFileSync(f).toString('base64');
  const pages = await p.evaluate(async (data) => {
    const bin = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const doc = await pdfjs.getDocument({ data: bin }).promise; const out = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const pg = await doc.getPage(i); const vp0 = pg.getViewport({ scale: 1 });
      const vp = pg.getViewport({ scale: 1920 / vp0.width });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; out.push(c.toDataURL('image/png'));
    }
    return out;
  }, data);
  const dir = f.replace(/\.pdf$/, ''); fs.mkdirSync(dir, { recursive: true });
  pages.forEach((u, i) => fs.writeFileSync(`${dir}/${String(i + 1).padStart(2, '0')}.png`, Buffer.from(u.split(',')[1], 'base64')));
  console.log(f, pages.length);
}
await b.close();

// pinta SVGs de capas con sombra suave entre capas (papel recortado) y fondo transparente
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [dir, sombra] = [process.argv[2], process.argv[3] || '1'];
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 1 });
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.svg'))) {
    let svg = fs.readFileSync(path.join(dir, f), 'utf8');
    const w = +svg.match(/width="(\d+)/)[1], h = +svg.match(/height="(\d+)/)[1];
    const css = sombra === '1' ? 'path{filter:drop-shadow(0 2px 1.6px rgba(70,45,25,.30))}' : '';
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<html><body style="margin:0;background:transparent"><style>${css} svg{display:block}</style>${svg}</body></html>`);
    await p.screenshot({ path: path.join(dir, f.replace('.svg', '.png')), omitBackground: true });
  }
  await b.close();
})();

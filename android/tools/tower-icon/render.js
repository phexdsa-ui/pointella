// Renders the Pointella Tower icon (dragon.js) into the tower app's mipmaps and the pages' icon:
//   node android/tools/tower-icon/render.js      (from the repo root; needs playwright)
// writes android/dice/src/tower/res/mipmap-*/ic_launcher.png (round, legacy),
// ic_launcher_foreground.png (adaptive, on the shared night background) and media/icons/pointella-tower.png.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
const RES = path.join(ROOT, 'android/dice/src/tower/res');
const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const font = fs.readFileSync(path.join(ROOT, 'media/fonts/Bungee-Regular.ttf')).toString('base64');
  await p.setContent(`<style>@font-face{font-family:Bungee;src:url(data:font/ttf;base64,${font})}</style><span style="font-family:Bungee">20</span>`);
  await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'dragon.js'), 'utf8') });
  await p.evaluate(() => document.fonts.load('40px Bungee'));
  // drawn 4x and scaled down, so the dots stay soft at small sizes
  const png = (size, mode) => p.evaluate(([n, m]) => { const big = drawTower(Object.assign(document.createElement('canvas'), { width: n * 4, height: n * 4 }), m);
    const out = Object.assign(document.createElement('canvas'), { width: n, height: n }), c = out.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(big, 0, 0, n, n);
    return out.toDataURL('image/png').split(',')[1]; }, [size, mode]).then((s) => Buffer.from(s, 'base64'));
  for (const [d, m] of Object.entries(DENS)) {
    const dir = path.join(RES, 'mipmap-' + d); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'ic_launcher.png'), await png(Math.round(48 * m), 'disc'));
    fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), await png(Math.round(108 * m), 'fg'));
  }
  fs.mkdirSync(path.join(ROOT, 'media/icons'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'media/icons/pointella-tower.png'), await png(128, 'disc'));
  await b.close();
})();

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const rootDir = process.cwd();
const svgPath = path.join(rootDir, 'public', 'images', 'logo.svg');
const resDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'res');
const BG_COLOR = '#302E2B';

if (!fs.existsSync(svgPath)) {
  throw new Error(`Logo SVG not found at ${svgPath}`);
}
if (!fs.existsSync(resDir)) {
  throw new Error(`Android res directory not found at ${resDir}`);
}

const svgBuffer = fs.readFileSync(svgPath);

const mipmapDensities = [
  { folder: 'mipmap-mdpi', legacySize: 48, foregroundSize: 108 },
  { folder: 'mipmap-hdpi', legacySize: 72, foregroundSize: 162 },
  { folder: 'mipmap-xhdpi', legacySize: 96, foregroundSize: 216 },
  { folder: 'mipmap-xxhdpi', legacySize: 144, foregroundSize: 324 },
  { folder: 'mipmap-xxxhdpi', legacySize: 192, foregroundSize: 432 },
];

async function renderSquareIcon(size, paddingRatio, withBackground) {
  const logoSize = Math.round(size * (1 - paddingRatio * 2));
  const logoBuffer = await sharp(svgBuffer, { density: 384 })
    .resize(logoSize, logoSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  const canvas = sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: withBackground ? BG_COLOR : { r: 0, g: 0, b: 0, alpha: 0 },
    },
  });

  return canvas.composite([{ input: logoBuffer, gravity: 'center' }]).png().toBuffer();
}

async function renderRoundIcon(size) {
  const squarePng = await renderSquareIcon(size, 0.14, true);
  const circleMask = Buffer.from(
    `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`
  );
  return sharp(squarePng)
    .composite([{ input: circleMask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

async function renderSplash(width, height) {
  const logoSize = Math.round(Math.min(width, height) * 0.28);
  const logoBuffer = await sharp(svgBuffer, { density: 384 })
    .resize(logoSize, logoSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: BG_COLOR,
    },
  })
    .composite([{ input: logoBuffer, gravity: 'center' }])
    .png()
    .toBuffer();
}

for (const { folder, legacySize, foregroundSize } of mipmapDensities) {
  const dir = path.join(resDir, folder);
  fs.mkdirSync(dir, { recursive: true });

  fs.writeFileSync(path.join(dir, 'ic_launcher.png'), await renderSquareIcon(legacySize, 0.14, true));
  fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), await renderRoundIcon(legacySize));
  fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), await renderSquareIcon(foregroundSize, 0.22, false));
}

const valuesDir = path.join(resDir, 'values');
fs.mkdirSync(valuesDir, { recursive: true });
fs.writeFileSync(
  path.join(valuesDir, 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${BG_COLOR}</color>\n</resources>\n`
);

const splashTargets = [
  { folder: 'drawable', width: 480, height: 800 },
  { folder: 'drawable-port-mdpi', width: 320, height: 480 },
  { folder: 'drawable-port-hdpi', width: 480, height: 800 },
  { folder: 'drawable-port-xhdpi', width: 720, height: 1280 },
  { folder: 'drawable-port-xxhdpi', width: 960, height: 1600 },
  { folder: 'drawable-port-xxxhdpi', width: 1280, height: 1920 },
  { folder: 'drawable-land-mdpi', width: 480, height: 320 },
  { folder: 'drawable-land-hdpi', width: 800, height: 480 },
  { folder: 'drawable-land-xhdpi', width: 1280, height: 720 },
  { folder: 'drawable-land-xxhdpi', width: 1600, height: 960 },
  { folder: 'drawable-land-xxxhdpi', width: 1920, height: 1280 },
];

for (const { folder, width, height } of splashTargets) {
  const dir = path.join(resDir, folder);
  if (fs.existsSync(dir) || folder === 'drawable') {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'splash.png'), await renderSplash(width, height));
  }
}

console.log('Generated Android launcher icons and splash screens.');

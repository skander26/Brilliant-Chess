import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const engineDistDir = path.join(distDir, 'engine');

console.log('Building Next.js static export for Android...');
execSync('npx next build', {
  stdio: 'inherit',
  cwd: rootDir,
  env: {
    ...process.env,
    NEXT_PUBLIC_BASE_PATH: '',
  },
});

if (!fs.existsSync(engineDistDir)) {
  throw new Error(`Expected engine directory at ${engineDistDir}`);
}

const filesToRemove = [
  'stockfish.js',
  'stockfish-asm.js',
  ...Array.from({ length: 6 }, (_, i) => `stockfish-part-${i}.wasm`),
];

for (const file of filesToRemove) {
  const target = path.join(engineDistDir, file);
  if (fs.existsSync(target)) {
    fs.rmSync(target, { force: true });
    console.log(`Removed unused engine asset from dist: ${file}`);
  }
}

const remainingEngineFiles = fs.readdirSync(engineDistDir).sort();
console.log('Remaining dist/engine files:', remainingEngineFiles);

const expectedFiles = [
  'stockfish-single.js',
  ...Array.from({ length: 6 }, (_, i) => `stockfish-single-part-${i}.wasm`),
].sort();

if (JSON.stringify(remainingEngineFiles) !== JSON.stringify(expectedFiles)) {
  throw new Error(
    `Unexpected files in dist/engine. Expected ${expectedFiles.join(', ')}, got ${remainingEngineFiles.join(', ')}`
  );
}

function scanForUndefinedPrefix(dir) {
  const matches = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      matches.push(...scanForUndefinedPrefix(fullPath));
    } else if (/\.(html|js|css|json)$/i.test(entry.name)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      if (content.includes('undefined/')) {
        matches.push(path.relative(distDir, fullPath));
      }
    }
  }
  return matches;
}

const checkTargets = [
  path.join(distDir, 'index.html'),
  path.join(distDir, '_next', 'static'),
];

const badFiles = [];
for (const target of checkTargets) {
  if (!fs.existsSync(target)) continue;
  const stat = fs.statSync(target);
  if (stat.isDirectory()) {
    badFiles.push(...scanForUndefinedPrefix(target));
  } else {
    const content = fs.readFileSync(target, 'utf8');
    if (content.includes('undefined/')) {
      badFiles.push(path.relative(distDir, target));
    }
  }
}

if (badFiles.length > 0) {
  throw new Error(`Found "undefined/" asset URLs in: ${badFiles.join(', ')}`);
}

console.log('Android web bundle built and verified successfully.');

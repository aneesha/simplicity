import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));

mkdirSync(join(__dirname, 'dist'), { recursive: true });

// ESM bundle
await esbuild.build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  format: 'esm',
  minify: true,
  sourcemap: true,
  outfile: 'dist/simplicity.esm.js',
  target: 'es2020',
});

// IIFE bundle (exposes window.Simplicity)
await esbuild.build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  format: 'iife',
  globalName: 'SimplicityLib',
  minify: true,
  sourcemap: true,
  outfile: 'dist/simplicity.iife.js',
  target: 'es2020',
  footer: {
    js: 'if(typeof window!=="undefined"){window.Simplicity=SimplicityLib.Simplicity;Object.assign(window,SimplicityLib);}',
  },
});

// CSS bundle: Pico classless + transitions
const picoCSS = readFileSync(
  join(__dirname, 'node_modules/@picocss/pico/css/pico.classless.min.css'),
  'utf8'
);

let transitionsCSS = '';
try {
  transitionsCSS = readFileSync(join(__dirname, 'src/transitions.css'), 'utf8');
} catch {
  // transitions.css may not exist yet
}

writeFileSync(
  join(__dirname, 'dist/simplicity.css'),
  `/* Simplicity Framework CSS */\n/* Pico.css Classless */\n${picoCSS}\n\n/* Transitions */\n${transitionsCSS}\n`
);

// Generate declarations
try {
  execSync('npx tsc --emitDeclarationOnly', { stdio: 'inherit' });
} catch {
  console.warn('Warning: Declaration generation had issues, continuing...');
}

console.log('Build complete!');
console.log('  dist/simplicity.esm.js');
console.log('  dist/simplicity.iife.js');
console.log('  dist/simplicity.css');

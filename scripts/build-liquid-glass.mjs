import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { build, transform } from 'esbuild';
import { ROOT } from './lib.mjs';

const require = createRequire(import.meta.url);
const packageDir = (name) => dirname(require.resolve(`${name}/package.json`));
const glisseSource = join(packageDir('glisse'), 'src');
const css = await transform(readFileSync(join(glisseSource, 'styles.css'), 'utf8'), { loader: 'css', minify: true });

const reactLicense = readFileSync(join(packageDir('react'), 'LICENSE'), 'utf8').trim();
const glisseLicense = readFileSync(join(packageDir('glisse'), 'LICENSE'), 'utf8').trim();

await build({
  absWorkingDir: ROOT,
  entryPoints: ['platforms/web/src/liquid-glass.jsx'],
  outfile: 'platforms/web/dist/liquid-glass.js',
  alias: { 'glisse-source': glisseSource },
  define: { 'process.env.NODE_ENV': '"production"', GLISSE_CSS: JSON.stringify(css.code) },
  bundle: true,
  format: 'esm',
  jsx: 'automatic',
  minify: true,
  banner: {
    js: `/* 由 scripts/build-liquid-glass.mjs 生成，请勿手改。\n\nGlisse (DeepShawn/LiquidUI)\n${glisseLicense}\n\nReact、React DOM、Scheduler\n${reactLicense}\n*/`,
  },
});

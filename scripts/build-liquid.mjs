// LiquidUI（Glisse）构建：platforms/web/liquid/src → dist/liquid-glass.js、dist/liquid-ui.js、dist/liquid-ui.css
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { build, transform } from 'esbuild';
import { ROOT } from './lib.mjs';

const require = createRequire(import.meta.url);
const packageDir = (name) => dirname(require.resolve(`${name}/package.json`));
const liquidDir = join(ROOT, 'platforms/web/liquid');
const liquidSource = join(liquidDir, 'src');
const css = await transform(readFileSync(join(liquidSource, 'styles.css'), 'utf8'), { loader: 'css', minify: true });

const reactLicense = readFileSync(join(packageDir('react'), 'LICENSE'), 'utf8').trim();
const glisseLicense = readFileSync(join(liquidDir, 'LICENSE'), 'utf8').trim();
const header = '由 scripts/build-liquid.mjs 生成，请勿手改。';

// 1. Tessera 材质层：按需加载，自带 React，给不使用 React 的页面用。
await build({
  absWorkingDir: ROOT,
  entryPoints: ['platforms/web/src/liquid-glass.jsx'],
  outfile: 'platforms/web/dist/liquid-glass.js',
  alias: { 'glisse-source': liquidSource },
  define: { 'process.env.NODE_ENV': '"production"', GLISSE_CSS: JSON.stringify(css.code) },
  bundle: true,
  format: 'esm',
  jsx: 'automatic',
  minify: true,
  banner: { js: `/* ${header}\n\nLiquidUI (Glisse)\n${glisseLicense}\n\nReact、React DOM、Scheduler\n${reactLicense}\n*/` },
});

const inlineCss = {
  name: 'inline-css',
  setup(b) {
    b.onResolve({ filter: /\.css\?inline$/ }, () => ({ path: 'styles.css', namespace: 'inline-css' }));
    b.onLoad({ filter: /.*/, namespace: 'inline-css' }, () => ({ contents: css.code, loader: 'text' }));
  },
};

// 2. LiquidUI React 组件库：React 由使用方提供。
await build({
  absWorkingDir: ROOT,
  entryPoints: [join(liquidSource, 'index.ts')],
  outfile: 'platforms/web/dist/liquid-ui.js',
  external: ['react', 'react-dom', 'react/jsx-runtime'],
  bundle: true,
  format: 'esm',
  jsx: 'automatic',
  minify: true,
  // 与 LiquidUI 原包一致：导入即自动插入样式（styles.css?inline）。
  plugins: [inlineCss],
  banner: { js: `/* ${header}\n\nLiquidUI (Glisse)\n${glisseLicense}\n*/` },
});
writeFileSync(join(ROOT, 'platforms/web/dist/liquid-ui.css'), `/* ${header} LiquidUI (Glisse)，MIT。 */\n${css.code}`);

// 3. 演示页 demo/liquid.html 用的展示应用：自带 React。
await build({
  absWorkingDir: ROOT,
  entryPoints: ['demo/src/liquid-demo.jsx'],
  outfile: 'demo/liquid-demo.js',
  alias: { 'liquid-ui': join(liquidSource, 'index.ts') },
  define: { 'process.env.NODE_ENV': '"production"' },
  bundle: true,
  format: 'esm',
  jsx: 'automatic',
  minify: true,
  plugins: [inlineCss],
  banner: { js: `/* ${header}\n\nLiquidUI (Glisse)\n${glisseLicense}\n\nReact、React DOM、Scheduler\n${reactLicense}\n*/` },
});

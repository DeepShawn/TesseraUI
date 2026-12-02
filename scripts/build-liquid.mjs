// LiquidUI（Glisse，Vue 版）构建：platforms/web/liquid/src → dist/liquid-glass.js、dist/liquid-ui.js、dist/liquid-ui.css 与演示应用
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

const vueLicense = readFileSync(join(packageDir('vue'), 'LICENSE'), 'utf8').trim();
const glisseLicense = readFileSync(join(liquidDir, 'LICENSE'), 'utf8').trim();
const header = '由 scripts/build-liquid.mjs 生成，请勿手改。';
const withVue = `/* ${header}\n\nLiquidUI (Glisse)\n${glisseLicense}\n\nVue\n${vueLicense}\n*/`;

// 与 LiquidUI 原包一致：导入即自动插入样式（styles.css?inline）。
const inlineCss = {
  name: 'inline-css',
  setup(b) {
    b.onResolve({ filter: /\.css\?inline$/ }, () => ({ path: 'styles.css', namespace: 'inline-css' }));
    b.onLoad({ filter: /.*/, namespace: 'inline-css' }, () => ({ contents: css.code, loader: 'text' }));
  },
};
const common = {
  absWorkingDir: ROOT,
  bundle: true,
  format: 'esm',
  minify: true,
  // 组件用 Vue 的 JSX 写成渲染函数（见 platforms/web/liquid/tsconfig.json）。
  jsx: 'automatic',
  jsxImportSource: 'vue',
  tsconfigRaw: {},
};
// 打包进 Vue 时的编译开关：组件只用组合式写法，不需要选项式 API 与生产环境的开发者工具。
const vueFlags = {
  'process.env.NODE_ENV': '"production"',
  __VUE_OPTIONS_API__: 'false',
  __VUE_PROD_DEVTOOLS__: 'false',
  __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
};

// 1. Tessera 材质层：按需加载，自带 Vue，给不使用 Vue 的页面用。
await build({
  ...common,
  entryPoints: ['platforms/web/src/liquid-glass.mjs'],
  outfile: 'platforms/web/dist/liquid-glass.js',
  alias: { 'glisse-source': liquidSource },
  define: { ...vueFlags, GLISSE_CSS: JSON.stringify(css.code) },
  banner: { js: withVue },
});

// 2. LiquidUI 的 Vue 组件库：Vue 由使用方提供。
await build({
  ...common,
  entryPoints: [join(liquidSource, 'index.ts')],
  outfile: 'platforms/web/dist/liquid-ui.js',
  external: ['vue', 'vue/jsx-runtime'],
  plugins: [inlineCss],
  banner: { js: `/* ${header}\n\nLiquidUI (Glisse)\n${glisseLicense}\n*/` },
});
writeFileSync(join(ROOT, 'platforms/web/dist/liquid-ui.css'), `/* ${header} LiquidUI (Glisse)，MIT。 */\n${css.code}`);

// 3. 演示页 demo/liquid.html 用的展示应用：自带 Vue。
await build({
  ...common,
  entryPoints: ['demo/src/liquid-demo.tsx'],
  outfile: 'demo/liquid-demo.js',
  alias: { 'liquid-ui': join(liquidSource, 'index.ts') },
  define: vueFlags,
  plugins: [inlineCss],
  banner: { js: withVue },
});

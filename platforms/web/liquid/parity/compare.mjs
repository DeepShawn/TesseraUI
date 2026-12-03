/**
 * Actual upstream-vs-Tessera rendering parity, adapted from DeepShawn/LiquidUI
 * 090f183fa66b402f2f81c982d01dfd476d49f16e/parity (MIT, see ../LICENSE).
 * Every comparison builds the pinned upstream sources independently. No local
 * screenshot is allowed to replace the upstream reference.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { mkdtemp, readFile, writeFile, mkdir, access, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, transform } from "esbuild";
import { chromium } from "playwright";
import { PNG } from "pngjs";
import { installClock } from "./clock.mjs";

const parity = dirname(fileURLToPath(import.meta.url));
const liquid = dirname(parity);
const root = resolve(liquid, "../../..");
const require = createRequire(join(root, "package.json"));
const pin = JSON.parse(await readFile(join(liquid, "upstream.json"), "utf8"));
const sourceHash = createHash("sha256");
async function digestTree(directory) {
  for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await digestTree(path);
    else sourceHash.update(path.slice(liquid.length) + "\0").update(await readFile(path)).update("\0");
  }
}
await digestTree(join(liquid, "src"));
const candidateSourceDigest = sourceHash.digest("hex");
const noWebGL = process.argv.includes("--no-webgl");
const integration = process.argv.includes("--integration-css");
const verbose = process.argv.includes("--verbose");
const argument = name => process.argv.find(arg => arg.startsWith(name + "="))?.slice(name.length + 1);
const themes = argument("--theme") ? [argument("--theme")] : ["light", "dark"];
assert(themes.every(theme => ["light", "dark"].includes(theme)), "--theme must be light or dark");
const artifacts = process.env.PARITY_ARTIFACT_DIR
  ? resolve(process.env.PARITY_ARTIFACT_DIR)
  : await mkdtemp(join(tmpdir(), "tesseraui-liquid-parity-"));
await mkdir(artifacts, { recursive: true });
const git = (cwd, ...args) => execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
let upstream = process.env.LIQUIDUI_UPSTREAM_DIR || argument("--upstream");
if (upstream) upstream = resolve(upstream);
else {
  upstream = await mkdtemp(join(tmpdir(), "tesseraui-liquid-upstream-"));
  git(upstream, "init", "--quiet");
  git(upstream, "remote", "add", "origin", pin.repository);
  git(upstream, "fetch", "--quiet", "--depth", "1", "origin", pin.commit);
  git(upstream, "checkout", "--quiet", "--detach", "FETCH_HEAD");
}
assert.equal(git(upstream, "rev-parse", "HEAD"), pin.commit, "The reference must be the pinned upstream revision");
git(upstream, "diff", "--exit-code", pin.commit, "--", "src", "vue/src", "site/src/site.css", "site/src/backdrops/sonoma.webp");
console.log("Reference", pin.repository, pin.commit, integration ? "with Tessera integration CSS" : "component library");

const vueDir = dirname(require.resolve("vue/package.json"));
const inlineCSS = {
  name: "inline-liquid-css",
  setup(b) {
    b.onResolve({ filter: /\.css\?inline$/ }, args => ({ path: resolve(args.resolveDir, args.path.slice(0, -"?inline".length)), namespace: "inline-css" }));
    b.onLoad({ filter: /.*/, namespace: "inline-css" }, async args => {
      const source = await readFile(args.path, "utf8");
      const { code } = await transform(source, { loader: "css", minify: true });
      return { contents: code, loader: "text" };
    });
  },
};
async function bundle(source) {
  const entry = `import {createApp,h} from 'vue';
    import * as ui from ${JSON.stringify(source)};
    import {fixture} from ${JSON.stringify(join(parity, "fixtures.mjs"))};
    const integrationClasses = ${JSON.stringify(integration ? { Glass: "glass-preview-sample", TabBar: "glass-stage-navigation" } : {})};
    export function mount(app) { createApp({render:()=>h('div',{id:'board'},fixture((name,props,label)=>
      h('div',{class:'cell','data-control':name},[h(ui[name],{...props,class:integrationClasses[name]},label==null?undefined:{default:()=>label})]))) }).mount(app); }`;
  const result = await build({
    stdin: { contents: entry, resolveDir: root, sourcefile: "parity-entry.mjs", loader: "js" },
    platform: "browser", format: "esm", bundle: true, write: false, minify: true,
    jsx: "automatic", jsxImportSource: "vue", tsconfigRaw: {}, plugins: [inlineCSS],
    define: { "process.env.NODE_ENV": '"production"', __VUE_OPTIONS_API__: "false", __VUE_PROD_DEVTOOLS__: "false", __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false" },
    alias: { vue: vueDir },
  });
  return result.outputFiles[0].contents;
}
const geistDir = dirname(require.resolve("@fontsource-variable/geist"));
const [reference, candidate, css, wallpaper, font] = await Promise.all([
  bundle(join(upstream, "vue/src/index.ts")), bundle(join(liquid, "src/index.ts")),
  readFile(join(upstream, "site/src/site.css")), readFile(join(upstream, "site/src/backdrops/sonoma.webp")),
  readFile(join(geistDir, "files/geist-latin-wght-normal.woff2")),
]);
const assets = new Map([
  ["/upstream.js", ["text/javascript", reference]], ["/candidate.js", ["text/javascript", candidate]],
  ["/site.css", ["text/css", css]], ["/sonoma.webp", ["image/webp", wallpaper]], ["/geist.woff2", ["font/woff2", font]],
]);
const integrationFiles = ["platforms/web/dist/tokens.css", "platforms/web/dist/tessera.css", "demo/liquid-preview.css", "demo/liquid-demo.css", "apps/tessera/src/app.css"];
if (integration) for (let i = 0; i < integrationFiles.length; i++) {
  const path = join(root, integrationFiles[i]);
  await access(path);
  assets.set(`/integration-${i}.css`, ["text/css", await readFile(path)]);
}
function html(name, theme) {
  const integrated = integration && name === "candidate";
  return `<!doctype html><html lang="en" data-theme="${theme}"${name === "candidate" ? ' data-design="liquid" data-shape="round" data-material="liquid-glass"' : ''}${integrated ? ' class="ts-root"' : ''}>
  <head><meta charset="utf-8"><link rel="stylesheet" href="/site.css">
  ${integrated ? integrationFiles.map((_, i) => `<link rel="stylesheet" href="/integration-${i}.css">`).join('') : ''}
  <style>
    @font-face { font-family: "Geist Variable"; font-style: normal; font-weight: 100 900; src: url("/geist.woff2") format("woff2"); }
    html { font-size: 16px; }
    body { color: var(--fg); background: var(--bg); font: 15px/1.65 "Geist Variable", ui-sans-serif, system-ui, sans-serif; }
    #scene { height: 540px; width: 840px; position: relative; isolation: isolate; }
    #app { width: 100%; height: 100%; }
    #wallpaper { position: absolute; width: 100%; height: 100%; object-fit: cover; }
    #board { position: relative; display: grid; height: 100%; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; padding: 18px; }
    .cell { display: grid; place-items: center; }
  </style></head><body>
  <main id="scene"><img id="wallpaper" data-glisse-backdrop src="/sonoma.webp" alt=""><div id="app"></div></main>
  <script type="module">
    const {mount} = await import('/${name}.js');
    await Promise.all([document.fonts.load('15px "Geist Variable"'), document.getElementById('wallpaper').decode()]);
    mount(document.getElementById('app'));
    window.fixtureReady = true;
    window.dispatchEvent(new Event('fixture-ready'));
  </script></body></html>`;
}
const server = createServer((req, res) => {
  const requested = new URL(req.url, "http://localhost");
  const name = requested.pathname.slice(1);
  const asset = ["upstream", "candidate"].includes(name)
    ? ["text/html", html(name, requested.searchParams.get("theme") === "light" ? "light" : "dark")]
    : assets.get(requested.pathname);
  if (!asset) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": asset[0] }).end(asset[1]);
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const url = "http://127.0.0.1:" + server.address().port;

async function measure() {
  const rounded = n => Math.round(n * 10000) / 10000;
  return Promise.all(Array.from(document.querySelectorAll(".cell"), async cell => {
    const nodes = Array.from(cell.querySelectorAll("*"), el => {
      const box = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return [el.localName, el.getAttribute("class") ?? "", ...[box.x, box.y, box.width, box.height].map(rounded),
        style.transform, style.scale, style.translate, style.opacity, style.color, style.backgroundColor, style.borderRadius];
    });
    const canvases = await Promise.all(Array.from(cell.querySelectorAll("canvas"), async el => {
      const ctx = el.getContext("2d");
      if (!el.width || !el.height || !ctx) return [el.width, el.height];
      const pixels = ctx.getImageData(0, 0, el.width, el.height).data;
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", pixels));
      return [el.width, el.height, Array.from(hash).join(".")];
    }));
    const animations = cell.getAnimations({ subtree: true }).map(animation => {
      const { duration, delay, easing, direction, iterations } = animation.effect.getTiming();
      return [animation.animationName ?? animation.transitionProperty, duration, delay, easing, direction, String(iterations), animation.effect.getKeyframes()];
    });
    return { control: cell.dataset.control, nodes, canvases, animations };
  }));
}

async function capture(name, browser, theme) {
  const page = await browser.newPage({ viewport: { width: 840, height: 540 }, deviceScaleFactor: 1, colorScheme: theme, reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", error => { errors.push(error.message); console.error(name, error); });
  const cdp = await page.context().newCDPSession(page);
  // Flush the compositor explicitly. Headless Shell exposes the full frame API.
  await cdp.send("Performance.enable");
  const { metrics } = await cdp.send("Performance.getMetrics");
  const origin = Math.ceil(metrics.find(metric => metric.name === "Timestamp").value * 1000);
  let elapsed = 0;
  const headlessFrames = await cdp.send("HeadlessExperimental.beginFrame", { frameTimeTicks: origin }).then(() => true, () => false);
  assert(headlessFrames, "Pixel/motion parity requires Chromium Headless Shell with beginFrame support; use CHROMIUM_PATH or Playwright chromium-headless-shell");
  async function paint(screenshot = false) {
    if (headlessFrames) {
      const { screenshotData } = await cdp.send("HeadlessExperimental.beginFrame", {
        frameTimeTicks: origin + elapsed, interval: 16,
        ...(screenshot ? { screenshot: { format: "png" } } : {}),
      });
      if (screenshot) return Buffer.from(screenshotData, "base64");
    } else {
      const { data } = await cdp.send("Page.captureScreenshot", { format: "png", fromSurface: true });
      if (screenshot) return Buffer.from(data, "base64");
    }
  }
  await cdp.send("Animation.enable");
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 0 });
  await page.addInitScript(installClock);
  await page.goto(url + "/" + name + "?theme=" + theme);
  await page.evaluate(() => window.fixtureReady || new Promise(resolve => window.addEventListener("fixture-ready", resolve, { once: true })));
  assert.equal(await page.locator(".cell").count(), 17);
  console.log(theme, name, "mounted");
  const renderer = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : undefined;
  });
  if (noWebGL) assert.equal(renderer, undefined, "WebGL2 must be unavailable for the fallback run");
  else assert.match(renderer || "", /swiftshader/i, "Optics must use SwiftShader for both editions");

  console.log(name, renderer ?? "CSS/SVG fallback");
  const frames = new Map();
  async function advance(ms) {
    for (let i = 0; i < ms; i += 16) {
      elapsed += 16;
      await page.evaluate(() => window.advance(16));
      await paint();
    }
  }
  async function frame(label) {
    const geometry = await page.evaluate(measure);
    await paint();
    const pixels = await paint(true);
    frames.set(label, { pixels, geometry });
    if (verbose) console.log(theme, name, label);
  }
  async function point(selector) {
    const rect = await page.locator(selector).boundingBox();
    assert(rect, selector + " must be visible");
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
    await paint();
  }
  await advance(960);
  await frame("rest");
  await point(".lg-switch");
  await page.mouse.down();
  await advance(48);
  await frame("switch-held-48");
  await advance(80);
  await frame("switch-held-128");
  await page.mouse.up();
  await advance(32);
  await frame("switch-release-32");
  await advance(96);
  await frame("switch-release-128");
  await advance(704);
  await point('.lg-segmented [role="radio"]:last-child');
  await page.mouse.down();
  await advance(96);
  await page.mouse.up();
  await advance(48);
  await frame("segment-selection-48");
  await advance(80);
  await frame("segment-selection-128");
  await advance(640);
  await point('.lg-slider input');
  await page.mouse.down();
  await advance(48);
  await frame("slider-held-48");
  await advance(96);
  await frame("slider-held-144");
  await page.mouse.up();
  await advance(640);
  await point('.lg-tab-bar [role="tab"]:last-child');
  await page.mouse.down();
  await advance(80);
  await frame("tab-held-80");
  await page.mouse.up();
  await advance(64);
  await frame("tab-release-64");
  await advance(640);
  await point('.lg-menu > button');
  await page.mouse.down();
  await advance(32);
  await paint();
  await page.mouse.up();
  await advance(32);
  await frame("menu-open-32");
  await advance(96);
  await frame("menu-open-128");
  await advance(640);
  await frame("menu-open-settled");
  assert.equal(await page.getByRole("switch").getAttribute("aria-checked"), "true");
  assert.equal(await page.locator('.lg-segmented [role="radio"]:last-child').getAttribute("aria-checked"), "true");
  assert.equal(await page.locator('.lg-tab-bar [role="tab"]:last-child').getAttribute("aria-selected"), "true");
  assert.equal(await page.getByRole("menu").count(), 1);
  assert.deepEqual(errors, []);
  for (const [control, first, second] of [
    ["Switch", "switch-held-48", "switch-held-128"],
    ["SegmentedControl", "segment-selection-48", "segment-selection-128"],
    ["Slider", "slider-held-48", "slider-held-144"],
    ["TabBar", "tab-held-80", "tab-release-64"],
    ["Menu", "menu-open-32", "menu-open-128"],
  ]) {
    const state = label => frames.get(label).geometry.find(entry => entry.control === control).nodes;
    assert.notDeepEqual(state(first), state(second), name + " " + control + " must actually animate");
  }
  await page.close();
  return frames;
}

function compareFrame(label, a, b) {
  const expected = PNG.sync.read(a.pixels);
  const actual = PNG.sync.read(b.pixels);
  const diff = new PNG({ width: expected.width, height: expected.height });
  let changed = 0;
  let left = expected.width, top = expected.height, right = -1, bottom = -1;
  for (let i = 0; i < expected.data.length; i += 4) {
    if (expected.data.readUInt32BE(i) === actual.data.readUInt32BE(i)) continue;
    changed++;
    const x = i / 4 % expected.width, y = Math.floor(i / 4 / expected.width);
    left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
    diff.data.writeUInt32BE(0xff0099ff, i);
  }
  const controls = a.geometry.filter((control, i) => JSON.stringify(control) !== JSON.stringify(b.geometry[i])).map(c => c.control);
  if (!changed && !controls.length) return;
  return { label, changed, bounds: [left, top, right, bottom], controls, diff: PNG.sync.write(diff) };
}

let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: [
      ...(noWebGL ? ["--disable-webgl"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]),
      "--force-color-profile=srgb", "--disable-partial-raster", "--disable-gpu-compositing", "--disable-gpu-rasterization", "--disable-skia-runtime-opts",
      "--enable-begin-frame-control", "--deterministic-mode", "--run-all-compositor-stages-before-draw",
      "--disable-threaded-animation", "--disable-threaded-scrolling",
    ],
  });
  const failures = [];
  const results = [];
  for (const theme of themes) {
    const reference = await capture("upstream", browser, theme);
    const candidate = await capture("candidate", browser, theme);
    for (const [label, expected] of reference) {
      const actual = candidate.get(label);
      const result = compareFrame(label, expected, actual);
      if (!result) { results.push({ theme, frame: label, changedPixels: 0, geometry: "identical" }); continue; }
      const { diff, ...details } = result;
      failures.push({ theme, ...details });
      await Promise.all([
        writeFile(join(artifacts, theme + "-" + label + "-upstream.png"), expected.pixels),
        writeFile(join(artifacts, theme + "-" + label + "-candidate.png"), actual.pixels),
        writeFile(join(artifacts, theme + "-" + label + "-diff.png"), diff),
        writeFile(join(artifacts, theme + "-" + label + "-geometry.json"), JSON.stringify({ upstream: expected.geometry, candidate: actual.geometry }, null, 2)),
      ]);
    }
  }
  const report = {
    upstream: pin.commit, candidateSourceDigest, renderer: noWebGL ? "CSS/SVG fallback" : "SwiftShader WebGL2", browser: browser.version(),
    integrationCSS: integration ? integrationFiles : [], rootFontSize: 16, viewport: { width: 840, height: 540 },
    fixtureCount: 17, sampledFrames: results.length + failures.length, results, failures,
  };
  await writeFile(join(artifacts, "report.json"), JSON.stringify(report, null, 2));
  assert.equal(failures.length, 0, 'Pixel or layout differences. Artifacts in ' + artifacts + '\n' + JSON.stringify(failures, null, 2));
  console.log('Identical RGBA pixels, layout, canvas output and computed motion in all', results.length, 'paired frames. Report:', join(artifacts, "report.json"));
} finally {
  await browser?.close();
  server.close();
}

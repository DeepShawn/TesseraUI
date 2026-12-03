// The actual published gallery, including its own CSS and built Vue bundle.
// Run with an existing static server through TESSERA_BASE; select WebKit with
// TESSERA_BROWSER=webkit. Browser-engine checks do not replace Apple device QA.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const playwright = require('playwright');

const BASE = process.env.TESSERA_BASE || 'http://localhost:5173';
const engine = process.env.TESSERA_BROWSER || 'chromium';
const screenshots = path.join(__dirname, 'screenshots');
fs.mkdirSync(screenshots, { recursive: true });

async function settleLayout(page) {
  // Upstream segments animate their measured geometry after a resize. Sample
  // the settled layout, rather than choosing a timing threshold by engine.
  await page.evaluate(() => new Promise((resolve, reject) => {
    let previous = '', stable = 0, frames = 0;
    const sample = () => {
      const geometry = [...document.querySelectorAll('.lg-tab')].map((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return [x, y, width, height].map((value) => Math.round(value * 10)).join(',');
      }).join(';');
      stable = geometry === previous ? stable + 1 : 0;
      previous = geometry;
      if (stable >= 4) return resolve();
      if (++frames > 120) return reject(new Error('LiquidUI tab layout did not settle after resize'));
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  }));
}

async function layoutIssues(page) {
  return page.evaluate(() => {
    const issues = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) issues.push(`document width ${document.documentElement.scrollWidth} > ${innerWidth}`);
    // Check glyphs, not only their CSS boxes. A fixed-height control can have a
    // correctly sized box while its larger text paints outside it.
    const candidates = document.querySelectorAll('.ld-header :is(button,a), .ld-main :is(p,h1,h2,h3,button,label,.fusion-eyebrow,.fusion-plaque-meta,.fusion-plaque-kicker)');
    for (const element of candidates) {
      if (element.closest('[aria-hidden="true"], .lg-drawn, .lg-tab-lens')) continue;
      const box = element.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      if (box.left < -1 || box.right > innerWidth + 1) issues.push(`${element.className || element.localName}: horizontal box “${element.textContent.trim()}” [${box.left.toFixed(2)}, ${box.right.toFixed(2)}]`);
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (!node.textContent.trim() || node.parentElement.closest('[aria-hidden="true"], .lg-tab-copy')) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const text of range.getClientRects()) {
          if (text.left < box.left - 2 || text.right > box.right + 2 || text.top < box.top - 2 || text.bottom > box.bottom + 2) {
            issues.push(`${element.className || element.localName}: clipped “${node.textContent.trim()}”`);
          }
        }
      }
    }
    return [...new Set(issues)];
  });
}

(async () => {
  const browser = await playwright[engine].launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.setDefaultTimeout(10000);
    const chooseDesign = async (name) => {
      await page.getByRole('radiogroup', { name: '风格', exact: true }).getByRole('radio', { name, exact: true }).click();
      await page.waitForFunction((design) => document.documentElement.dataset.design === design, name === '结合版' ? 'fusion' : 'liquid');
      await page.evaluate(() => document.fonts.ready);
    };

    await page.goto(`${BASE}/demo/liquid.html?design=liquid&theme=light`);
    await page.getByRole('switch', { name: 'Wi-Fi', exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('.ts-switch, .ts-segmented, .ts-slider').count(), 0, 'LiquidUI must render real upstream controls');
    const wifi = page.getByRole('switch', { name: 'Wi-Fi', exact: true });
    await wifi.press('Space');
    assert.equal(await wifi.getAttribute('aria-checked'), 'false');
    await page.getByRole('slider', { name: '音量', exact: true }).press('End');
    assert.equal(await page.getByRole('progressbar', { name: '进度' }).getAttribute('aria-valuenow'), '1');
    await page.getByRole('radiogroup', { name: '范围', exact: true }).getByRole('radio', { name: '周', exact: true }).press('ArrowRight');
    assert.equal(await page.getByRole('radiogroup', { name: '范围', exact: true }).getByRole('radio', { name: '月', exact: true }).getAttribute('aria-checked'), 'true');
    await page.getByRole('tab', { name: '首页', exact: true }).press('End');
    assert.equal(await page.getByRole('tab', { name: '我的', exact: true }).getAttribute('aria-selected'), 'true');
    await page.getByRole('textbox', { name: '名称', exact: true }).fill('保留在两种风格之间');
    await page.getByRole('button', { name: '打开对话框', exact: true }).click();
    const alert = page.getByRole('dialog', { name: '删除文件？', exact: true });
    await alert.waitFor();
    await alert.getByRole('button', { name: '取消', exact: true }).press('Escape');
    await alert.waitFor({ state: 'hidden' });

    await chooseDesign('结合版');
    await page.locator('.fusion-study').last().waitFor();
    assert.equal(await page.locator('.fusion-study').count(), 6);
    const search = page.getByRole('searchbox', { name: '搜索灵感', exact: true });
    await search.fill('潮汐');
    await page.waitForFunction(() => document.querySelectorAll('.fusion-study').length === 1);
    await page.getByRole('button', { name: '潮汐之间', exact: true }).click();
    const detail = page.getByRole('dialog', { name: '潮汐之间', exact: true });
    await detail.waitFor();
    await detail.getByRole('button', { name: '取消收藏', exact: true }).click();
    await detail.getByRole('button', { name: '完成', exact: true }).click();
    // The native dialog remains modal through its exit animation. Wait until
    // it really closes before typing in the formerly inert background.
    await detail.waitFor({ state: 'hidden' });
    await search.fill('');
    const filters = page.getByRole('radiogroup', { name: '灵感筛选', exact: true });
    await filters.getByRole('radio', { name: '收藏', exact: true }).click();
    await page.waitForFunction(() => document.querySelectorAll('.fusion-study').length === 1);
    assert.equal(await page.locator('.fusion-study').getAttribute('data-study'), 'sunroom');
    await filters.getByRole('radio', { name: '全部', exact: true }).click();
    await page.getByRole('button', { name: '列表视图', exact: true }).click();
    assert.equal(await page.locator('.fusion-collection').getAttribute('data-layout'), 'list');
    await search.fill('不存在的灵感');
    await page.getByRole('button', { name: '查看全部', exact: true }).click();
    await page.waitForFunction(() => document.querySelectorAll('.fusion-study').length === 6);
    await page.reload();
    await page.locator('.fusion-study').last().waitFor();
    assert.equal(await page.getByRole('button', { name: '收藏潮汐之间', exact: true }).getAttribute('aria-pressed'), 'false', 'saved changes survive reload');
    await chooseDesign('LiquidUI');
    // Reload correctly resets unsaved sample text; state preservation itself
    // is checked without a reload, across a pair of design changes.
    await page.getByRole('textbox', { name: '名称', exact: true }).fill('跨风格保留');
    await chooseDesign('结合版');
    await chooseDesign('LiquidUI');
    assert.equal(await page.getByRole('textbox', { name: '名称', exact: true }).inputValue(), '跨风格保留');

    const scenarios = [];
    for (const design of ['liquid', 'fusion']) {
      await page.goto(`${BASE}/demo/liquid.html?design=${design}&theme=light`);
      await page.locator(design === 'fusion' ? '.fusion-showcase' : '.ld-gallery').waitFor();
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 390, 768, 1200]) for (const font of [16, 32, 48]) for (const theme of ['light', 'dark']) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(({ font, theme }) => {
          document.documentElement.style.fontSize = `${font}px`;
          document.documentElement.dataset.theme = theme;
          window.scrollTo(0, 0);
        }, { font, theme });
        await settleLayout(page);
        const issues = await layoutIssues(page);
        scenarios.push({ design, width, font, theme, issues });
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => { document.documentElement.style.fontSize = '16px'; document.documentElement.dataset.theme = 'light'; window.scrollTo(0, 0); });
      await page.screenshot({ path: path.join(screenshots, `design-${engine}-${design}-mobile.png`), fullPage: true });
      await page.setViewportSize({ width: 1200, height: 900 });
      await page.getByRole('combobox', { name: '主题', exact: true }).selectOption('dark');
      await settleLayout(page);
      await page.screenshot({ path: path.join(screenshots, `design-${engine}-${design}-desktop-dark.png`), fullPage: true });
    }
    fs.writeFileSync(path.join(screenshots, `design-${engine}-layout.json`), JSON.stringify(scenarios, null, 2));
    const failures = scenarios.filter((scenario) => scenario.issues.length);

    // The newly added detail panel must remain readable and dismissible at
    // large text sizes, including the original 320px accessibility boundary.
    const panels = [];
    for (const [width, font] of [[320, 48], [390, 32], [1200, 48]]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate((font) => { document.documentElement.style.fontSize = `${font}px`; }, font);
      await page.getByRole('button', { name: '潮汐之间', exact: true }).click();
      const detail = page.getByRole('dialog', { name: '潮汐之间', exact: true });
      await detail.waitFor();
      const bounds = await detail.evaluate((dialog) => {
        const card = dialog.querySelector('.lg-modal-card:not([data-ahead])') || dialog.querySelector('.lg-modal-card');
        const header = dialog.querySelector('.lg-modal-bar').getBoundingClientRect();
        const art = dialog.querySelector('.fusion-detail-body .fusion-art').getBoundingClientRect();
        const footer = dialog.querySelector('.fusion-detail-actions').getBoundingClientRect();
        const box = card.getBoundingClientRect();
        return { left: box.left, right: box.right, footerBottom: footer.bottom, headerBottom: header.bottom, artTop: art.top, viewport: innerWidth, height: innerHeight };
      });
      panels.push({ panel: 'detail', width, font, ...bounds, fits: bounds.left >= -1 && bounds.right <= bounds.viewport + 1 && bounds.footerBottom <= bounds.height + 1 && bounds.artTop >= bounds.headerBottom - 1 });
      if (width === 320) await page.screenshot({ path: path.join(screenshots, `design-${engine}-fusion-detail-large.png`) });
      await detail.getByRole('button', { name: '完成', exact: true }).press('Escape');
      await detail.waitFor({ state: 'hidden' });
      await page.getByRole('button', { name: '设置', exact: true }).click();
      const settings = page.getByRole('dialog', { name: '设置', exact: true });
      await settings.waitFor();
      const settingsBounds = await settings.evaluate((dialog) => {
        const card = dialog.querySelector('.lg-modal-card:not([data-ahead])') || dialog.querySelector('.lg-modal-card');
        const header = dialog.querySelector('.lg-modal-bar').getBoundingClientRect();
        const content = dialog.querySelector('.ld-settings-content').getBoundingClientRect();
        const footer = dialog.querySelector('.lg-modal-footer').getBoundingClientRect();
        const box = card.getBoundingClientRect();
        return { left: box.left, right: box.right, footerBottom: footer.bottom, headerBottom: header.bottom, contentTop: content.top, viewport: innerWidth, height: innerHeight };
      });
      panels.push({ panel: 'settings', width, font, ...settingsBounds, fits: settingsBounds.left >= -1 && settingsBounds.right <= settingsBounds.viewport + 1 && settingsBounds.footerBottom <= settingsBounds.height + 1 && settingsBounds.contentTop >= settingsBounds.headerBottom - 1 });
      if (width === 320) await page.screenshot({ path: path.join(screenshots, `design-${engine}-settings-large.png`) });
      await settings.getByRole('button', { name: '完成', exact: true }).press('Escape');
      await settings.waitFor({ state: 'hidden' });
    }
    fs.writeFileSync(path.join(screenshots, `design-${engine}-panels.json`), JSON.stringify(panels, null, 2));

    await page.evaluate(() => { document.documentElement.dataset.transparency = 'reduce'; });
    await page.waitForTimeout(100);
    const fallback = await page.locator('.fusion-hero-plaque').evaluate((element) => {
      const style = getComputedStyle(element);
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
      const context = canvas.getContext('2d'); context.fillStyle = style.backgroundColor; context.fillRect(0, 0, 1, 1);
      return { backdrop: style.backdropFilter || style.webkitBackdropFilter, alpha: context.getImageData(0, 0, 1, 1).data[3] };
    });
    assert.equal(fallback.backdrop, 'none');
    assert.equal(fallback.alpha, 255, 'native reduction makes the Fusion glass plaque opaque');
    assert.deepEqual(failures, [], 'Published gallery layout: ' + JSON.stringify(failures, null, 2));
    assert.deepEqual(panels.filter((panel) => !panel.fits), [], 'Large text panels: ' + JSON.stringify(panels, null, 2));
    assert.deepEqual(errors, []);
    console.log(`${engine}: ${scenarios.length} design/viewport/font/theme scenarios, real LiquidUI interactions, Fusion search/filter/bookmarks/modal, persistence and native transparency PASS`);
    await context.close();
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });

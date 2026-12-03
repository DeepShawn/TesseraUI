const playwright = require('playwright');
const assert = require('node:assert/strict');
const mockNativeAppearance = require('./helpers/native-appearance.cjs');
const { appNavigation, chooseAppPage } = require('./helpers/app-navigation.cjs');
const engine = process.env.TESSERA_BROWSER || 'chromium';
const BASE = process.env.TESSERA_BASE || 'http://localhost:5173';
const APP = process.env.TESSERA_APP_URL || `${BASE}/apps/tessera/dist/`;

async function opaque(locator, pseudo = null) {
  const result = await locator.evaluate((element, pseudo) => {
    const style = getComputedStyle(element, pseudo);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    context.fillStyle = style.backgroundColor;
    context.fillRect(0, 0, 1, 1);
    return {
      alpha: context.getImageData(0, 0, 1, 1).data[3],
      filter: style.backdropFilter || style.webkitBackdropFilter || 'none',
      webkitFilter: style.webkitBackdropFilter || 'none',
    };
  }, pseudo);
  assert.deepEqual(result, { alpha: 255, filter: 'none', webkitFilter: 'none' });
}

async function noRefraction(page) {
  // Real LiquidUI components remain mounted when reduced. Their refraction
  // renderer must stop, and their CSS becomes opaque; removing their DOM is
  // neither necessary nor a substitute for testing that fallback.
  await page.waitForFunction(() =>
    !document.querySelector('.ts-liquid-pane, .lg-glass[data-drawn]') &&
    [...document.querySelectorAll('.lg-drawn')].every((el) =>
      getComputedStyle(el).display === 'none' || !el.getClientRects().length));
}

async function reducedAppGlass(page, design) {
  assert.equal(await page.locator('html').getAttribute('data-transparency'), 'reduce');
  assert.equal(await page.locator('html').getAttribute('data-glisse-refraction'), 'off');
  await noRefraction(page);
  if (design === 'liquid') {
    const nav = await appNavigation(page);
    assert.ok(nav.liquid);
    await opaque(nav.root.locator(':scope > .lg-tab-bar-glass'));
  }
}

async function restoredAppGlass(page, design) {
  await page.waitForFunction(() =>
    !document.documentElement.hasAttribute('data-transparency') &&
    document.documentElement.dataset.glisseRefraction === 'on' &&
    document.documentElement.dataset.material === 'liquid-glass');
  if (design === 'liquid') {
    await page.waitForFunction(() => {
      const glass = document.querySelector('.app-liquid-navigation > .app-mobile-nav > .lg-tab-bar-glass[data-rim]');
      const style = glass && getComputedStyle(glass);
      return style && (style.backdropFilter || style.webkitBackdropFilter || 'none') !== 'none';
    });
  } else await page.locator('.app-mobile-nav > .ts-liquid-pane').waitFor();
}

(async () => {
  assert.ok(['chromium', 'webkit'].includes(engine));
  const browser = await playwright[engine].launch({
    ...(process.env.TESSERA_EXECUTABLE_PATH ? { executablePath: process.env.TESSERA_EXECUTABLE_PATH } : {}),
  });
  const errors = [];
  const createPage = async (options) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(8000);
    page.on('pageerror', (error) => errors.push(error.message));
    if (options) await page.addInitScript(mockNativeAppearance, options);
    return page;
  };
  try {
    // A native attribute alone must stop both global AND locally opted-in glass.
    const fixture = await createPage();
    await fixture.goto(`${BASE}/tests/e2e/fixtures/apple-accessibility.html`);
    await fixture.locator('#local > .ts-liquid-pane').waitFor();
    await fixture.locator('#global > .ts-liquid-pane').waitFor();
    await fixture.locator('#preserved').fill('保留输入与焦点');
    await fixture.locator('#action').click();
    await fixture.locator('#preserved').focus();
    const immediate = await fixture.evaluate(() => {
      document.documentElement.dataset.transparency = 'reduce';
      return {
        surface: getComputedStyle(document.querySelector('#local')).backgroundColor,
        reference: getComputedStyle(document.querySelector('#opaque-reference')).backgroundColor,
        pane: getComputedStyle(document.querySelector('#local > .ts-liquid-pane')).display,
      };
    });
    assert.equal(immediate.surface, immediate.reference, 'opaque before the observer frame');
    assert.equal(immediate.pane, 'none');
    await fixture.waitForFunction(() => !document.querySelector('.ts-liquid-pane'));
    assert.equal(await fixture.locator('#preserved').inputValue(), '保留输入与焦点');
    assert.equal(await fixture.evaluate(() => document.activeElement.id), 'preserved');
    await fixture.evaluate(() => {
      const menu = document.createElement('div');
      menu.className = 'ts-menu'; menu.id = 'new-menu'; menu.dataset.liquidGlass = 'regular';
      menu.textContent = '动态菜单'; document.body.append(menu);
    });
    await fixture.waitForTimeout(80);
    assert.equal(await fixture.locator('.ts-liquid-pane').count(), 0);
    await opaque(fixture.locator('#frosted'));
    for (const shape of ['tile', 'round', 'flow']) {
      await fixture.evaluate((shape) => {
        document.documentElement.dataset.shape = shape;
        document.querySelector('#local-switch').classList.add('is-dragging');
      }, shape);
      await fixture.waitForTimeout(200);
      await opaque(fixture.locator('#local-switch'), '::before');
      await opaque(fixture.locator('#local-segmented .ts-segmented-indicator'));
    }
    for (const design of ['liquid', 'fusion']) {
      await fixture.evaluate((design) => { document.documentElement.dataset.design = design; }, design);
      await fixture.waitForTimeout(200);
      await opaque(fixture.locator('#active-slider .ts-slider-thumb'));
    }
    await fixture.evaluate(() => { document.documentElement.dataset.material = 'glass'; });
    await opaque(fixture.locator('#global'));
    await fixture.evaluate(() => {
      document.documentElement.dataset.material = 'liquid-glass';
      delete document.documentElement.dataset.transparency;
    });
    await fixture.locator('#new-menu > .ts-liquid-pane').waitFor();
    await fixture.locator('#action').click();
    assert.equal(await fixture.evaluate(() => window.actionCount), 2, 'host event handlers survived');
    await fixture.evaluate(() => { document.documentElement.dataset.contrast = 'more'; });
    await fixture.waitForFunction(() => !document.querySelector('.ts-liquid-pane'));
    await fixture.evaluate(() => { delete document.documentElement.dataset.contrast; });
    await fixture.locator('#local > .ts-liquid-pane').waitFor();
    await fixture.emulateMedia({ contrast: 'more' });
    await fixture.waitForFunction(() => !document.querySelector('.ts-liquid-pane'));
    await fixture.emulateMedia({ contrast: 'no-preference' });
    await fixture.locator('#local > .ts-liquid-pane').waitFor();
    if (engine === 'chromium') {
      await fixture.emulateMedia({ forcedColors: 'active' });
      await fixture.waitForFunction(() => !document.querySelector('.ts-liquid-pane'));
      await fixture.emulateMedia({ forcedColors: 'none' });
      await fixture.locator('#local > .ts-liquid-pane').waitFor();
    }
    await fixture.close();

    // Six real DOM scenarios exercise both component libraries, live events,
    // appearance/theme preservation, and new overlays while reduced.
    for (const design of ['tessera', 'liquid', 'fusion']) for (const theme of ['light', 'dark']) {
      const page = await createPage({ preferences: { design, theme } });
      await page.goto(APP);
      await page.locator('main.app-page').waitFor();
      await reducedAppGlass(page, design);
      assert.equal(await page.locator('html').getAttribute('data-dynamic-type'), '');
      await chooseAppPage(page, 'liquid');
      const bar = page.locator('.glass-stage-navigation > .lg-tab-bar-glass');
      await opaque(bar);
      await page.getByLabel('名称', { exact: true }).fill('原生变化不重载页面');
      await page.getByRole('button', { name: '更多', exact: true }).click();
      await page.getByRole('menu', { name: '更多' }).waitFor();
      await opaque(page.locator('.lg-menu-surface').first());
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: '打开对话框', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: '删除文件？' });
      await opaque(dialog.locator('.lg-glass').first());
      await dialog.getByRole('button', { name: '取消', exact: true }).click();
      await page.evaluate(() => window.__appearanceTest.emit({ reduceTransparency: false }));
      await restoredAppGlass(page, design);
      await page.evaluate(() => window.__appearanceTest.emit({ reduceTransparency: true }));
      await reducedAppGlass(page, design);
      await opaque(bar);
      assert.equal(await page.getByLabel('名称', { exact: true }).inputValue(), '原生变化不重载页面');
      assert.equal(await page.evaluate(() => window.__appearanceTest.preferences.material), 'liquid-glass');
      assert.equal(await page.locator('html').getAttribute('data-design') || 'tessera', design);
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
      // A missed event is recovered on focus. The user's saved choice is intact.
      await page.evaluate(() => {
        window.__appearanceTest.appearance.reduceTransparency = false;
        window.dispatchEvent(new Event('focus'));
      });
      await restoredAppGlass(page, design);
      await page.close();
    }

    // During initial IPC an event may be newer than the returned snapshot.
    // Exercise both real shell implementations as well as fusion's styling.
    for (const design of ['tessera', 'liquid', 'fusion']) {
      const racing = await createPage({ preferences: { design }, appearance: { reduceTransparency: false }, holdRead: true });
      await racing.goto(APP);
      await racing.waitForFunction(() => window.__appearanceTest.pending.length > 0);
      await noRefraction(racing);
      assert.equal(await racing.locator('html').getAttribute('data-transparency'), 'reduce', 'no startup glass flash');
      await racing.evaluate(() => {
        window.__appearanceTest.emit({ reduceTransparency: true });
        window.__appearanceTest.pending.splice(0).forEach((resolve) => resolve());
      });
      await racing.locator('main.app-page').waitFor();
      await reducedAppGlass(racing, design);
      assert.equal(await racing.locator('html').getAttribute('data-design') || 'tessera', design);
      await racing.close();

      const failed = await createPage({ preferences: { design }, appearance: { reduceTransparency: false }, failRead: true });
      await failed.goto(APP);
      await failed.locator('main.app-page').waitFor();
      await reducedAppGlass(failed, design);
      await failed.evaluate(() => { window.__appearanceTest.failRead = false; window.dispatchEvent(new Event('focus')); });
      await restoredAppGlass(failed, design);
      assert.equal(await failed.evaluate(() => window.__appearanceTest.preferences.material), 'liquid-glass');
      await failed.close();
    }

    // Without view transitions, initCore runs synchronously. An explicit solid
    // preference must not be mistaken for an unset design default on restore.
    for (const design of ['liquid', 'fusion']) for (const material of ['solid', 'glass']) {
      const page = await createPage({ preferences: { design, material } });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(APP);
      await page.locator('main.app-page').waitFor();
      await reducedAppGlass(page, design);
      await page.evaluate(() => window.__appearanceTest.emit({ reduceTransparency: false }));
      await page.waitForFunction((material) => document.documentElement.dataset.material === material, material);
      await noRefraction(page);
      assert.equal(await page.locator('html').getAttribute('data-glisse-refraction'), 'off');
      if (design === 'liquid') {
        assert.equal(await page.locator('.app-bar-surface').count(), material === 'glass' ? 1 : 0, 'explicit material survives restoring the LiquidUI shell');
      }
      assert.equal(await page.evaluate(() => window.__appearanceTest.preferences.material), material);
      await page.close();
    }
    if (engine === 'chromium') {
      for (const design of ['tessera', 'liquid', 'fusion']) {
        const page = await createPage({ preferences: { design }, appearance: { reduceTransparency: false } });
        const session = await page.context().newCDPSession(page);
        await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
        await page.goto(APP);
        await page.locator('main.app-page').waitFor();
        await page.evaluate(() => window.__appearanceTest.emit({ reduceTransparency: false }));
        assert.equal(await page.locator('html').getAttribute('data-transparency'), 'reduce', 'browser preference wins over native false');
        await reducedAppGlass(page, design);
        await session.send('Emulation.setEmulatedMedia', { features: [] });
        await restoredAppGlass(page, design);
        await page.close();
      }
    }
    assert.deepEqual(errors, []);
    console.log(`✔ ${engine}: native transparency, six design/theme scenarios, local/global glass, overlays, state preservation, startup race and recovery`);
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });

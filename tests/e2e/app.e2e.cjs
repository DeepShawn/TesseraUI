// 通过正式构建产物检查 Vue / Tauri 共用前端。
const playwright = require('playwright');
const assert = require('node:assert/strict');
const mockNativeAppearance = require('./helpers/native-appearance.cjs');
const { appNavigation, chooseAppPage, chooseAppControl, alignedAppControl } = require('./helpers/app-navigation.cjs');

const BASE = process.env.TESSERA_BASE || 'http://localhost:5173';
const APP = process.env.TESSERA_APP_URL || `${BASE}/apps/tessera/dist/`;

(async () => {
  const browser = await playwright[process.env.TESSERA_BROWSER || 'chromium'].launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1200, height: 850 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.setDefaultTimeout(8000);
    await page.goto(APP);
    const compactNav = page.getByRole('navigation', { name: '页面' });
    const choose = (group, value) => chooseAppControl(page, group, value);
    const aligned = (group) => alignedAppControl(page, group);

    await page.locator('main.app-page').waitFor();
    assert.equal(await page.locator('.overview-glass').count(), 0);
    // The precise 8px drag checks Tessera's own switch geometry. A LiquidUI
    // design must not depend on reshaping that switch into a lookalike.
    assert.equal(await page.locator('html').getAttribute('data-design') || 'tessera', 'tessera');
    await choose('外观', 'tile');
    await choose('页面', 'tessera');
    await aligned('页面');
    await aligned('外观');
    await page.waitForFunction(() => !document.documentElement.dataset.shape);
    const bluetooth = page.getByRole('switch', { name: '蓝牙' });
    const track = await bluetooth.boundingBox();
    const x = track.x + 10, y = track.y + track.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 8, y, { steps: 4 });
    assert.ok(Math.abs(await bluetooth.evaluate((el) => Number(el.style.getPropertyValue('--_pos'))) - 0.5) < 0.04);
    await page.mouse.move(x + 15, y, { steps: 4 });
    await page.mouse.up();
    assert.ok(await bluetooth.isChecked());
    await page.getByLabel('名称', { exact: true }).fill('保留输入');
    await page.getByRole('button', { name: '保存', exact: true }).click();
    await page.locator('.ts-toast').getByText('已保存').waitFor();
    await page.getByRole('button', { name: '删除…', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: '取消', exact: true }).press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });

    await choose('风格', 'liquid');
    await page.waitForFunction(() => document.documentElement.dataset.design === 'liquid');
    await aligned('页面');
    await aligned('外观');
    assert.equal(await page.locator('.ts-liquid-pane').count(), 0);
    assert.equal(await page.locator('.app-bar.ts-navbar').count(), 0, 'LiquidUI uses its real shell');
    assert.equal(await page.locator('.app-bar > .lg-button').count(), 1);
    await choose('页面', 'liquid');
    const wifi = page.getByRole('switch', { name: 'Wi-Fi' });
    await wifi.press('Space');
    await page.getByText('Wi-Fi 已关闭', { exact: true }).waitFor();
    const range = page.getByRole('radiogroup', { name: '范围' });
    await range.getByRole('radio', { name: '周', exact: true }).press('ArrowRight');
    await page.waitForFunction(() => {
      const control = document.querySelector('.lg-segmented[aria-label="范围"]');
      const a = control.querySelector('[aria-checked="true"]').getBoundingClientRect();
      const b = control.querySelector('.lg-segmented-thumb').getBoundingClientRect();
      return control.querySelector('[aria-checked="true"]').textContent === '月' && Math.abs(a.left + a.width / 2 - b.left - b.width / 2) < 1;
    }, null, { timeout: 5000 });
    const slider = page.getByRole('slider', { name: '音量' });
    await slider.press('End');
    assert.equal(await slider.inputValue(), '100');
    assert.equal(await page.getByRole('progressbar', { name: '进度' }).getAttribute('aria-valuenow'), '1');
    await page.getByRole('button', { name: 'Increase' }).press('Enter');
    assert.equal(await page.locator('.lg-stepper').getByRole('status').textContent(), '2');
    await page.getByRole('tab', { name: '首页' }).press('End');
    assert.equal(await page.getByRole('tab', { name: '我的' }).getAttribute('aria-selected'), 'true');
    await page.getByRole('button', { name: '打开对话框' }).click();
    const dialog = page.getByRole('dialog', { name: '删除文件？' });
    await dialog.getByRole('button', { name: '取消', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: '打开面板' }).click();
    const sheet = page.locator('dialog.lg-sheet:modal');
    await sheet.waitFor();
    await page.keyboard.press('Escape');
    await sheet.waitFor({ state: 'hidden' });
    await page.setViewportSize({ width: 320, height: 720 });
    await compactNav.waitFor();
    try {
      await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth);
    } catch (error) {
      console.error('Mobile app overflow:', await page.evaluate(() => ({
        viewport: innerWidth, content: document.documentElement.scrollWidth,
        body: { width: document.body.clientWidth, content: document.body.scrollWidth, style: document.body.getAttribute('style') },
        scrolling: [...document.querySelectorAll('body *')].filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1).slice(0, 15).map((el) => ({
          element: el.tagName, class: String(el.className), width: el.clientWidth, content: el.scrollWidth,
          overflow: getComputedStyle(el).overflowX,
        })),
        elements: [...document.querySelectorAll('body *')].flatMap((el) => {
          const box = el.getBoundingClientRect();
          if (!box.width || !box.height || box.left >= 0 && box.right <= innerWidth) return [];
          return [{ element: el.tagName, class: String(el.className), left: box.left, right: box.right, width: box.width,
            hidden: !!el.closest('[aria-hidden="true"], [inert]') }];
        }).slice(0, 20),
      })));
      throw error;
    }
    const mobile = await appNavigation(page);
    assert.ok(mobile.mobile && mobile.liquid);
    const tabs = await mobile.items.evaluateAll((buttons) => buttons.map((button) => {
      const { left, right, bottom, height } = button.getBoundingClientRect();
      return left >= 0 && right <= innerWidth && bottom <= innerHeight && bottom > innerHeight - 40 && height >= 44;
    }));
    assert.deepEqual(tabs, [true, true, true, true]);
    assert.equal(await compactNav.getByRole('tab', { name: '玻璃', exact: true }).getAttribute('aria-selected'), 'true');
    await compactNav.getByRole('tab', { name: '玻璃', exact: true }).press('End');
    await page.getByText('运行于', { exact: true }).waitFor();
    assert.equal(await compactNav.getByRole('tab', { name: '关于', exact: true }).getAttribute('aria-selected'), 'true');
    await compactNav.getByRole('tab', { name: '关于', exact: true }).press('Home');
    assert.equal(await compactNav.getByRole('tab', { name: '概览', exact: true }).getAttribute('aria-selected'), 'true');
    await choose('页面', 'liquid');
    const menuTrigger = page.getByRole('button', { name: '更多', exact: true });
    await menuTrigger.press('Enter');
    const menu = page.getByRole('menu', { name: '更多' });
    const box = await menu.boundingBox();
    assert.ok(box.x >= 7 && box.x + box.width <= 313, JSON.stringify(box));
    await page.keyboard.press('Escape');
    await menu.waitFor({ state: 'hidden' });

    await choose('页面', 'about');
    await page.getByText('运行于', { exact: true }).waitFor();
    await choose('页面', 'tessera');
    assert.equal(await page.getByLabel('名称', { exact: true }).inputValue(), '保留输入');
    await page.getByRole('button', { name: '设置', exact: true }).click();
    const settings = page.getByRole('dialog', { name: '设置' });
    const material = settings.getByLabel('材质');
    assert.equal(await settings.locator('.lg-select select').count(), 4, 'LiquidUI settings use the upstream Select');
    assert.equal(await material.inputValue(), 'solid');
    assert.match(await settings.textContent(), /GPU.*耗电/);
    await settings.getByLabel('风格').selectOption('fusion');
    await page.waitForFunction(() => document.documentElement.dataset.design === 'fusion');
    await settings.getByLabel('外观').selectOption('round');
    await page.waitForFunction(() => document.documentElement.dataset.shape === 'round');
    await settings.getByLabel('主题').selectOption('dark');
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
    await material.selectOption('liquid-glass');
    await settings.getByRole('button', { name: '完成' }).click();
    await page.locator('header > .ts-liquid-pane').waitFor();
    await page.locator('.app-mobile-nav > .ts-liquid-pane').waitFor();
    assert.equal((await appNavigation(page)).liquid, false, 'fusion retains Tessera page-navigation semantics');
    await page.reload();
    await page.locator('header > .ts-liquid-pane').waitFor();
    await page.locator('.fusion-showcase').waitFor();
    assert.equal(await page.locator('.fusion-study').count(), 6, 'fusion restores its redesigned collection');
    await page.waitForFunction(() => {
      const stage = document.querySelector('.fusion-showcase');
      const bar = stage?.querySelector('.fusion-hero-plaque[data-rim]');
      const backdrop = stage?.querySelector('.fusion-board-backdrop');
      return bar && backdrop?.naturalWidth
        && (bar.dataset.drawn === 'whole' || getComputedStyle(backdrop).filter.includes('#glisse-lens-'));
    });
    await page.getByRole('button', { name: '设置', exact: true }).click();
    assert.equal(await settings.getByLabel('主题').inputValue(), 'dark');
    const preview = await context.newPage();
    preview.on('pageerror', (error) => errors.push(error.message));
    await preview.goto(`${BASE}/demo/liquid.html#settings`);
    const previewMaterial = preview.getByRole('dialog', { name: '设置' }).getByLabel('材质');
    assert.equal(await previewMaterial.inputValue(), 'liquid-glass');
    await material.selectOption('solid');
    await settings.getByRole('button', { name: '完成' }).click();
    await page.locator('.ts-liquid-pane').first().waitFor({ state: 'detached' });
    await page.waitForFunction(() => {
      const plaque = document.querySelector('.fusion-hero-plaque');
      const backdrop = document.querySelector('.fusion-board-backdrop');
      return plaque && !plaque.hasAttribute('data-drawn') && backdrop && getComputedStyle(backdrop).filter === 'none';
    });
    assert.equal(await page.locator('.fusion-study').count(), 6, 'solid mode preserves the fusion content');
    await preview.waitForFunction(() => document.querySelector('#material').value === 'solid');
    await previewMaterial.selectOption('liquid-glass');
    await page.waitForFunction(() => {
      const plaque = document.querySelector('.fusion-hero-plaque[data-rim]');
      const backdrop = document.querySelector('.fusion-board-backdrop');
      return plaque && (plaque.dataset.drawn === 'whole' || backdrop && getComputedStyle(backdrop).filter.includes('#glisse-lens-'));
    });
    assert.equal(await page.locator('.fusion-study[data-liquid-glass]').count(), 0, 'fusion keeps content cards separate from glass controls');
    await page.setViewportSize({ width: 1200, height: 850 });
    await aligned('页面');
    await preview.close();

    const webview = await browser.newPage({ viewport: { width: 320, height: 720 } });
    webview.on('pageerror', (error) => errors.push(error.message));
    await webview.addInitScript(mockNativeAppearance, { preferences: { design: 'liquid', shape: 'round' } });
    await webview.goto(APP);
    await webview.locator('main.app-page').waitFor();
    assert.equal(await webview.locator('html').getAttribute('data-transparency'), 'reduce');
    assert.equal(await webview.locator('html').getAttribute('data-glisse-refraction'), 'off');
    assert.equal(await webview.locator('.overview-glass, .ts-liquid-pane').count(), 0);
    await webview.waitForFunction(() => !document.querySelector('.lg-glass[data-drawn]'));
    const nativeMobile = await appNavigation(webview);
    assert.ok(nativeMobile.mobile && nativeMobile.liquid);
    const opaqueNav = await nativeMobile.root.locator(':scope > .lg-tab-bar-glass').evaluate((glass) => {
      const style = getComputedStyle(glass);
      const context = document.createElement('canvas').getContext('2d');
      context.fillStyle = style.backgroundColor;
      context.fillRect(0, 0, 1, 1);
      return { alpha: context.getImageData(0, 0, 1, 1).data[3], filter: style.backdropFilter || style.webkitBackdropFilter || 'none' };
    });
    assert.deepEqual(opaqueNav, { alpha: 255, filter: 'none' }, 'the real LiquidUI navigation becomes opaque');
    await webview.evaluate(() => { document.documentElement.style.fontSize = '300%'; });
    await webview.waitForFunction(() => getComputedStyle(document.body).fontSize === '48px');
    await chooseAppPage(webview, 'liquid');
    const opaqueBar = webview.locator('.glass-stage-navigation > .lg-tab-bar-glass').first();
    assert.equal(await opaqueBar.evaluate((glass) => getComputedStyle(glass).backdropFilter || getComputedStyle(glass).webkitBackdropFilter), 'none');
    await chooseAppPage(webview, 'overview');
    assert.ok(await webview.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await webview.getByRole('button', { name: '设置', exact: true }).click();
    const webviewSettings = webview.getByRole('dialog', { name: '设置' });
    assert.equal(await webviewSettings.getByLabel('材质').inputValue(), 'liquid-glass');
    await webviewSettings.getByRole('status').getByText('系统已启用降低透明度，当前使用实色。').waitFor();
    await webviewSettings.getByRole('button', { name: '完成' }).click();
    await webviewSettings.waitFor({ state: 'hidden' });
    await webview.evaluate(() => { window.__appearanceTest.appearance.reduceTransparency = false; window.dispatchEvent(new Event('focus')); });
    await webview.waitForFunction(() => {
      const glass = document.querySelector('.app-liquid-navigation > .app-mobile-nav > .lg-tab-bar-glass');
      const style = glass && getComputedStyle(glass);
      return !document.documentElement.hasAttribute('data-transparency') &&
        document.documentElement.dataset.glisseRefraction === 'on' &&
        style && (style.backdropFilter || style.webkitBackdropFilter || 'none') !== 'none';
    });
    await chooseAppPage(webview, 'liquid');
    await webview.locator('.glass-stage-navigation').waitFor();
    assert.ok(await webview.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await webview.close();
    assert.deepEqual(errors, []);
    console.log('✔ 应用导航、外观落点、输入与数值控件、浮层、跨页材质与降低透明度通过');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

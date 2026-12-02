// 通过正式构建产物检查 Vue / Tauri 共用前端。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const BASE = process.env.TESSERA_BASE || 'http://localhost:5173';
const APP = process.env.TESSERA_APP_URL || `${BASE}/apps/tessera/dist/`;

(async () => {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1200, height: 850 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.setDefaultTimeout(8000);
    await page.goto(APP);
    const compactLabels = { overview: '概览', tessera: '组件', liquid: '玻璃', about: '关于' };
    const compactNav = page.getByRole('navigation', { name: '页面' });
    const choose = async (group, value) => {
      if (group === '页面' && await compactNav.isVisible()) {
        await compactNav.getByRole('button', { name: compactLabels[value], exact: true }).click();
        return compactNav;
      }
      const radio = page.getByRole('radiogroup', { name: group, exact: true });
      await radio.locator('label').filter({ has: page.locator(`input[value="${value}"]`) }).click();
      return radio;
    };
    const aligned = (group) => page.waitForFunction((name) => {
      const root = document.querySelector(`[aria-label="${name}"].ts-segmented`);
      const chosen = root.querySelector('input:checked').closest('label').getBoundingClientRect();
      const indicator = root.querySelector('.ts-segmented-indicator').getBoundingClientRect();
      return Math.abs(chosen.left - indicator.left) < 1 && Math.abs(chosen.width - indicator.width) < 1;
    }, group, { timeout: 5000 });

    await page.locator('main.app-page').waitFor();
    assert.equal(await page.locator('.overview-glass').count(), 0);
    await choose('风格', 'liquid');
    await page.waitForFunction(() => document.documentElement.dataset.design === 'liquid');
    await aligned('外观');
    assert.equal(await page.locator('.ts-liquid-pane').count(), 0);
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

    await choose('页面', 'liquid');
    const wifi = page.getByRole('switch', { name: 'Wi-Fi' });
    await wifi.press('Space');
    await page.getByText('Wi-Fi 已关闭', { exact: true }).waitFor();
    const range = page.getByRole('radiogroup', { name: '范围' });
    await range.getByRole('radio', { name: '周', exact: true }).press('ArrowRight');
    await page.waitForFunction(() => {
      const control = document.querySelector('.lg-segmented');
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
    await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth);
    const tabs = await compactNav.getByRole('button').evaluateAll((buttons) => buttons.map((button) => {
      const { left, right, bottom, height } = button.getBoundingClientRect();
      return left >= 0 && right <= innerWidth && bottom <= innerHeight && bottom > innerHeight - 40 && height >= 44;
    }));
    assert.deepEqual(tabs, [true, true, true, true]);
    assert.equal(await compactNav.getByRole('button', { name: '玻璃' }).getAttribute('aria-current'), 'page');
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
    await page.reload();
    await page.locator('header > .ts-liquid-pane').waitFor();
    await page.waitForFunction(() => {
      const stage = document.querySelector('.overview-glass');
      const bar = stage?.querySelector('.glass-preview-clear > .ts-liquid-pane[data-rim]');
      const backdrop = stage?.querySelector('.glass-stage-backdrop');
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
    assert.equal(await page.locator('.overview-glass').count(), 0);
    await preview.waitForFunction(() => document.querySelector('#material').value === 'solid');
    await previewMaterial.selectOption('liquid-glass');
    await page.locator('.overview-glass .glass-preview-clear > .ts-liquid-pane[data-rim]').waitFor();
    assert.equal(await page.locator('.grid > .card[data-liquid-glass]').count(), 0);
    await page.setViewportSize({ width: 1200, height: 850 });
    await aligned('页面');
    await preview.close();

    const webview = await browser.newPage({ viewport: { width: 320, height: 720 } });
    webview.on('pageerror', (error) => errors.push(error.message));
    await webview.addInitScript(() => {
      window.isTauri = true;
      window.reduceTransparency = true;
      window.__TAURI_INTERNALS__ = { invoke: async (command) => {
        if (command === 'system_appearance') return { reduceTransparency: window.reduceTransparency, dynamicType: true };
        if (command === 'load_preferences') return { design: 'liquid', shape: 'round', theme: 'light', material: 'liquid-glass' };
        throw new Error(command);
      } };
    });
    await webview.goto(APP);
    await webview.locator('main.app-page').waitFor();
    assert.equal(await webview.locator('html').getAttribute('data-transparency'), 'reduce');
    assert.equal(await webview.locator('html').getAttribute('data-glisse-refraction'), 'off');
    assert.equal(await webview.locator('.overview-glass, .ts-liquid-pane').count(), 0);
    await webview.evaluate(() => { document.documentElement.style.fontSize = '300%'; });
    await webview.waitForFunction(() => getComputedStyle(document.body).fontSize === '48px');
    const webviewNav = webview.getByRole('navigation', { name: '页面' });
    await webviewNav.getByRole('button', { name: '玻璃' }).click();
    const opaqueBar = webview.locator('.glass-stage-navigation > .lg-tab-bar-glass').first();
    assert.equal(await opaqueBar.evaluate((glass) => getComputedStyle(glass).backdropFilter), 'none');
    await webviewNav.getByRole('button', { name: '概览' }).click();
    assert.ok(await webview.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await webview.getByRole('button', { name: '设置', exact: true }).click();
    const webviewSettings = webview.getByRole('dialog', { name: '设置' });
    assert.equal(await webviewSettings.getByLabel('材质').inputValue(), 'liquid-glass');
    await webviewSettings.getByRole('status').getByText('系统已启用降低透明度，当前使用实色。').waitFor();
    await webviewSettings.getByRole('button', { name: '完成' }).click();
    await webviewSettings.waitFor({ state: 'hidden' });
    await webview.evaluate(() => { window.reduceTransparency = false; window.dispatchEvent(new Event('focus')); });
    await webview.locator('.app-mobile-nav > .ts-liquid-pane').waitFor();
    await webviewNav.getByRole('button', { name: '玻璃' }).click();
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

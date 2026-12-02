// 通过正式构建产物检查 Vue / Tauri 共用前端。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const BASE = process.env.TESSERA_BASE || 'http://localhost:5173';
const APP = process.env.TESSERA_APP_URL || `${BASE}/apps/tessera/dist/`;

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 850 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.setDefaultTimeout(8000);
    await page.goto(APP);
    const choose = async (group, value) => {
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
    await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth);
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
    await material.selectOption('liquid-glass');
    await settings.getByRole('button', { name: '完成' }).click();
    await page.locator('header > .ts-liquid-pane').waitFor();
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
    await material.selectOption('solid');
    await settings.getByRole('button', { name: '完成' }).click();
    await page.locator('.ts-liquid-pane').first().waitFor({ state: 'detached' });
    assert.equal(await page.locator('.overview-glass').count(), 0);
    await page.goto(`${BASE}/demo/liquid.html#settings`);
    await settings.waitFor();
    assert.equal(await material.inputValue(), 'solid');
    await material.selectOption('liquid-glass');
    await page.goto(APP);
    await page.locator('.overview-glass .glass-preview-clear > .ts-liquid-pane[data-rim]').waitFor();
    assert.deepEqual(errors, []);
    console.log('✔ 应用导航、外观落点、输入与数值控件、浮层和材质设置通过');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

// Browser regression for the layout that consumes the Dynamic Type root size.
// A larger CSS root is a deterministic layout test, not an iOS system-setting test.
const playwright = require('playwright');
const assert = require('node:assert/strict');
const { appNavigation, chooseAppPage, navigationLabels } = require('./helpers/app-navigation.cjs');

const engine = process.env.TESSERA_BROWSER || 'chromium';
const BASE = process.env.TESSERA_BASE || 'http://localhost:5173';
const APP = process.env.TESSERA_APP_URL || `${BASE}/apps/tessera/dist/`;

async function noHorizontalOverflow(page, context) {
  const overflow = await page.evaluate(() => ({ width: innerWidth, content: document.documentElement.scrollWidth }));
  assert.ok(overflow.content <= overflow.width + 1, `${context}: page overflow ${JSON.stringify(overflow)}`);
}

async function textFits(locator, context) {
  assert.ok(await locator.count() > 0, `${context}: expected text-bearing controls`);
  const failures = await locator.evaluateAll((elements) => elements.flatMap((element) => {
    const bounds = element.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const clipped = [];
    let node;
    while ((node = walker.nextNode())) {
      if (!node.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const text of range.getClientRects()) {
        if (text.width && (text.left < bounds.left - 1 || text.right > bounds.right + 1 ||
          text.top < bounds.top - 1 || text.bottom > bounds.bottom + 1)) {
          clipped.push({ label: node.textContent.trim(), box: bounds.toJSON(), text: text.toJSON() });
        }
      }
    }
    return clipped;
  }));
  assert.deepEqual(failures, [], `${context}: clipped label`);
}

async function controlFixtures(browser, errors) {
  for (const shape of ['tile', 'round', 'flow']) {
    const page = await browser.newPage({ viewport: { width: 320, height: 900 } });
    page.setDefaultTimeout(8000);
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      const NativeResizeObserver = window.ResizeObserver;
      window.typeObserved = new Set();
      window.ResizeObserver = class extends NativeResizeObserver {
        targets = new Set();
        observe(target, options) {
          super.observe(target, options);
          if (target.matches('.ts-wheel-col, .ts-indexbar')) {
            this.targets.add(target); window.typeObserved.add(target);
          }
        }
        disconnect() {
          this.targets.forEach((target) => window.typeObserved.delete(target));
          this.targets.clear(); super.disconnect();
        }
      };
    });
    await page.goto(`${BASE}/tests/e2e/fixtures/dynamic-type.html`);
    await page.waitForFunction(() => window.fixtureReady);
    await page.evaluate((shape) => { document.documentElement.dataset.shape = shape; }, shape);
    const column = page.getByRole('listbox', { name: '数字', exact: true });
    await page.getByRole('textbox', { name: '验证码', exact: true }).fill('123456');
    await page.locator('#type-otp').evaluate((el) => Promise.all(
      el.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => {})),
    ));
    for (const size of [16, 48, 16]) {
      const context = `${engine}/${shape}/${size}px/control-fixture`;
      // Deliberately no resize event: the wheel must observe a live type change.
      await page.evaluate((size) => { document.documentElement.style.fontSize = `${size}px`; }, size);
      await page.waitForFunction((size) => {
        const col = document.querySelector('#type-wheel .ts-wheel-col');
        const selected = col.querySelector('[aria-selected="true"]');
        const box = col.getBoundingClientRect(), item = selected.getBoundingClientRect();
        return getComputedStyle(col).lineHeight === `${size * 36 / 16}px` &&
          selected.textContent === String(window.typeWheel.value[0]).padStart(2, '0') &&
          Math.abs((item.top + item.bottom - box.top - box.bottom) / 2) < 1;
      }, size);
      assert.equal(await page.evaluate(() => window.typeWheel.value[0]), 6, `${context}/selection survives reflow`);
      assert.equal(await page.getByRole('textbox', { name: '验证码', exact: true }).inputValue(), '123456');
      await textFits(page.locator('#type-wheel [aria-selected="true"], #type-otp .ts-otp-cell, #type-tabs > button, #type-tags .ts-tag'), context);
      const boxes = await page.evaluate(() => {
        const otp = document.querySelector('#type-otp'), input = otp.querySelector('input');
        const tag = document.querySelector('#type-tags > input');
        const step = getComputedStyle(document.querySelector('#type-steps .ts-step'), '::before');
        return {
          otpHeight: otp.querySelector('.ts-otp-cell').getBoundingClientRect().height,
          otpOverflow: otp.scrollWidth - otp.clientWidth,
          otpCoverWidth: Math.abs(input.getBoundingClientRect().width - otp.getBoundingClientRect().width),
          otpCoverHeight: Math.abs(input.getBoundingClientRect().height - otp.getBoundingClientRect().height),
          tagHeight: tag.clientHeight, tagLine: parseFloat(getComputedStyle(tag).lineHeight),
          tabHeight: document.querySelector('#type-tabs > button').getBoundingClientRect().height,
          stepWidth: parseFloat(step.width), stepHeight: parseFloat(step.height), stepFont: parseFloat(step.fontSize),
        };
      });
      assert.equal(boxes.otpHeight, size * 56 / 16);
      assert.ok(boxes.otpOverflow <= 1 && boxes.otpCoverWidth <= 1 && boxes.otpCoverHeight <= 1, `${context}/OTP cells and real input share the container`);
      assert.equal(boxes.tagHeight, size * 28 / 16);
      assert.ok(boxes.tagLine <= boxes.tagHeight);
      assert.equal(boxes.tabHeight, size * (shape === 'tile' ? 52 : 50) / 16);
      assert.ok(boxes.stepWidth >= boxes.stepFont && boxes.stepHeight >= boxes.stepFont);

      // Keyboard selection and pointer dragging still use the resized row height.
      await column.focus();
      await page.keyboard.press('ArrowDown');
      await page.waitForFunction(() => window.typeWheel.value[0] === 7);
      await page.keyboard.press('ArrowUp');
      await page.waitForFunction(() => window.typeWheel.value[0] === 6);
      await column.scrollIntoViewIfNeeded();
      const wheel = await column.boundingBox();
      const row = size * 36 / 16;
      const x = wheel.x + wheel.width / 2, y = wheel.y + wheel.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y - row, { steps: 6 });
      assert.equal(await column.locator('[aria-selected="true"]').textContent(), '07', `${context}/one-row drag follows pointer`);
      await page.mouse.up();
      // Keep the committed value predictable for the next scale, without changing
      // inertia thresholds or replacing the existing inertia regression.
      await page.evaluate(() => window.typeWheel.set(0, 6));
      await page.waitForFunction(() => window.typeWheel.value[0] === 6 &&
        Math.abs(parseFloat(document.querySelector('#type-wheel [aria-selected="true"]').style.transform.match(/translateY\(([-\d.]+)px/)[1])) < 0.1);

      const index = page.getByRole('navigation', { name: '索引', exact: true });
      await index.scrollIntoViewIfNeeded();
      await page.waitForFunction((large) => document.querySelector('.ts-indexbar').hasAttribute('data-scrollable') === large, size > 16);
      if (size > 16) await index.evaluate((el) => { el.scrollTop = el.scrollHeight; });
      await index.getByRole('button', { name: '跳到 F', exact: true }).click();
      await page.waitForFunction(() => document.querySelector('.ts-indexbar button[aria-current="true"]')?.textContent === 'F');
      await index.getByRole('button', { name: '跳到 A', exact: true }).focus();
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('.ts-indexbar button[aria-current="true"]')?.textContent === 'A');
      await textFits(index.locator('button'), `${context}/index labels`);
      await noHorizontalOverflow(page, context);
    }
    assert.equal(await page.evaluate(() => window.typeObserved.size), 2);
    await page.evaluate(() => { window.typeWheel = window.createTypeWheel(); });
    assert.equal(await page.evaluate(() => window.typeObserved.size), 2, 'rebuilding a wheel disconnects its previous columns');
    await page.evaluate(() => { window.typeWheel.destroy(); window.typeIndex.destroy(); });
    assert.equal(await page.evaluate(() => window.typeObserved.size), 0, 'controllers release resize observers');
    await page.close();
  }
  console.log(`✔ ${engine}: 9 control-fixture scenarios (wheel live reflow/keyboard/drag, OTP, tag input, generic tabs, step markers and scrolling index)`);
}

(async () => {
  assert.ok(['chromium', 'webkit'].includes(engine), 'TESSERA_BROWSER must be chromium or webkit');
  const browser = await playwright[engine].launch({
    ...(process.env.TESSERA_EXECUTABLE_PATH ? { executablePath: process.env.TESSERA_EXECUTABLE_PATH } : {}),
  });
  const errors = [];
  let scenarios = 0;
  try {
    for (const width of process.env.TESSERA_TYPE_FIXTURE_ONLY ? [] : [320, 768, 1200]) {
      for (const design of ['tessera', 'liquid', 'fusion']) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        page.setDefaultTimeout(8000);
        page.on('pageerror', (error) => errors.push(error.message));
        await page.addInitScript((design) => {
          localStorage.setItem('tesseraui-app-preferences', JSON.stringify({ design, theme: 'light', material: 'solid' }));
        }, design);
        await page.goto(APP);
        await page.locator('main.app-page').waitFor();
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await page.locator('html').getAttribute('data-design') || 'tessera', design);
        const choosePage = (id) => chooseAppPage(page, id);
        const nav = await appNavigation(page);
        assert.equal(nav.mobile, width < 640, `${engine}/${width}/${design}/responsive navigation`);
        assert.equal(nav.liquid, design === 'liquid');

        for (const size of [16, 32, 48]) {
          const context = `${engine}/${width}/${design}/${size}px`;
          await page.evaluate((size) => {
            document.documentElement.style.fontSize = `${size}px`;
            window.dispatchEvent(new Event('resize'));
          }, size);
          await page.waitForFunction((size) => getComputedStyle(document.body).fontSize === `${size}px`, size);
          await choosePage('overview');
          await noHorizontalOverflow(page, `${context}/overview`);
          if (design === 'fusion') await page.locator('.fusion-showcase').waitFor();
          else assert.equal(await page.locator('.grid > .card').count(), 3, `${context}/overview retains all three styles`);
          await textFits(page.locator('.app-bar > .ts-button, .app-bar > .lg-button, .card .ts-tag, .card .ts-button, .card .lg-button, .fusion-showcase button, .fusion-showcase .ts-tag'), context);
          await textFits(await navigationLabels(page), `${context}/navigation`);
          await textFits(page.locator('.app-controls .ts-segmented > label, .app-controls .lg-tab-labels > [role="radio"]'), `${context}/appearance shortcuts`);

          await choosePage('tessera');
          const input = page.getByLabel('名称', { exact: true });
          await input.fill('动态字体保留输入');
          assert.equal(await input.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)), size * 14 / 16, `${context}/Tessera input scales`);
          await noHorizontalOverflow(page, `${context}/Tessera gallery`);
          await textFits(page.locator('.card .ts-button, .card .ts-segmented label'), `${context}/Tessera controls`);

          await choosePage('liquid');
          const button = page.getByRole('button', { name: '继续', exact: true });
          assert.equal(await button.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)), size * 14 / 16, `${context}/LiquidUI button scales`);
          const liquidInput = page.getByLabel('名称', { exact: true });
          const inputSize = await liquidInput.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
          assert.ok(inputSize >= size * 14 / 16, `${context}/LiquidUI input scales`);
          await noHorizontalOverflow(page, `${context}/LiquidUI gallery`);
          await textFits(page.locator('.card .lg-button, .card .lg-tab, .card .lg-toolbar-item'), `${context}/LiquidUI controls`);
          await page.getByRole('button', { name: '打开对话框', exact: true }).click();
          const dialog = page.getByRole('dialog', { name: '删除文件？' });
          await dialog.waitFor();
          assert.equal(await dialog.locator('.lg-dialog-title').evaluate((el) => parseFloat(getComputedStyle(el).fontSize)), size * 13 / 16);
          await textFits(dialog.locator('.lg-button'), `${context}/dialog`);
          await dialog.getByRole('button', { name: '取消', exact: true }).click();
          await dialog.waitFor({ state: 'hidden' });

          await page.getByRole('button', { name: '设置', exact: true }).click();
          const settings = page.getByRole('dialog', { name: '设置', exact: true });
          const measure = await settings.evaluate((el) => ({ width: el.scrollWidth, visible: el.clientWidth, height: el.getBoundingClientRect().height }));
          assert.ok(measure.width <= measure.visible + 1, `${context}/settings horizontal overflow ${JSON.stringify(measure)}`);
          assert.ok(measure.height <= 900, `${context}/settings fits viewport`);
          await settings.getByRole('button', { name: '完成', exact: true }).click();
          await settings.waitFor({ state: 'hidden' });
          await choosePage('tessera');
          assert.equal(await input.inputValue(), '动态字体保留输入', `${context}/input retained through reflow`);
          scenarios++;
        }
        // Returning to the default root also restores the original type scale.
        await page.evaluate(() => { document.documentElement.style.removeProperty('font-size'); });
        assert.equal(await page.locator('body').evaluate((el) => getComputedStyle(el).fontSize), '16px');
        await page.close();
      }
    }
    await controlFixtures(browser, errors);
    assert.deepEqual(errors, []);
    console.log(`✔ ${engine}: ${scenarios} dynamic-type layout scenarios (three designs, 320/768/1200px, 100/200/300%)`);
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });

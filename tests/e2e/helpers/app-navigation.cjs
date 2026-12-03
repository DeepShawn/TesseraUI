// The application uses native Tessera radios/buttons and LiquidUI's real
// SegmentedControl/TabBar. Exercise each library's accessible control rather
// than assuming the two component trees have the same labels or wrappers.
const assert = require('node:assert/strict');

const pages = {
  overview: { desktop: '概览', mobile: '概览' },
  tessera: { desktop: 'Tessera 组件', mobile: '组件' },
  liquid: { desktop: 'LiquidUI 组件', mobile: '玻璃' },
  about: { desktop: '关于', mobile: '关于' },
};
const controls = {
  风格: { tessera: 'TesseraUI', liquid: 'LiquidUI', fusion: '结合版' },
  外观: { tile: '拼贴', round: '圆融', flow: '流韵' },
  主题: { system: '跟随系统', light: '浅色', dark: '深色' },
};

async function appNavigation(page) {
  const liquid = await page.locator('html').getAttribute('data-design') === 'liquid';
  const mobile = await page.getByRole('navigation', { name: '页面', exact: true }).isVisible();
  // LiquidUI temporarily clones a held control to draw its lens. Those copies
  // are inert/aria-hidden and deliberately excluded from the accessible tree.
  const root = mobile ? page.getByRole(liquid ? 'tablist' : 'navigation', { name: '页面', exact: true }) :
    page.getByRole('radiogroup', { name: '页面', exact: true });
  const role = mobile ? (liquid ? 'tab' : 'button') : 'radio';
  const items = root.getByRole(role);
  assert.equal(await items.count(), 4, `${liquid ? 'LiquidUI' : 'Tessera'}/${mobile ? 'mobile' : 'desktop'} navigation exposes four ${role}s`);
  if (liquid) {
    assert.equal(await root.getAttribute('role'), mobile ? 'tablist' : 'radiogroup');
    assert.match(await root.getAttribute('class'), mobile ? /\blg-tab-bar\b/ : /\blg-segmented\b/);
  }
  return { root, items, mobile, liquid, role };
}

async function chooseAppPage(page, value) {
  assert.ok(pages[value], `unknown app page ${value}`);
  const nav = await appNavigation(page);
  const name = pages[value][nav.mobile ? 'mobile' : 'desktop'];
  const item = nav.root.getByRole(nav.role, { name, exact: true });
  // Tessera's native input is visually hidden inside its clickable label.
  if (!nav.mobile && !nav.liquid) await item.locator('..').click();
  else await item.click();
  if (nav.mobile) {
    assert.equal(await item.getAttribute(nav.liquid ? 'aria-selected' : 'aria-current'), nav.liquid ? 'true' : 'page');
  } else assert.ok(await item.isChecked(), `${name} is the selected page`);
  return nav.root;
}

async function chooseAppControl(page, group, value) {
  if (group === '页面') return chooseAppPage(page, value);
  const name = controls[group]?.[value];
  assert.ok(name, `unknown app control ${group}/${value}`);
  // LiquidGallery also contains a radio group named 外观.
  const root = page.locator('.app-controls').getByRole('radiogroup', { name: group, exact: true });
  const item = root.getByRole('radio', { name, exact: true });
  if (await item.evaluate((el) => el.tagName === 'INPUT')) await item.locator('..').click();
  else await item.click();
  // The style change can replace the complete control tree, so re-resolve the
  // accessible locator instead of keeping an ElementHandle to the old input.
  assert.ok(await root.getByRole('radio', { name, exact: true }).isChecked(), `${group}/${name} is selected`);
  return root;
}

async function navigationLabels(page) {
  const nav = await appNavigation(page);
  return !nav.mobile && !nav.liquid ? nav.root.locator('label') : nav.items;
}

async function alignedAppControl(page, group) {
  const selector = group === '页面' ? '.app-bar > .app-desktop-nav' : `.app-controls [aria-label="${group}"]`;
  await page.waitForFunction((selector) => {
    const root = document.querySelector(selector);
    if (!root) return false;
    const liquid = root.classList.contains('lg-segmented');
    const chosen = liquid ? root.querySelector('[role="radio"][aria-checked="true"]') : root.querySelector('input:checked')?.closest('label');
    const indicator = root.querySelector(liquid ? '.lg-segmented-thumb' : '.ts-segmented-indicator');
    if (!chosen || !indicator) return false;
    const a = chosen.getBoundingClientRect(), b = indicator.getBoundingClientRect();
    const inset = liquid ? parseFloat(getComputedStyle(root).getPropertyValue('--lg-thumb-inset')) || 0 : 0;
    return a.width > 0 && Math.abs(a.left + a.width / 2 - b.left - b.width / 2) < 1 &&
      Math.abs(a.width - inset * 2 - b.width) < 1;
  }, selector, { timeout: 5000 });
}

module.exports = { appNavigation, chooseAppPage, chooseAppControl, navigationLabels, alignedAppControl };

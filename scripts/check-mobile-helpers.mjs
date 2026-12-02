// Page helpers for scripts/check-mobile.mjs: frame wait, old-Safari emulation,
// full-page scroll measurement, browser context setup and the archive video dialog.

export const frames = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

// Safari before 16 has no `overflow: clip`: it ignores the declaration and any
// @supports (overflow: clip) block. Strip both, then measure the real page.
export function emulateOldSafari() {
  const walk = list => {
    for (let i = list.cssRules.length - 1; i >= 0; i--) {
      const rule = list.cssRules[i];
      if (rule instanceof CSSSupportsRule && /overflow[^)]*clip/.test(rule.conditionText)) { list.deleteRule(i); continue; }
      if (rule.cssRules) walk(rule);
      if (rule.style) for (const prop of ['overflow', 'overflow-x', 'overflow-y']) if (rule.style.getPropertyValue(prop).includes('clip')) rule.style.removeProperty(prop);
    }
  };
  for (const sheet of document.styleSheets) { try { walk(sheet); } catch { /* cross-origin sheet */ } }
}

// Walk the page so scroll-revealed content lays out, keeping the widest scrollWidth.
export async function widestScroll(page) {
  return page.evaluate(async () => {
    let widest = 0;
    for (let y = 0; y <= document.documentElement.scrollHeight; y += innerHeight * .7) {
      scrollTo(0, y);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      widest = Math.max(widest, document.documentElement.scrollWidth);
    }
    scrollTo(0, 0);
    return { widest, viewport: document.documentElement.clientWidth };
  });
}

export async function newPage(browser, profile, options = {}) {
  const context = await browser.newContext({ viewport: { width: profile.width, height: profile.height }, hasTouch: profile.width < 600, ...options });
  // Never send real analytics from a test run.
  await context.route(/gc\.zgo\.at|goatcounter\.com/, route => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
  page.on('console', message => message.type() === 'error' && errors.push(`console: ${message.text().split('\n')[0]}`));
  return { context, page, errors };
}

export async function openArchiveVideo(page) {
  await page.locator('.deck').scrollIntoViewIfNeeded();
  const next = page.getByRole('button', { name: 'Next edition', exact: true });
  while (!/Open Canvas/.test(await page.locator('.edition-card.front').innerText())) await next.click();
  const watch = page.getByRole('button', { name: /^Watch Open Canvas/ });
  await watch.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Open Canvas' });
  await dialog.waitFor();
  return { watch, dialog };
}

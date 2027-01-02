import { existsSync, readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const envPasscode = existsSync('.env')
  ? readFileSync('.env', 'utf8').match(/^BTTH_POST_KEY=(.+)$/m)?.[1]?.trim()
  : undefined;
const passcode = process.env.BTTH_POST_KEY || envPasscode || 'ci-test-key';

const fusion = '/posts/macos-install-win11-vmware-fusion-26h2/';
const comparison = '/posts/macos-win11-vm-comparison-guide/';
test('镜像链接和复制内容一致，商业版教程只用官方入口', async ({ page }) => {
  await page.goto(fusion);
  const nas = page.locator('a[href*="share.cgi"]');
  const href = await nas.getAttribute('href');
  expect(href).toMatch(/^https:\/\//);
  await expect(page.locator('[data-copy-value*="share.cgi"]')).toHaveAttribute('data-copy-value', href!);
  await expect(page.locator('[data-copy-value*="support.broadcom.com"]')).toHaveCount(1);
  await page.goto('/posts/macos-install-win11-parallels-desktop/');
  await expect(page.locator('[href*="share.cgi"]')).toHaveCount(0);
});

test('滚动保存章节，首页续读，移动目录和前后导航同步', async ({ page }) => {
  await page.goto(fusion);
  await expect(page.locator('#assistant, [data-step], #reset-steps')).toHaveCount(0);
  const headings = page.locator('.article-prose h2[id]');
  const active = page.locator('#sections [aria-current=location]');
  const nav = page.locator('#mobile-tools [data-adjacent]');
  const first = await headings.nth(1).getAttribute('id');
  const second = await headings.nth(2).getAttribute('id');
  await headings.nth(1).evaluate(h => h.scrollIntoView());
  await expect(active).toHaveAttribute('data-toc-link', first!);
  await nav.getByText('下一步').tap();
  await expect(active).toHaveAttribute('data-toc-link', second!);
  await nav.getByText('上一步').tap();
  await expect(active).toHaveAttribute('data-toc-link', first!);
  await headings.nth(2).evaluate(h => h.scrollIntoView());
  await expect(active).toHaveAttribute('data-toc-link', second!);
  await page.goto('/');
  await page.locator('#recent-guide').tap();
  await expect(active).toHaveAttribute('data-toc-link', second!);
  await page.locator('#open-sections').tap();
  await expect(active).toBeInViewport();
  await page.keyboard.press('Escape');
  await page.goto(fusion + '#' + first);
  await expect(active).toHaveAttribute('data-toc-link', first!);
  await expect(page.locator('#resume-section')).toHaveCount(0);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(nav.getByText('下一步')).toHaveAttribute('aria-disabled', 'true');
  await page.goto('/');
  await expect(page.locator('#recent-guide')).toBeHidden();
});

test('桌面目录高亮和边界，禁用存储仍可导航', async ({ page }) => {
  await page.setViewportSize({width: 1366, height: 720});
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new Error('disabled'); },
  }));
  await page.goto(fusion);
  const nav = page.locator('aside [data-adjacent]');
  await page.locator('#desktop-toc a').first().click();
  await expect(nav.getByText('上一步')).toHaveAttribute('aria-disabled', 'true');
  await nav.getByText('下一步').click();
  await expect(page.locator('#desktop-toc a').nth(1)).toHaveAttribute('aria-current', 'location');
  await page.locator('.article-prose h2[id]').last().evaluate(h => h.scrollIntoView());
  await expect(page.locator('#desktop-toc a').last()).toBeInViewport();
  await expect(nav.getByText('下一步')).not.toHaveAttribute('href');
});

test('排查搜索、分类和跳转', async ({ page }) => {
  await page.goto('/troubleshooting/');
  expect(await page.locator('[data-issue]').count()).toBeGreaterThanOrEqual(12);
  await page.getByRole('button', { name: 'UTM' }).tap();
  await page.locator('#query').fill('shell');
  await expect(page.locator('[data-issue]:visible')).toHaveCount(1);
  await page.locator('[data-issue]:visible a').tap();
  await expect(page).toHaveURL(/\/posts\/macos-install-win11-utm\/#/);
  await expect(page.locator(':target')).toHaveAttribute('id', 'step-步骤-04');
  await expect(page.locator(':target')).toBeInViewport();
});

test('章节和整篇分享保持独立，文末仍能回顶部', async ({ page }) => {
  await page.goto(fusion + '?utm_source=test');
  await page.evaluate(() => { window.__btthCopyText = async value => { document.body.dataset.copied = value; return true; }; });
  const canonical = await page.locator('link[rel=canonical]').getAttribute('href');
  await page.locator('#mobile-toc summary').tap();
  await page.locator('#mobile-toc a').nth(2).tap();
  const anchor = new URL(page.url()).hash;
  expect(anchor).toBeTruthy();
  await page.locator('.section-copy').nth(2).tap();
  await expect(page.locator('body')).toHaveAttribute('data-copied', canonical + anchor);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.locator('#mobile-top').tap();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.locator('.js-share-btn').first().tap();
  await expect(page.locator('body')).toHaveAttribute('data-copied', canonical!);
});

for (const width of [320, 390, 1366]) {
  test('表格适应视口 ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const url of [comparison, '/posts/macos-install-win11-parallels-desktop/']) {
      await page.goto(url);
      const table = page.locator('table.comparison').first();
      await expect(table.locator('td').nth(1)).toHaveCSS('display', width < 768 ? 'block' : 'table-cell');
      expect(await table.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}

test('标签筛选与回退', async ({ page }) => {
  await page.goto(fusion);
  await page.locator('a', { hasText: '#VMware Fusion 26H2' }).tap();
  await expect(page.locator('[data-tags]:visible')).toHaveCount(1);
  await page.locator('a[data-tag=""]').tap();
  await expect(page.locator('[data-tags]:visible')).toHaveCount(await page.locator('[data-tags]').count());
  await page.goBack();
  await expect(page.locator('[data-tags]:visible')).toHaveCount(1);
});

test('受保护专辑全站隐身，错误口令拦截，一次解锁整本 8 篇连读与图文复制正常', async ({ page }) => {
  // 1. 首页展示公开新专辑 ai-agent-guide，但完全不暴露受保护专辑 network-guide
  await page.goto('/');
  await expect(page.locator('a[href*="ai-agent-guide"]').first()).toBeVisible();
  await expect(page.locator('a[href*="network-guide"]')).toHaveCount(0);
  await expect(page.locator('a[href*="network-00-"]')).toHaveCount(0);
  await expect(page.locator('a[href*="network-01-"]')).toHaveCount(0);
  await page.goto('/series/');
  await expect(page.locator('a[href*="ai-agent-guide"]').first()).toBeVisible();
  await expect(page.locator('a[href*="network-guide"]')).toHaveCount(0);

  // 2. 直链打开受保护专辑页：默认锁定、noindex、未解密前不可见 8 篇目录
  await page.goto('/series/network-guide/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await expect(page.locator('#unlock-gate')).toBeVisible();
  await expect(page.locator('#protected-series-content')).toBeHidden();

  // 3. 输入错误口令拦截
  await page.locator('#unlock-passcode').fill('wrong-key');
  await page.locator('#unlock-submit').click();
  await expect(page.locator('#unlock-error')).toBeVisible();
  await expect(page.locator('#protected-series-content')).toBeHidden();

  // 4. 输入正确口令成功解锁整本 8 篇目录
  await page.locator('#unlock-passcode').fill(passcode);
  await page.locator('#unlock-submit').click();
  await expect(page.locator('#unlock-gate')).toBeHidden();
  await expect(page.locator('#protected-series-content')).toBeVisible();
  await expect(page.locator('#series-title')).toContainText('跨平台科学上网与网络环境实战');
  await expect(page.locator('#series-post-list li')).toHaveCount(8);

  // 5. 点击第 01 篇（总览与全链路逻辑架构）：同标签页免重复输口令自动解锁，配图存在
  await page.locator('#series-post-list a').first().click();
  await expect(page).toHaveURL(/\/posts\/network-00-overview-architecture\//);
  await expect(page.locator('#unlock-gate')).toBeHidden();
  await expect(page.locator('#protected-prose')).toBeVisible();
  await expect(page.locator('#article-title')).toContainText('总览');
  await expect(page.locator('#protected-album-toc li')).toHaveCount(8);
  await expect(page.locator('#protected-prose img').first()).toBeVisible();

  // 6. 点击文末「下一篇 →」进入第 02 篇（选型指南），验证引流链接复制准确
  await page.locator('#protected-album-nav a', { hasText: '下一篇' }).click();
  await expect(page).toHaveURL(/\/posts\/network-01-vps-service-selection\//);
  await expect(page.locator('#unlock-gate')).toBeHidden();
  await expect(page.locator('#article-title')).toContainText('选购托管代理与 VPS 服务指南');
  await expect(page.locator('#article-title')).not.toContainText('Just My Socks');

  await page.evaluate(() => {
    window.__btthCopyText = async value => { document.body.dataset.copied = value; return true; };
  });
  await page.locator('[data-copy-value*="justmysocks.net"]').click();
  await expect(page.locator('body')).toHaveAttribute('data-copied', 'https://justmysocks.net/members/aff.php?aff=40982');

  // 7. 下一篇为第 03 篇（自建 VPS + AI 自动配置，含 3 张配图）
  await page.locator('#protected-album-nav a', { hasText: '下一篇' }).click();
  await expect(page).toHaveURL(/\/posts\/network-02-self-hosted-vps\//);
  await expect(page.locator('#unlock-gate')).toBeHidden();
  await expect(page.locator('#article-title')).toContainText('3x-ui');
  await expect(page.locator('#protected-prose img')).toHaveCount(3);

  // 8. 下一篇为第 04 篇（OpenWrt 软路由紧跟在自建 VPS 之后，含 5 张配图），点击锁定恢复锁定态
  await page.locator('#protected-album-nav a', { hasText: '下一篇' }).click();
  await expect(page).toHaveURL(/\/posts\/network-05-router-openwrt\//);
  await expect(page.locator('#unlock-gate')).toBeHidden();
  await expect(page.locator('#article-title')).toContainText('PassWall');
  await expect(page.locator('#protected-prose img')).toHaveCount(5);

  await page.locator('#relock-btn').click();
  await expect(page.locator('#unlock-gate')).toBeVisible();
  await expect(page.locator('#protected-prose')).toBeHidden();
});

import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.INN_PLAYWRIGHT_MODULE
  ? pathToFileURL(process.env.INN_PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ executablePath: process.env.INN_BROWSER });
const base = process.env.INN_URL ?? 'http://127.0.0.1:5173/';
const checks = new URL('./checks/', import.meta.url);
const errors = [];
const button = (page, name) => page.getByRole('button', { name, exact: true });
const heading = (page, name) => page.getByRole('heading', { name, exact: true });
const link = (page, name) => page.getByRole('link', { name, exact: true }).first();
const shot = (page, name) => page.screenshot({ path: fileURLToPath(new URL(name, checks)), fullPage: true });

async function openPage(viewport) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  await heading(page, '拾灯客栈').waitFor();
  return page;
}

try {
  await mkdir(checks, { recursive: true });
  const page = await openPage({ width: 1440, height: 900 });
  assert.equal(await page.locator('link[rel="manifest"]').count(), 1);
  assert.match(await page.locator('link[rel="manifest"]').getAttribute('href'), /manifest\.webmanifest$/);
  await shot(page, 'gate-desktop.png');
  assert.equal(await page.getByRole('navigation').count(), 0);
  await page.getByLabel('记录今日的幸福，放飞灯笼可以打开客栈大门').fill('窗外的晚霞很好看');
  await button(page, '放飞灯笼').click();
  await heading(page, '客栈大厅').waitFor();
  await shot(page, 'hall-desktop.png');
  await button(page, '收起导航').click();
  assert.equal(await page.getByRole('navigation').count(), 0);
  await button(page, '展开导航').click();

  await link(page, '账簿').click();
  await page.getByText('窗外的晚霞很好看').waitFor();
  await button(page, '能量支出').click();
  await page.getByLabel('哪件事需要花力气？').fill('发出一次邀请');
  await button(page, '记支出').click();
  await page.getByText('发出一次邀请').waitFor();
  await page.reload();
  await button(page, '能量支出').click();
  await page.getByText('发出一次邀请').waitFor();
  await button(page, '晚间复盘与收藏').click();
  await button(page, '写一句复盘').click();
  await page.getByLabel('哪一步值得留下？').fill('先写一句，比想完整段更容易。');
  await button(page, '保存感想').click();
  await page.getByText('先写一句，比想完整段更容易。').waitFor();

  await link(page, '宝匣').click();
  for (const text of ['灯笼工坊', '邀请朋友来写新年心愿']) {
    await page.getByLabel('放进一张纸条').fill(text);
    await button(page, '收进宝匣').click();
    await page.getByText(text, { exact: true }).waitFor();
  }
  await page.locator('.paper').first().dragTo(page.locator('.paper').last());
  await page.locator('.paper').first().getByText('灯笼工坊').waitFor();
  await page.getByLabel('选中纸条 1').check();
  await page.getByLabel('选中纸条 2').check();
  await button(page, '拼接选中 · 2').click();
  await page.getByLabel('把这些点子接在一起').fill('新年点灯工作坊');
  await button(page, '保存为新纸条').click();
  await page.getByText('新年点灯工作坊', { exact: true }).waitFor();
  await page.locator('.paper').filter({ hasText: '新年点灯工作坊' }).getByRole('button', { name: '打开纸条' }).click();
  await page.getByLabel('续写这张纸条').fill('再准备一叠洒金纸');
  await button(page, '添加续写').click();
  await page.getByText('再准备一叠洒金纸').waitFor();
  await button(page, '关闭').click();
  await page.getByLabel('搜索灵感').fill('洒金纸');
  assert.equal(await page.locator('.paper').count(), 1);
  const ideaDownload = page.waitForEvent('download');
  await button(page, '导出灵感').click();
  assert.match(await readFile(await (await ideaDownload).path(), 'utf8'), /洒金纸/);

  await link(page, '擂台').click();
  await button(page, '已开口').click();
  await page.getByLabel('开口结果').selectOption('rejected');
  await button(page, '1 次 领取').click();
  await button(page, '1 次 已领取').waitFor();
  await button(page, '新建挑战').click();
  await page.getByLabel('挑战名称').fill('每天微笑一下');
  await button(page, '保存挑战').click();
  await button(page, '记今天一次').click();
  await button(page, '今天已打卡').waitFor();

  await link(page, '上舞台').click();
  await page.getByLabel('如果愿景正在发生，你会看到什么？').fill('窗边有一张桌，我和朋友一起做灯笼。');
  await page.getByLabel('下次我愿意先试哪一步？（可选）').fill('找一张纸');
  await button(page, '保存这次登台').click();
  await button(page, '再讲一遍').click();
  assert.match(await page.getByLabel('如果愿景正在发生，你会看到什么？').inputValue(), /一起做灯笼/);
  const storyDownload = page.waitForEvent('download');
  await button(page, '导出生图提示').click();
  assert.match(await readFile(await (await storyDownload).path(), 'utf8'), /找一张纸/);
  await page.route('**/api/inn/ai', async route => {
    const { task } = route.request().postDataJSON();
    await route.fulfill({ json: { text: task === 'storyboard' ? '第一格：客栈窗边。' : '我听见你想把灯笼带给朋友。' } });
  });
  await button(page, '生成漫画分镜').click();
  await button(page, '交给说书人').click();
  await page.getByText('第一格：客栈窗边。').waitFor();
  await button(page, '关闭').click();
  await link(page, '回大厅').click();
  const portrait = button(page, '和老板娘说话');
  assert.ok(await portrait.locator('img').evaluate(image => image.complete && image.naturalWidth > 0));
  await portrait.click();
  await page.getByLabel('说一句').fill('我想把灯笼带给朋友。');
  await button(page, '发送').click();
  await page.getByText('我听见你想把灯笼带给朋友。').waitFor();
  await button(page, '关闭').click();
  await button(page, '布置大厅').click();
  await page.getByLabel('最近的灵感').check();
  await button(page, '保存布置').click();
  await page.getByText('最近的灵感', { exact: true }).waitFor();

  await button(page, '存档').click();
  const exportReady = page.waitForEvent('download');
  await button(page, '导出存档').click();
  const backup = await readFile(await (await exportReady).path());
  const mobile = await openPage({ width: 390, height: 844 });
  await shot(mobile, 'gate-mobile.png');
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 390);
  await link(mobile, '今夜先坐坐').click();
  await heading(mobile, '客栈大厅').waitFor();
  await shot(mobile, 'hall-mobile.png');
  await button(mobile, '存档').click();
  await mobile.locator('input[type=file]').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: backup });
  await button(mobile, '确认覆盖').click();
  await mobile.getByText('最近的灵感', { exact: true }).waitFor();
  await link(mobile, '擂台').click();
  await button(mobile, '1 次 已领取').waitFor();
  await button(mobile, '今天已打卡').waitFor();
  assert.deepEqual(errors, []);
  console.log('通过：放灯入账、支出与复盘、导航折叠、拖拽与拼接、续写与导出、拒绝宝箱、自定义打卡、登台与模拟 AI、大厅布置、移动端及备份。');
} finally {
  await browser.close();
}

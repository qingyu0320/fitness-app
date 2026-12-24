// 冒烟测试：用系统 Edge 走一遍核心流程并截图
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const BASE = process.argv[2] ?? 'http://localhost:5173'
const OUT = 'scripts/screenshots'
mkdirSync(OUT, { recursive: true })

const errors = []
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text())
})
page.on('pageerror', (err) => errors.push(String(err)))
// 确认/提示对话框自动接受（导出导入流程需要）
page.on('dialog', (d) => d.accept())

try {
  // 1. 今日页
  await page.goto(BASE)
  await page.waitForSelector('text=自由训练')
  await page.waitForTimeout(450), await page.screenshot({ path: `${OUT}/1-today.png` })

  // 2. 从计划开始训练
  await page.locator('button:has-text("开始")').first().click()
  await page.waitForSelector('text=结束并保存训练')
  await page.waitForTimeout(450), await page.screenshot({ path: `${OUT}/2-workout.png` })

  // 2.4 组编号从 1 开始（计划无热身组时）
  const firstNo = (await page.locator('.set-no').first().textContent()).trim()
  if (firstNo !== '1') throw new Error('组编号应从1开始，实际: ' + firstNo)

  // 2.5 数字输入可清空可覆盖（回归测试：不能被 0 卡住）
  const weightInput = page.locator('.set-grid input').first()
  await weightInput.fill('')
  if ((await weightInput.inputValue()) !== '') throw new Error('重量输入框无法清空')
  await weightInput.fill('42.5')
  if ((await weightInput.inputValue()) !== '42.5') throw new Error('重量输入框无法覆盖输入')

  // 2.6 热身组标记可切换：标记后编号变"热"，取消后恢复
  const warmBtn = page.locator('.warmup-btn').first()
  await warmBtn.click()
  if ((await page.locator('.set-no').first().textContent()).trim() !== '热') throw new Error('热身组编号应显示"热"')
  await warmBtn.click()
  if ((await page.locator('.set-no').first().textContent()).trim() !== '1') throw new Error('取消热身后编号应恢复为1')

  // 2.7 动作选择器：搜索筛选可用
  await page.locator('button:has-text("添加动作")').click()
  await page.waitForSelector('.picker-search')
  await page.locator('.picker-search').fill('卧推')
  const pickCount = await page.locator('.picker-item').count()
  if (pickCount === 0 || pickCount > 10) throw new Error('动作搜索筛选异常: ' + pickCount)
  await page.locator('.card button:has-text("取消")').click()

  // 2.8 整体热身卡片：开始 → 结束（置灰、变"继续"）→ 继续恢复计时（保持运行）
  await page.locator('.warmup-start').click()
  await page.waitForTimeout(1200)
  await page.locator('.warmup-end').click()
  await page.waitForSelector('.warmup-continue')
  if (await page.locator('.warmup-timer').evaluate((el) => el.classList.contains('running')))
    throw new Error('结束后计时应置灰')
  if ((await page.locator('text=热身用时').count()) > 0) throw new Error('不应显示"热身用时"文案')
  await page.locator('.warmup-continue').click()
  await page.waitForSelector('.warmup-end')

  // 3. 完成第一个正式组 → 组间休息 + PR 提示 + 热身环节自动结束
  await page.locator('.check-btn').nth(1).click()
  await page.waitForSelector('.rest-bar')
  await page.waitForSelector('text=新纪录')
  await page.waitForSelector('.warmup-continue')
  await page.waitForTimeout(450), await page.screenshot({ path: `${OUT}/3-rest-timer.png` })

  // 3.5 删除组：行数减少
  const delBefore = await page.locator('.del-btn').count()
  await page.locator('.del-btn').first().click()
  if ((await page.locator('.del-btn').count()) !== delBefore - 1) throw new Error('删除组失败')

  // 4. 结束并保存训练（同时应清除组间休息倒计时）
  await page.locator('button:has-text("结束并保存训练")').click()
  await page.waitForSelector('text=训练已保存')
  if ((await page.locator('.rest-bar').count()) > 0) throw new Error('结束后应清除休息倒计时')
  await page.waitForTimeout(450), await page.screenshot({ path: `${OUT}/4-saved.png` })

  // 4.5 补记训练入口
  await page.locator('button:has-text("补记训练")').click()
  await page.waitForSelector('input[type="date"]')
  await page.locator('button:has-text("取消")').click()

  // 5. 训练记录页（日历形式）
  await page.locator('.tab-item:has-text("记录")').click()
  await page.waitForSelector('text=训练日历')
  await page.locator('.day-cell.has-session').first().click()
  await page.waitForSelector('text=训练详情')
  await page.waitForTimeout(450), await page.screenshot({ path: `${OUT}/5-history.png` })
  if ((await page.locator('text=未完成组').count()) > 0) throw new Error('未完成组不应被记录')

  // 5b. 复制历史训练到今天 → 进入训练页 → 放弃
  await page.locator('button:has-text("复制到今天")').click()
  await page.waitForSelector('text=结束并保存训练')
  await page.waitForTimeout(450), await page.screenshot({ path: `${OUT}/5b-copied.png` })
  await page.locator('button:has-text("放弃训练")').click()
  await page.waitForSelector('text=自由训练')

  // 5c. 安排计划到今天 → 今日页展示"今日安排" → 开始 → 放弃
  await page.locator('.tab-item:has-text("记录")').click()
  await page.waitForSelector('text=训练日历')
  await page.locator('.day-cell.has-session').first().click()
  await page.waitForSelector('text=训练详情')
  await page.locator('button:has-text("安排到日期")').click()
  const now = new Date()
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  await page.locator('input[type="date"]').fill(todayStr)
  await page.locator('.btn-schedule-ok').click()
  await page.waitForSelector('.day-tag.scheduled')
  await page.locator('.tab-item:has-text("今日")').click()
  await page.waitForSelector('text=今日安排')
  await page.locator('.today-schedule button:has-text("开始")').click()
  await page.waitForSelector('text=结束并保存训练')
  await page.waitForTimeout(450), await page.screenshot({ path: `${OUT}/5c-scheduled.png` })
  await page.locator('button:has-text("放弃训练")').click()
  await page.waitForSelector('text=自由训练')

  // 6. 统计页（图表）
  await page.locator('.tab-item:has-text("统计")').click()
  await page.waitForSelector('text=每周训练容量')
  await page.waitForTimeout(600) // 等图表动画稳定
  await page.waitForTimeout(450), await page.screenshot({ path: `${OUT}/6-stats.png` })

  // 7. 计划页（动作库两级浏览：肌群 → 具体动作）
  await page.locator('.tab-item:has-text("计划")').click()
  await page.waitForSelector('text=动作库')
  await page.waitForSelector('text=数据管理')
  await page.waitForTimeout(450), await page.screenshot({ path: `${OUT}/7-plans.png` })
  await page.locator('.library-group-row').first().click()
  await page.waitForSelector('text=杠铃卧推')
  await page.waitForTimeout(450), await page.screenshot({ path: `${OUT}/7b-plans-group.png` })

  // 7d. 计划卡片：点击查看模式（名字不可编辑），点编辑才出现输入框
  await page.locator('.plan-card-clickable').first().click()
  await page.waitForSelector('.plan-view')
  if ((await page.locator('.plan-name-input').count()) > 0) throw new Error('查看模式不应出现名字输入框')
  await page.locator('.plan-card-clickable').first().locator('button:has-text("编辑")').click()
  await page.waitForSelector('.plan-name-input')
  await page.waitForTimeout(450), await page.screenshot({ path: `${OUT}/7c-plan-edit.png` })

  // 添加动作到此计划：搜索选择可用
  const rowsBefore = await page.locator('.plan-exercise-row').count()
  await page.locator('button:has-text("添加动作到此计划")').click()
  await page.waitForSelector('.picker-search')
  await page.locator('.picker-search').fill('深蹲')
  if ((await page.locator('.picker-item').count()) === 0) throw new Error('计划动作搜索无结果')
  await page.locator('.picker-item').first().click()
  if ((await page.locator('.plan-exercise-row').count()) !== rowsBefore + 1) throw new Error('动作未添加到计划')

  await page.locator('button:has-text("完成")').click()

  // 7c. 导出数据 → 导入数据（往返验证）
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('button:has-text("导出数据")').click(),
  ])
  const backupPath = `${OUT}/backup.json`
  await download.saveAs(backupPath)
  await page.locator('input[type="file"]').setInputFiles(backupPath)
  await page.waitForSelector('text=导入成功')

  // 8. 暗色模式下的统计页
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.locator('.tab-item:has-text("统计")').click()
  await page.waitForSelector('text=每周训练容量')
  await page.waitForTimeout(600)
  await page.waitForTimeout(450), await page.screenshot({ path: `${OUT}/8-stats-dark.png` })
  await page.emulateMedia({ colorScheme: 'light' })

  console.log('console errors:', errors.length ? errors : 'none')
  if (errors.length) throw new Error('console errors found')
  console.log('SMOKE OK')
} catch (e) {
  await page.waitForTimeout(450), await page.screenshot({ path: `${OUT}/fail.png` }).catch(() => {})
  console.error('SMOKE FAILED:', e.message)
  console.error('console errors so far:', errors)
  process.exitCode = 1
} finally {
  await browser.close()
}

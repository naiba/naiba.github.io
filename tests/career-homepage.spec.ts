import { expect, test } from '@playwright/test'

for (const locale of ['zh-CN', 'en-US']) {
  test.describe(locale, () => {
    test.use({ locale })
    for (const [width, height] of [[1440, 900], [1366, 768], [1280, 720], [768, 1024], [390, 844], [375, 667]]) {
      test(`all primary content fits at ${width}×${height}`, async ({ page }) => {
        await page.setViewportSize({ width, height })
        await page.goto('/')
        await expect(page.locator('h1')).toBeVisible()
        await expect(page.locator('.project-link')).toHaveCount(4)
        const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight }))
        expect(dimensions.width).toBeLessThanOrEqual(width)
        expect(dimensions.height).toBeLessThanOrEqual(height)
        await expect(page.locator('.site-footer')).toBeInViewport()
        const clipped = await page.locator('h1,h2,h3,a,p').evaluateAll(elements => elements.filter(element => element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 1).map(element => element.textContent))
        expect(clipped).toEqual([])
      })
    }
    test('small screens retain readable content with natural scrolling', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await page.goto('/')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
      await page.locator('.contact-note').scrollIntoViewIfNeeded()
      await expect(page.locator('.contact-note a')).toBeInViewport()
      expect(await page.locator('body').evaluate(element => getComputedStyle(element).overflowY)).not.toBe('hidden')
    })
  })
}

test('real destinations, product classification, and no invented trademarks', async ({ page }) => {
  await page.goto('/')
  const expected = ['https://github.com/nezhahq/nezha', 'https://lifelonglearn.ing/cloudcode-app', 'https://github.com/naiba/bonds', 'https://github.com/naiba/solitudes']
  expect(await page.locator('.project-link').evaluateAll(links => links.map(link => link.getAttribute('href')))).toEqual(expected)
  await expect(page.locator('.project-link.product .project-category')).toHaveText('Closed-source product')
  await expect(page.locator('.contact-note a')).toHaveAttribute('href', 'mailto:hi@nai.ba')
  await expect(page.locator('.header-links a').nth(0)).toHaveAttribute('href', 'https://github.com/naiba')
  await expect(page.locator('.header-links a').nth(1)).toHaveAttribute('href', 'https://lifelonglearn.ing')
  expect(await page.locator('body').innerText()).not.toMatch(/[®™]/)
  expect(await page.locator('.identity img').evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  expect(await page.locator('a[target="_blank"]').evaluateAll(links => links.every(link => link.getAttribute('rel')?.includes('noopener')))).toBe(true)
})

test('language switch updates both copy and document identity', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '切换到中文' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await expect(page.locator('h1')).toContainText('奶爸')
  await expect(page).toHaveTitle(/^奶爸 \/ naiba$/)
  await page.getByRole('button', { name: 'Switch to English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('h1')).toContainText('naiba')
  await expect(page).toHaveTitle(/^naiba$/)
})

test('keyboard users can reach the main content and contact action', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await page.locator('.contact-note a').focus()
  await expect(page.locator('.contact-note a')).toBeFocused()
  expect(await page.locator('.contact-note a').evaluate(element => getComputedStyle(element).outlineStyle)).not.toBe('none')
})

test('without JavaScript, work and contact details remain available', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Selected Work' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'CloudCode', exact: true })).toHaveAttribute('href', 'https://lifelonglearn.ing/cloudcode-app')
  await expect(page.getByRole('link', { name: 'hi@nai.ba', exact: true })).toBeVisible()
  await context.close()
})

// Career value comes from actual work, not an implied availability for hire.
for (const locale of ['zh-CN', 'en-US']) {
  test(`no recruitment or service pitch in ${locale}`, async ({ browser }) => {
    const context = await browser.newContext({ locale })
    const page = await context.newPage()
    await page.goto('/')
    const copy = await page.locator('body').innerText()
    expect(copy).not.toMatch(/技术职位|技术咨询|产品合作|聊聊下一个问题|Engineering roles|Consulting|Collaboration|Let’s talk/)
    expect(await page.locator('meta[name="description"]').getAttribute('content')).not.toMatch(/opportunities|consulting|collaboration/i)
    await expect(page.locator('.intro-description')).toContainText('CloudCode')
    await expect(page.locator('.secondary-project')).toHaveCount(2)
    await expect(page.locator('.practice-note')).toHaveCount(0)
    await context.close()
  })
}

test('experience and evergreen blog entry need no article curation', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.career-background')).toContainText('2016')
  await expect(page.locator('.career-background')).toContainText('2020')
  await expect(page.locator('.career-background')).toContainText('wallet')
  await expect(page.locator('.writing-heading a')).toHaveAttribute('href', 'https://lifelonglearn.ing')
  await expect(page.locator('.article-links')).toHaveCount(0)
  expect(await page.locator('a[href^="https://lifelonglearn.ing/"]').count()).toBe(1)
})

test('Nezha leads, CloudCode follows, and other projects stay secondary', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await expect(page.locator('.flagship')).toHaveAttribute('href', 'https://github.com/nezhahq/nezha')
  await expect(page.locator('.current-project')).toHaveAttribute('href', 'https://lifelonglearn.ing/cloudcode-app')
  const flagship = await page.locator('.flagship').boundingBox()
  const current = await page.locator('.current-project').boundingBox()
  expect(flagship).not.toBeNull()
  expect(current).not.toBeNull()
  expect(flagship!.width).toBeGreaterThan(current!.width)
  await expect(page.locator('.secondary-project').first()).toContainText('Bonds')
  await expect(page.locator('.secondary-project').last()).toContainText('Solitudes')
})

// The footer should identify the author and social account, not promote a domain.
test('footer contains only copyright and social link in both languages', async ({ page }) => {
  await page.goto('/')
  const footer = page.locator('.site-footer')
  for (const language of ['en', 'zh']) {
    if (language === 'zh') await page.getByRole('button', { name: '切换到中文' }).click()
    await expect(footer.locator(':scope > *')).toHaveCount(2)
    await expect(footer.locator('span')).toHaveText(`© ${new Date().getFullYear()} naiba`)
    await expect(footer.locator('a')).toHaveAttribute('href', 'https://x.com/0xnaiba')
    await expect(footer.locator('a')).toHaveText('X / @0xnaiba')
  }
})

import { test, expect } from '@playwright/test'
import demos from '../docs/site/demos.json' with { type: 'json' }
import { DEFAULT_TRANSITION_SPEED } from '../src/core/constants'
import type { Tvist, TvistRootElement } from '../src/core/Tvist'

test('старые адреса и все страницы примеров открываются напрямую', async ({ page }) => {
  for (const route of ['examples-list.html', 'guide/getting-started.html', 'api/options.html', ...demos.map((demo) => `examples/${demo.id}.html`)]) {
    const response = await page.goto(route)
    expect(response?.status(), route).toBe(200)
    await expect(page.locator('h1').first()).toBeVisible()
  }
})

test('главный слайдер живой, тема переключается', async ({ page }) => {
  await page.goto('')
  await expect(page.locator('.hero-slider .tvist-v1__slide')).toHaveCount(3)
  await page.locator('[data-hero-next]').click()
  await expect(page.locator('.hero-demo-top span').first()).toHaveText('02 / 03')
  await page.locator('.theme-toggle').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('каталог фильтруется, пример показывает и копирует исполняемый код', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('examples-list.html')
  await page.getByRole('button', { name: 'Эффекты', exact: true }).click()
  await expect(page.locator('.catalog-card:visible')).toHaveCount(2)
  await page.locator('#example-search').fill('loop')
  await expect(page.getByText('Ничего не найдено.', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Движение', exact: true }).click()
  const card = page.locator('.catalog-card:visible')
  await expect(card).toHaveCount(1)
  const preview = card.frameLocator('iframe')
  await preview.getByRole('button', { name: 'Следующий слайд', exact: true }).click()
  await expect(preview.locator('.tvist-v1__slide--active')).toHaveAttribute('data-tvist-slide-index', '1')
  await card.getByRole('link', { name: 'Подробности и код' }).click()
  await expect(page).toHaveURL(/examples\/loop\.html$/)
  await expect(page.frameLocator('.demo-frame').first().locator('.tvist-v1__slide')).toHaveCount(6)
  await page.locator('[data-code-tab="js"]').first().click()
  await expect(page.locator('[data-code-output]').first()).toContainText('new TvistV1')
  await page.locator('[data-copy-code]').first().click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('new TvistV1')
  await page.locator('[data-demo-copy-all]').first().click()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  for (const file of ['tvist.min.js', 'tvist.css']) {
    expect(copied).toContain(file)
  }
})

test('превью запускаются по мере прокрутки каталога', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const loaded = new Set<string>()
  page.on('request', (request) => {
    const url = new URL(request.url())
    const id = url.searchParams.get('id')
    if (url.pathname.endsWith('/preview.html') && id) loaded.add(id)
  })

  await page.goto('examples-list.html')
  await expect(page.locator('.catalog-card')).toHaveCount(demos.length)
  const first = page.locator('[data-example="basic"]')
  const last = page.locator('[data-example="thumbs"]')
  await expect(first.frameLocator('iframe').locator('.tvist-v1__slide--active')).toBeVisible()
  await expect(last.locator('iframe')).toHaveCount(0)
  expect(loaded.has('thumbs')).toBe(false)

  await last.locator('.catalog-preview').scrollIntoViewIfNeeded()
  await expect(last.frameLocator('iframe').locator('.main-slider .tvist-v1__slide--active')).toBeVisible()
  expect(loaded.has('thumbs')).toBe(true)
  expect(loaded.size).toBeLessThan(demos.length)
  const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(horizontalOverflow).toBeLessThanOrEqual(1)
})

test('варианты на страницах сохраняют отдельные живые демонстрации', async ({ page }) => {
  await page.goto('examples/peek.html')
  await expect(page.locator('.demo-card')).toHaveCount(8)
  await page.goto('examples/pagination.html')
  await expect(page.locator('.demo-card')).toHaveCount(7)
})

test('страница marquee показывает живой слайдер и код из руководства', async ({ page }) => {
  await page.goto('examples/marquee.html')
  const demo = page.frameLocator('#demo-frame-marquee')
  await expect(demo.locator('.tvist-v1__slide--active')).toBeVisible()
  await expect(page.locator('#базовый-пример + pre')).toContainText('marquee: true')
})

test('лента сохраняет захваченный слайд, интервалы и паузу при смене направления', async ({ page }) => {
  await page.goto('preview.html?id=marquee')
  const root = page.locator('.tvist-v1')
  await root.hover()
  const slide = root.locator('.tvist-v1__slide').nth(1)
  const index = await slide.getAttribute('data-tvist-slide-index')
  const grabbed = root.locator(`[data-tvist-slide-index="${index}"]`)
  const box = (await grabbed.boundingBox())!
  const start = box.x + box.width / 2
  const y = box.y + box.height / 2
  const track = (await root.boundingBox())!

  await page.mouse.move(start, y)
  await page.mouse.down()
  for (const x of [track.x + track.width - 4, track.x + 4, start]) {
    await page.mouse.move(x, y, { steps: 8 })
    const position = (await grabbed.boundingBox())!
    expect(Math.abs(position.x + position.width / 2 - x)).toBeLessThan(1)
    const gaps = await root.locator('.tvist-v1__slide').evaluateAll(slides => {
      const rects = slides.map(slide => slide.getBoundingClientRect())
      return rects.slice(1).map((rect, i) => rect.left - rects[i]!.right)
    })
    for (const gap of gaps) expect(gap).toBeCloseTo(16)
  }

  await page.mouse.move(start, track.y + track.height + 5)
  const isPaused = () => root.evaluate(el => (el as TvistRootElement).tvistInstance!.marquee!.isPaused())
  expect(await isPaused()).toBe(true)
  await page.mouse.move(start, y)
  await page.mouse.up()
  expect(await isPaused()).toBe(true)
  await page.mouse.move(start, track.y + track.height + 5)
  expect(await isPaused()).toBe(false)
})

test('пример навигации создаёт стрелки и пагинацию без разметки управления', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('examples/navigation.html')
  const demo = page.frameLocator('#demo-frame-navigation')
  const root = demo.locator('.tvist-v1')
  const activeSlide = root.locator('.tvist-v1__slide--active')
  const prev = root.getByRole('button', { name: 'Предыдущий слайд', exact: true })
  const next = root.getByRole('button', { name: 'Следующий слайд', exact: true })

  await expect(root.locator(':scope > .tvist-v1__arrow')).toHaveCount(2)
  await expect(root.locator(':scope > .tvist-v1__pagination')).toHaveCount(1)
  await expect(root.locator('.tvist-v1__track .tvist-v1__arrow, .tvist-v1__track .tvist-v1__pagination')).toHaveCount(0)
  await expect(root.locator('.tvist-v1__bullet')).toHaveCount(6)
  await expect(prev).toBeDisabled()
  await next.click()
  await expect(activeSlide).toHaveAttribute('data-tvist-slide-index', '1')
  await expect(root.locator('.tvist-v1__bullet--active')).toHaveAttribute('data-index', '1')
  await root.locator('.tvist-v1__bullet').last().click()
  await expect(activeSlide).toHaveAttribute('data-tvist-slide-index', '5')
  await expect(next).toBeDisabled()
  await prev.click()
  await expect(activeSlide).toHaveAttribute('data-tvist-slide-index', '4')

  await page.locator('[data-code-tab="html"]').first().click()
  const html = page.locator('[data-code-output]').first()
  await expect(html).toContainText('tvist-v1__track')
  await expect(html).not.toContainText('tvist-v1__arrow')
  await expect(html).not.toContainText('tvist-v1__pagination')
  expect(errors).toEqual([])
})

test('автоматическое движение можно остановить в примерах', async ({ page }) => {
  for (const id of ['autoplay', 'marquee']) {
    await page.goto(`preview.html?id=${id}`)
    const pause = page.locator('.demo-motion-toggle')
    await expect(pause).toBeVisible()
    await pause.click()
    await expect(pause).toHaveText('Воспроизвести')
  }
})

test('вложенный слайдер и модуль ленивой загрузки работают в примерах', async ({ page }) => {
  await page.goto('preview.html?id=nested-sliders')
  await expect(page.locator('.parent-slider > .tvist-v1__track .child-slider')).toHaveCount(1)
  await expect(page.locator('.child-slider .tvist-v1__slide')).toHaveCount(3)

  await page.goto('preview.html?id=lazyload')
  await expect(page.locator('.tvist-v1__slide img').first()).toHaveAttribute('src', /^data:image\/svg\+xml/)
  await expect(page.locator('.tvist-v1__slide img').first()).not.toHaveAttribute('data-src')
})

test('управление вложенного слайдера не перехватывается родителем при обратном порядке инициализации', async ({ page }) => {
  await page.goto('preview.html?id=nested-sliders')
  await expect(page.locator('.parent-slider > .tvist-v1__arrow')).toHaveCount(2)
  await page.evaluate(() => {
    const parentRoot = document.querySelector<TvistRootElement>('.parent-slider')!
    const childRoot = document.querySelector<TvistRootElement>('.child-slider')!
    const Slider = (window as unknown as { TvistV1: typeof Tvist }).TvistV1
    parentRoot.tvistInstance!.destroy({ destroyNested: true })
    new Slider(childRoot, { perPage: 1, arrows: true, pagination: true, speed: 0 })
    new Slider(parentRoot, { perPage: 1, arrows: true, pagination: true, speed: 0 })
  })

  const parent = page.locator('.parent-slider')
  const child = page.locator('.child-slider')
  const parentSlide = parent.locator(':scope > .tvist-v1__track > .tvist-v1__container > .tvist-v1__slide--active')
  const childSlide = child.locator('.tvist-v1__slide--active')
  await expect(parent.locator(':scope > .tvist-v1__arrow')).toHaveCount(2)
  await expect(child.locator(':scope > .tvist-v1__arrow')).toHaveCount(2)
  await expect(parent.locator(':scope > .tvist-v1__pagination > .tvist-v1__bullet')).toHaveCount(3)
  await expect(child.locator(':scope > .tvist-v1__pagination > .tvist-v1__bullet')).toHaveCount(3)
  await child.locator('.tvist-v1__arrow--next').click()
  await expect(childSlide).toHaveAttribute('data-tvist-slide-index', '1')
  await expect(parentSlide).toHaveAttribute('data-tvist-slide-index', '0')
  await parent.locator(':scope > .tvist-v1__arrow--next').click()
  await expect(parentSlide).toHaveAttribute('data-tvist-slide-index', '1')
  await expect(childSlide).toHaveAttribute('data-tvist-slide-index', '1')
  await parent.locator(':scope > .tvist-v1__arrow--prev').click()
  await child.locator('.tvist-v1__bullet').last().click()
  await expect(childSlide).toHaveAttribute('data-tvist-slide-index', '2')
  await expect(parentSlide).toHaveAttribute('data-tvist-slide-index', '0')
})

test('конструктор выдаёт код пресета и полную CDN-страницу', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('builder.html')
  await page.locator('[data-preset="thumbs"]').click()
  await expect(page.locator('#builder-stage .tvist-v1')).toHaveCount(2)
  await page.locator('[data-builder-tab="js"]').click()
  await expect(page.locator('#builder-code-output')).toContainText('slider.sync(thumbs)')
  await page.locator('[data-builder-copy-all]').click()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  for (const file of ['tvist.min.js', 'tvist.css']) {
    expect(copied).toContain(file)
  }
  expect(copied).toContain('slider.sync(thumbs)')
  expect(copied).toContain('class="tvist-v1 main-slider"')
})

test('конструктор добавляет HTML для стрелок и точек, которые переключают слайды', async ({ page }) => {
  await page.goto('builder.html')
  const stage = page.locator('#builder-stage')
  const activeSlide = stage.locator('.tvist-v1__slide--active')
  await expect(stage.locator('.tvist-v1__arrow')).toHaveCount(2)
  await expect(stage.locator('.tvist-v1__arrow--prev')).toBeDisabled()
  await stage.locator('.tvist-v1__arrow--next').click()
  await expect(activeSlide).toHaveAttribute('data-tvist-slide-index', '1')

  await page.locator('.builder-group > summary', { hasText: 'Навигация' }).click()
  await page.locator('[data-path="pagination"]').selectOption('true')
  await expect(stage.locator('.tvist-v1__bullet')).toHaveCount(6)
  await stage.locator('.tvist-v1__bullet').nth(2).click()
  await expect(activeSlide).toHaveAttribute('data-tvist-slide-index', '2')
  await page.locator('[data-builder-tab="html"]').click()
  await expect(page.locator('#builder-code-output')).toContainText('tvist-v1__arrow--prev')
  await expect(page.locator('#builder-code-output')).toContainText('tvist-v1__arrow--next')
  await expect(page.locator('#builder-code-output')).toContainText('<div class="tvist-v1__pagination"></div>')

  await page.locator('[data-path="arrows"]').selectOption('false')
  await page.locator('[data-path="pagination"]').selectOption('false')
  await expect(stage.locator('.tvist-v1__arrow, .tvist-v1__pagination')).toHaveCount(0)
  await expect(page.locator('#builder-code-output')).not.toContainText('tvist-v1__arrow')
  await expect(page.locator('#builder-code-output')).not.toContainText('tvist-v1__pagination')

  await page.locator('#builder-template').selectOption('renderBullet')
  await expect(stage.locator('.tvist-v1__bullet')).toHaveText(['1', '2', '3', '4', '5', '6'])
  await stage.locator('.tvist-v1__bullet').nth(3).click()
  await expect(activeSlide).toHaveAttribute('data-tvist-slide-index', '3')
  await expect(page.locator('#builder-code-output')).toContainText('tvist-v1__pagination')
  await page.locator('#builder-template').selectOption('none')
  await expect(stage.locator('.tvist-v1__pagination')).toHaveCount(0)

  await page.locator('[data-preset="thumbs"]').click()
  await expect(stage.locator('.main-slider .tvist-v1__arrow')).toHaveCount(2)
  await expect(stage.locator('.thumb-slider .tvist-v1__arrow')).toHaveCount(0)
})

test('конструктор создаёт HTML по селекторам своих стрелок и контейнера пагинации', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('builder.html')
  await page.locator('.builder-group > summary', { hasText: 'Навигация' }).click()
  await page.locator('[data-path="arrows"]').selectOption('object')
  await page.locator('[data-path="arrows.prev"]').fill('#my-prev')
  await page.locator('[data-path="arrows.prev"]').blur()
  await page.locator('[data-path="arrows.next"]').fill('.my-next')
  await page.locator('[data-path="arrows.next"]').blur()
  await page.locator('[data-path="arrows.addIcons"]').selectOption('false')
  await page.locator('[data-path="pagination"]').selectOption('object')
  await page.locator('[data-path="pagination.container"]').fill('#my-pagination')
  await page.locator('[data-path="pagination.container"]').blur()

  const stage = page.locator('#builder-stage')
  await expect(stage.locator('#my-prev')).toHaveText('←')
  await expect(stage.locator('.my-next')).toHaveText('→')
  await expect(stage.locator('#my-pagination .tvist-v1__bullet')).toHaveCount(6)
  await stage.locator('.my-next').click()
  await expect(stage.locator('.tvist-v1__slide--active')).toHaveAttribute('data-tvist-slide-index', '1')
  await expect(stage.locator('#my-pagination .tvist-v1__bullet--active')).toHaveAttribute('data-index', '1')
  await stage.locator('#my-pagination .tvist-v1__bullet').nth(2).click()
  await expect(stage.locator('.tvist-v1__slide--active')).toHaveAttribute('data-tvist-slide-index', '2')

  await page.locator('[data-builder-copy-all]').click()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toContain('id="my-prev"')
  expect(copied).toContain('tvist-v1__arrow--next my-next')
  expect(copied).toContain('id="my-pagination"')
  expect(copied).toContain('"prev": "#my-prev"')
  expect(copied).toContain('"next": ".my-next"')
  expect(copied).toContain('"container": "#my-pagination"')
})

test('ручная настройка и брейкпоинт обновляют предпросмотр и код', async ({ page }) => {
  await page.goto('builder.html')
  await expect(page.locator('#builder-controls input[type="number"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Видимых слайдов: увеличить', exact: true }).click()
  await expect(page.locator('#builder-code-output')).toContainText('"perPage": 2')
  const widths = await page.evaluate(() => ({
    stage: document.querySelector('#builder-stage')!.getBoundingClientRect().width,
    slide: document.querySelector('#builder-stage .tvist-v1__slide')!.getBoundingClientRect().width,
  }))
  expect(widths.slide).toBeLessThan(widths.stage * 0.65)
  await page.locator('.builder-group > summary', { hasText: 'Адаптивность и другое' }).click()
  await page.locator('[data-add-breakpoint]').click()
  await expect(page.locator('#builder-code-output')).toContainText('"768"')
  await page.getByRole('button', { name: 'Видимых слайдов в брейкпоинте: увеличить' }).click()
  await page.locator('[data-breakpoint-perpage]').press('ArrowUp')
  await expect(page.locator('[data-breakpoint-perpage]')).toBeFocused()
  await expect(page.locator('#builder-code-output')).toContainText('"perPage": 3')
  await page.locator('[data-breakpoint-width]').fill('799')
  await page.getByRole('button', { name: 'Ширина брейкпоинта, px: увеличить' }).click()
  await expect(page.locator('[data-breakpoint-width]')).toHaveValue('800')
  await expect(page.locator('#builder-code-output')).toContainText('"800"')
  await expect(page.locator('#builder-code-output')).not.toContainText('"768"')
  await page.locator('#builder-template').selectOption('events')
  await expect(page.locator('#builder-code-output')).toContainText('"on"')
  await expect(page.locator('#builder-code-output')).toContainText('slideChangeEnd')
  await page.locator('#builder-template').selectOption('renderBullet')
  await expect(page.locator('#builder-code-output')).toContainText('renderBullet')
})

test('числовой контрол поддерживает дроби, клавиатуру, ограничения и возврат к умолчанию', async ({ page }) => {
  await page.goto('builder.html')
  const perPage = page.getByRole('spinbutton', { name: 'Видимых слайдов', exact: true })
  await perPage.fill('0')
  await perPage.press('Enter')
  await expect(perPage).toHaveValue('1')
  await expect(page.getByRole('button', { name: 'Видимых слайдов: уменьшить', exact: true })).toBeDisabled()
  await perPage.fill('2,5')
  await perPage.press('Enter')
  await expect(perPage).toHaveValue('2.5')
  await expect(page.locator('#builder-code-output')).toContainText('"perPage": 2.5')
  await perPage.fill('abc')
  await perPage.press('Enter')
  await expect(perPage).toHaveValue('2.5')
  await perPage.fill('')
  await perPage.press('Enter')
  await expect(page.locator('#builder-code-output')).not.toContainText('"perPage"')

  await page.locator('.builder-group > summary', { hasText: 'Движение' }).click()
  await page.getByRole('button', { name: 'Скорость, мс: увеличить' }).click()
  await expect(page.locator('#builder-code-output')).toContainText(`"speed": ${DEFAULT_TRANSITION_SPEED + 50}`)
  const dragSpeed = page.locator('[data-path="dragSpeed"]')
  await dragSpeed.fill('1,2')
  await dragSpeed.press('ArrowUp')
  await expect(dragSpeed).toHaveValue('1.3')
  await dragSpeed.press('ArrowDown')
  await expect(dragSpeed).toHaveValue('1.2')
  await expect(page.locator('#builder-code-output')).toContainText('"dragSpeed": 1.2')

  await page.locator('.builder-group > summary', { hasText: 'Медиа и поведение' }).click()
  await page.locator('[data-path="visibility"]').selectOption('object')
  await page.locator('[data-path="visibility.threshold"]').fill('2')
  await page.locator('[data-path="visibility.threshold"]').press('Enter')
  await expect(page.locator('[data-path="visibility.threshold"]')).toHaveValue('1')
  await expect(page.locator('[data-path="visibility.threshold"]')).toHaveAttribute('aria-valuenow', '1')
  await expect(page.locator('[data-path="visibility.threshold"]').locator('..').locator('[data-number-step="1"]')).toBeDisabled()
  await expect(page.locator('#builder-status')).toHaveText('Работает в браузере')
})

test('все пресеты создают работающий предпросмотр и свой код', async ({ page }) => {
  await page.goto('builder.html')
  for (const preset of ['basic', 'cards', 'peek', 'loop', 'vertical', 'thumbs', 'stories']) {
    await page.locator(`[data-preset="${preset}"]`).click()
    await expect(page.locator('#builder-status')).toHaveText('Работает в браузере')
    await expect(page.locator('#builder-stage .tvist-v1__slide').first()).toBeVisible()
    await page.locator('[data-builder-tab="js"]').click()
    await expect(page.locator('#builder-code-output')).toContainText('new TvistV1')
  }
  await page.locator('[data-preset="cards"]').click()
  await expect(page.locator('#builder-stage .product-card')).toHaveCount(6)
  await page.locator('[data-preset="stories"]').click()
  await expect(page.locator('#builder-stage .story-card')).toHaveCount(6)
})

test('мобильное меню доступно без горизонтальной прокрутки', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('')
  const menu = page.locator('.menu-toggle')
  await menu.click()
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('navigation', { name: 'Главное меню' }).getByText('Конструктор')).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})

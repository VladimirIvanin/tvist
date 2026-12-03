import { getRuntime } from '../../../src/core/runtime'
/**
 * Тесты для проверки бага с перекидыванием позиции при начале drag в loop режиме
 *
 * Проблема: при начале drag вызывается loopFix, который даже при отсутствии
 * перестановки слайдов вызывал update(), сбрасывающий location на позицию
 * текущего индекса. Это создавало визуальный скачок.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { Tvist } from '../../../src' // Импортируем из главного index для регистрации модулей
import { createPointerOrMouseEvent, createSliderFixture, type SliderFixture } from '../../fixtures'

describe('DragModule + LoopModule: position preservation on drag start', () => {
  let fixture: SliderFixture
  let root: HTMLElement
  let slider: Tvist

  beforeEach(() => {
    fixture = createSliderFixture({ slidesCount: 5, width: 800 })
    root = fixture.root
  })

  afterEach(() => {
    slider?.destroy()
    fixture.cleanup()
  })

  it.each([
    { index: 0, direction: -1 },
    { index: 2, direction: -1 },
    { index: 3, direction: 1 },
  ])('should follow the first drag move from loop index $index', ({ index, direction }) => {
    slider = new Tvist(root, { loop: true, drag: true, perPage: 1, speed: 0 })
    slider.scrollTo(index, true)
    const engine = getRuntime(slider).engine
    expect(engine.index.get()).toBe(index)
    const initialLocation = engine.location.get()

    const startX = 400
    const endX = startX + direction * 30
    fixture.container.dispatchEvent(createPointerOrMouseEvent('down', { clientX: startX, clientY: 0 }))
    document.dispatchEvent(createPointerOrMouseEvent('move', { clientX: endX, clientY: 0 }))

    expect(engine.location.get()).toBeCloseTo(initialLocation + direction * 30)
    document.dispatchEvent(createPointerOrMouseEvent('up', { clientX: endX, clientY: 0 }))
  })

  it('should preserve location during drag when loopFix is called without rearrangement', () => {
    // Создаем слайдер с достаточным количеством слайдов для loop
    const bigFixture = createSliderFixture({ slidesCount: 10, width: 800 })
    const bigRoot = bigFixture.root

    slider = new Tvist(bigRoot, {
      loop: true,
      drag: true,
      perPage: 1,
      speed: 0
    })

    // Переходим на средний слайд
    slider.scrollTo(5, true)
    expect(getRuntime(slider).engine.index.get()).toBe(5)

    // Получаем модуль через внутренний API
    const modules = getRuntime(slider)['modules'] as Map<string, unknown>
    const loopModule = modules.get('loop') as { fix?: (params: unknown) => void } | undefined

    // Если модуль не инициализирован, пропускаем тест
    if (!loopModule) {
      console.warn('Loop module not initialized, skipping test')
      bigFixture.cleanup()
      return
    }

    // Запоминаем location перед loopFix
    const locationBefore = getRuntime(slider).engine.location.get()

    // Вызываем loopFix напрямую (как это делает DragModule при первом движении)
    // При индексе 5 из 10 слайдов перестановка не нужна
    loopModule.fix({ direction: 'next' })

    // Location НЕ должна измениться, так как перестановки не было
    const locationAfter = getRuntime(slider).engine.location.get()
    expect(locationAfter).toBe(locationBefore)

    bigFixture.cleanup()
  })

  it('should NOT call update() when loopFix detects no rearrangement needed', () => {
    slider = new Tvist(root, {
      loop: true,
      drag: true,
      perPage: 1,
      speed: 0
    })

    slider.scrollTo(2, true)

    // Шпионим за методом update
    const updateSpy = vi.spyOn(getRuntime(slider), '__tvistInternal_update')

    const loopModule = getRuntime(slider)['modules'].get('loop') as { fix?: (params: unknown) => void } | undefined

    // Вызываем loopFix когда перестановка не нужна
    loopModule?.fix?.({ direction: 'next' })

    // update() НЕ должен вызываться, так как DOM не изменился
    expect(updateSpy).not.toHaveBeenCalled()
  })

  it('should recalculate cached positions without a full update when loopFix rearranges slides', () => {
    // Создаем слайдер с достаточным количеством слайдов для loop
    const bigFixture = createSliderFixture({ slidesCount: 10, width: 800 })
    const bigRoot = bigFixture.root

    slider = new Tvist(bigRoot, {
      loop: true,
      drag: true,
      perPage: 1,
      speed: 0
    })

    // После инициализации loop уже расставил слайды
    const modules = getRuntime(slider)['modules'] as Map<string, unknown>
    const loopModule = modules.get('loop') as {
      fix?: (params: unknown) => void
      loopedSlides?: number
    } | undefined

    // Если модуль не инициализирован, пропускаем тест
    if (!loopModule) {
      console.warn('Loop module not initialized, skipping test')
      bigFixture.cleanup()
      return
    }

    // Переходим на индекс, близкий к началу (где потребуется prepend)
    // loopedSlides обычно = 1 для perPage: 1
    const loopedSlides = loopModule.loopedSlides ?? 1
    slider.scrollTo(loopedSlides - 1, true)

    const updateSpy = vi.spyOn(getRuntime(slider), '__tvistInternal_update')
    const reorderSpy = vi.spyOn(getRuntime(slider).engine, '__tvistInternal_updateAfterReorder')

    // Вызываем loopFix с direction: 'prev'
    // Это должно вызвать prepend слайдов
    loopModule.fix({ direction: 'prev' })

    expect(reorderSpy).toHaveBeenCalled()
    expect(updateSpy).not.toHaveBeenCalled()

    bigFixture.cleanup()
  })

  it('should preserve location during actual drag gesture with multiple moves', () => {
    slider = new Tvist(root, {
      loop: true,
      drag: true,
      perPage: 1,
      speed: 0
    })

    slider.scrollTo(2, true)
    const initialLocation = getRuntime(slider).engine.location.get()

    const container = root.querySelector('.tvist-v1__container') as HTMLElement

    // Начинаем drag
    container.dispatchEvent(new PointerEvent('pointerdown', {
      clientX: 400,
      clientY: 0,
      bubbles: true
    }))

    // Несколько движений
    const moves = [395, 390, 385, 380, 375]
    let lastLocation = initialLocation

    moves.forEach(x => {
      document.dispatchEvent(new PointerEvent('pointermove', {
        clientX: x,
        clientY: 0,
        bubbles: true
      }))

      const currentLocation = getRuntime(slider).engine.location.get()

      // Location должна плавно изменяться, а не скакать
      const diff = Math.abs(currentLocation - lastLocation)
      expect(diff).toBeLessThan(15) // Максимальное изменение за один шаг (учитываем dragSpeed)

      lastLocation = currentLocation
    })

    // Завершаем drag
    document.dispatchEvent(new PointerEvent('pointerup', {
      clientX: 375,
      clientY: 0,
      bubbles: true
    }))

    slider.destroy()
  })

  it('should apply the full drag distance once the movement threshold is crossed', () => {
    slider = new Tvist(root, { loop: true, drag: true, perPage: 1, speed: 0 })
    const engine = getRuntime(slider).engine
    const initialLocation = engine.location.get()

    fixture.container.dispatchEvent(createPointerOrMouseEvent('down', { clientX: 400, clientY: 0 }))
    document.dispatchEvent(createPointerOrMouseEvent('move', { clientX: 398, clientY: 0 }))
    expect(engine.location.get()).toBe(initialLocation)

    document.dispatchEvent(createPointerOrMouseEvent('move', { clientX: 396, clientY: 0 }))
    expect(engine.location.get()).toBe(initialLocation)

    document.dispatchEvent(createPointerOrMouseEvent('move', { clientX: 390, clientY: 0 }))
    expect(engine.location.get()).toBeCloseTo(initialLocation - 10)

    document.dispatchEvent(createPointerOrMouseEvent('move', { clientX: 385, clientY: 0 }))
    expect(engine.location.get()).toBeCloseTo(initialLocation - 15)

    document.dispatchEvent(createPointerOrMouseEvent('up', { clientX: 385, clientY: 0 }))
  })

  it('should not have visual jump when loopFix is triggered during drag', () => {
    slider = new Tvist(root, {
      loop: true,
      drag: true,
      perPage: 1,
      speed: 0
    })

    slider.scrollTo(1, true)

    const container = root.querySelector('.tvist-v1__container') as HTMLElement
    const locations: number[] = []

    // Начинаем drag
    container.dispatchEvent(new PointerEvent('pointerdown', {
      clientX: 400,
      clientY: 0,
      bubbles: true
    }))

    locations.push(getRuntime(slider).engine.location.get())

    // Делаем много маленьких движений
    for (let i = 1; i <= 20; i++) {
      document.dispatchEvent(new PointerEvent('pointermove', {
        clientX: 400 - i * 2, // Движение влево по 2px
        clientY: 0,
        bubbles: true
      }))

      locations.push(getRuntime(slider).engine.location.get())
    }

    // Проверяем, что нет резких скачков в location
    for (let i = 1; i < locations.length; i++) {
      const diff = Math.abs(locations[i]! - locations[i - 1]!)
      // Разница между соседними location не должна превышать разумный порог
      expect(diff).toBeLessThan(15) // Учитываем dragSpeed и возможные округления
    }

    document.dispatchEvent(new PointerEvent('pointerup', {
      clientX: 360,
      clientY: 0,
      bubbles: true
    }))

    slider.destroy()
  })
})

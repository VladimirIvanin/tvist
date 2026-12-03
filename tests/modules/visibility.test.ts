import { getRuntime } from '../../src/core/runtime'
/**
 * Тесты для VisibilityModule
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { Tvist } from '../../src/core/Tvist'
import { createSliderFixture, type SliderFixture } from '../fixtures'
import '../../src/modules/visibility'
import '../../src/modules/autoplay'
import '../../src/modules/marquee'
import '../../src/modules/pagination'

describe('VisibilityModule', () => {
  let fixture: SliderFixture
  let root: HTMLElement
  let slider: Tvist | null = null

  beforeEach(() => {
    fixture = createSliderFixture({ slidesCount: 3, width: 800 })
    root = fixture.root
  })

  afterEach(() => {
    slider?.destroy()
    slider = null
    fixture.cleanup()
    vi.useRealTimers()
  })

  async function waitForVisibility(visible: boolean) {
    await vi.waitFor(() => expect(slider?.visibility?.isVisible()).toBe(visible), { timeout: 2000 })
  }

  describe('Базовая функциональность', () => {
    it('должен создаваться с visibility: true', () => {
      slider = new Tvist(root, {
        visibility: true,
      })

      const visibilityModule = getRuntime(slider).modules.get('visibility')
      expect(visibilityModule).toBeDefined()
    })

    it('не должен создаваться с visibility: false', () => {
      slider = new Tvist(root, {
        visibility: false,
      })

      const visibilityModule = getRuntime(slider).modules.get('visibility')
      expect(visibilityModule).toBeUndefined()
    })

    it('должен предоставлять публичное API', () => {
      slider = new Tvist(root, {
        visibility: true,
      })

      const visibilityModule = getRuntime(slider).modules.get('visibility') as any
      const api = visibilityModule?.getVisibility()

      expect(api).toBeDefined()
      expect(typeof api.isVisible).toBe('function')
      expect(typeof api.check).toBe('function')
    })
  })

  describe('Отслеживание CSS видимости', () => {
    it('должен определять слайдер как видимый изначально', () => {
      slider = new Tvist(root, {
        visibility: true,
      })

      const visibilityModule = getRuntime(slider).modules.get('visibility') as any
      const api = visibilityModule?.getVisibility()

      expect(api.isVisible()).toBe(true)
    })

    it('должен определять слайдер как скрытый при display: none', async () => {
      slider = new Tvist(root, {
        visibility: true,
      })

      root.style.display = 'none'
      await waitForVisibility(false)
    })

    it('должен определять слайдер как скрытый при visibility: hidden', async () => {
      slider = new Tvist(root, {
        visibility: true,
      })

      root.style.visibility = 'hidden'
      await waitForVisibility(false)
    })

    it('должен определять слайдер как скрытый если родитель имеет display: none', async () => {
      const parent = document.createElement('div')
      parent.appendChild(root)
      document.body.appendChild(parent)

      slider = new Tvist(root, {
        visibility: true,
      })

      parent.style.display = 'none'
      await waitForVisibility(false)
    })

    it('должен возобновлять видимость при снятии display: none', async () => {
      slider = new Tvist(root, {
        visibility: true,
      })

      root.style.display = 'none'
      await waitForVisibility(false)

      root.style.display = 'block'
      await waitForVisibility(true)
    })
  })

  describe('Интеграция с Autoplay', () => {
    it('должен приостанавливать autoplay при скрытии слайдера', async () => {
      slider = new Tvist(root, {
        autoplay: { delay: 1000 },
        visibility: true,
      })

      const autoplayModule = getRuntime(slider).modules.get('autoplay') as any
      const autoplay = autoplayModule?.getAutoplay()

      expect(autoplay.isRunning()).toBe(true)

      // Скрываем слайдер
      root.style.display = 'none'
      await waitForVisibility(false)

      expect(autoplay.isPaused()).toBe(true)
    })

    it('должен возобновлять autoplay при появлении слайдера', () => {
      slider = new Tvist(root, {
        autoplay: { delay: 10000 },
        visibility: true,
      })

      const autoplayModule = getRuntime(slider).modules.get('autoplay') as any
      const autoplay = autoplayModule?.getAutoplay()
      const visibilityModule = getRuntime(slider).modules.get('visibility') as any
      const visibility = visibilityModule.getVisibility()

      // Скрываем слайдер
      root.style.display = 'none'
      expect(visibility.check()).toBe(false)
      expect(autoplay.isPaused()).toBe(true)

      // Показываем слайдер
      root.style.display = 'block'
      expect(visibility.check()).toBe(true)
      expect(autoplay.isRunning()).toBe(true)
    })

    it('не должен приостанавливать autoplay если pauseAutoplay: false', async () => {
      slider = new Tvist(root, {
        autoplay: { delay: 1000 },
        visibility: { pauseAutoplay: false },
      })

      const autoplayModule = getRuntime(slider).modules.get('autoplay') as any
      const autoplay = autoplayModule?.getAutoplay()

      expect(autoplay.isRunning()).toBe(true)

      // Скрываем слайдер
      root.style.display = 'none'
      await waitForVisibility(false)

      // Autoplay должен продолжать работать
      expect(autoplay.isRunning()).toBe(true)
    })
  })

  describe('Интеграция с Marquee', () => {
    it('должен останавливать marquee при скрытии слайдера', async () => {
      slider = new Tvist(root, {
        marquee: { speed: 50 },
        visibility: true,
      })

      const marqueeModule = getRuntime(slider).modules.get('marquee') as any
      const marquee = marqueeModule?.getMarquee()

      expect(marquee.isRunning()).toBe(true)

      // Скрываем слайдер
      root.style.display = 'none'
      await waitForVisibility(false)

      // Marquee должен быть остановлен (не запущен и не на паузе)
      expect(marquee.isRunning()).toBe(false)
      expect(marquee.isPaused()).toBe(false)
    })

    it('должен возобновлять marquee при появлении слайдера', async () => {
      slider = new Tvist(root, {
        marquee: { speed: 50 },
        visibility: true,
      })

      const marqueeModule = getRuntime(slider).modules.get('marquee') as any
      const marquee = marqueeModule?.getMarquee()

      // Скрываем слайдер
      root.style.display = 'none'
      await waitForVisibility(false)
      expect(marquee.isRunning()).toBe(false)

      // Показываем слайдер
      root.style.display = 'block'
      await waitForVisibility(true)

      // Marquee должен быть снова запущен
      expect(marquee.isRunning()).toBe(true)
    })

    it('не должен останавливать marquee если pauseMarquee: false', async () => {
      slider = new Tvist(root, {
        marquee: { speed: 50 },
        visibility: { pauseMarquee: false },
      })

      const marqueeModule = getRuntime(slider).modules.get('marquee') as any
      const marquee = marqueeModule?.getMarquee()

      expect(marquee.isRunning()).toBe(true)

      // Скрываем слайдер
      root.style.display = 'none'
      await waitForVisibility(false)

      // Marquee должен продолжать работать
      expect(marquee.isRunning()).toBe(true)
    })

    it('должен замораживать позицию marquee при скрытии и продолжать движение при показе', () => {
      vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
      slider = new Tvist(root, {
        marquee: { speed: 100, direction: 'left' },
        visibility: true,
      })

      const { container } = slider
      const initialTransform = container.style.transform
      vi.advanceTimersByTime(160)
      const transformBeforeHide = container.style.transform
      expect(transformBeforeHide).not.toBe(initialTransform)

      root.style.display = 'none'
      expect(slider.visibility?.check()).toBe(false)
      vi.advanceTimersByTime(160)
      expect(container.style.transform).toBe(transformBeforeHide)

      root.style.display = 'block'
      expect(slider.visibility?.check()).toBe(true)
      vi.advanceTimersByTime(160)
      expect(container.style.transform).not.toBe(transformBeforeHide)
    })
  })

  describe('События', () => {
    it('должен эмитить sliderHidden при скрытии', async () => {
      const onHidden = vi.fn()

      slider = new Tvist(root, {
        visibility: true,
        on: {
          sliderHidden: onHidden,
        },
      })

      // Скрываем слайдер
      root.style.display = 'none'
      await vi.waitFor(() => expect(onHidden).toHaveBeenCalledTimes(1), { timeout: 2000 })
    })

    it('должен эмитить sliderVisible при появлении', async () => {
      const onVisible = vi.fn()

      slider = new Tvist(root, {
        visibility: true,
        on: {
          sliderVisible: onVisible,
        },
      })

      // Скрываем слайдер
      root.style.display = 'none'
      await waitForVisibility(false)

      // Показываем слайдер
      root.style.display = 'block'
      await vi.waitFor(() => expect(onVisible).toHaveBeenCalledTimes(1), { timeout: 2000 })
    })
  })

  describe('Обновление опций', () => {
    it('должен включаться при updateOptions({ visibility: true })', async () => {
      slider = new Tvist(root, {
        visibility: false,
      })

      expect(getRuntime(slider).modules.get('visibility')).toBeUndefined()

      slider.updateOptions({ visibility: true })

      expect(getRuntime(slider).modules.get('visibility')).toBeDefined()
    })

    it('должен выключаться при updateOptions({ visibility: false })', async () => {
      slider = new Tvist(root, {
        visibility: true,
      })

      expect(getRuntime(slider).modules.get('visibility')).toBeDefined()

      slider.updateOptions({ visibility: false })

      expect(getRuntime(slider).modules.get('visibility')).toBeUndefined()
    })
  })

  describe('Блокировка переключения слайдов при скрытии', () => {
    // Проверяем интеграцию синхронно через visibility.check();
    // автоматическое отслеживание CSS проверяется отдельно выше.
    it('не должен переключать слайды через scrollTo() когда слайдер скрыт', () => {
      slider = new Tvist(root, {
        visibility: true,
      })

      expect(slider.activeIndex).toBe(0)

      // Скрываем слайдер
      root.style.display = 'none'
      expect(slider.visibility?.check()).toBe(false)

      // Пытаемся переключить слайд
      slider.scrollTo(1)

      // Слайд НЕ должен переключиться
      expect(slider.activeIndex).toBe(0)
    })

    it('не должен переключать слайды через next() когда слайдер скрыт', () => {
      slider = new Tvist(root, {
        visibility: true,
      })

      expect(slider.activeIndex).toBe(0)

      // Скрываем слайдер
      root.style.display = 'none'
      expect(slider.visibility?.check()).toBe(false)

      // Пытаемся переключить на следующий слайд
      slider.next()

      // Слайд НЕ должен переключиться
      expect(slider.activeIndex).toBe(0)
    })

    it('не должен переключать слайды через prev() когда слайдер скрыт', () => {
      slider = new Tvist(root, {
        visibility: true,
      })

      slider.scrollTo(1)
      expect(slider.activeIndex).toBe(1)

      // Скрываем слайдер
      root.style.display = 'none'
      expect(slider.visibility?.check()).toBe(false)

      // Пытаемся переключить на предыдущий слайд
      slider.prev()

      // Слайд НЕ должен переключиться
      expect(slider.activeIndex).toBe(1)
    })

    it('должен возобновить переключение слайдов после появления', () => {
      slider = new Tvist(root, {
        visibility: true,
      })

      expect(slider.activeIndex).toBe(0)

      // Скрываем слайдер
      root.style.display = 'none'
      expect(slider.visibility?.check()).toBe(false)

      // Пытаемся переключить слайд (не должно сработать)
      slider.scrollTo(1)
      expect(slider.activeIndex).toBe(0)

      // Показываем слайдер
      root.style.display = 'block'
      expect(slider.visibility?.check()).toBe(true)

      // Теперь переключение должно работать
      slider.scrollTo(1)
      expect(slider.activeIndex).toBe(1)
    })

    it('не должен обновлять активные буллеты пагинации когда слайдер скрыт', () => {
      slider = new Tvist(root, {
        visibility: true,
        pagination: true,
      })

      const pagination = root.querySelector('.tvist-v1__pagination')

      expect(pagination).not.toBeNull()

      const bullets = pagination!.querySelectorAll('.tvist-v1__bullet')
      expect(bullets[0].classList.contains('tvist-v1__bullet--active')).toBe(true)

      // Скрываем слайдер
      root.style.display = 'none'
      expect(slider.visibility?.check()).toBe(false)

      // Пытаемся переключить слайд
      slider.scrollTo(1)

      // Активный буллет НЕ должен измениться
      expect(bullets[0].classList.contains('tvist-v1__bullet--active')).toBe(true)
      expect(bullets[1].classList.contains('tvist-v1__bullet--active')).toBe(false)
    })

    it.each([false, true])(
      'должен обновить буллеты пагинации после появления слайдера (instant: %s)',
      instant => {
        slider = new Tvist(root, {
          visibility: true,
          pagination: true,
        })

        const pagination = root.querySelector('.tvist-v1__pagination')

        expect(pagination).not.toBeNull()

        const bullets = pagination!.querySelectorAll('.tvist-v1__bullet')
        expect(bullets).toHaveLength(3)
        expect(bullets[0].classList.contains('tvist-v1__bullet--active')).toBe(true)

        // Скрываем слайдер
        root.style.display = 'none'
        expect(slider.visibility?.check()).toBe(false)

        // Пытаемся переключить слайд (не должно сработать)
        slider.scrollTo(1, instant)
        expect(slider.activeIndex).toBe(0)
        expect(bullets[0].classList.contains('tvist-v1__bullet--active')).toBe(true)
        expect(bullets[1].classList.contains('tvist-v1__bullet--active')).toBe(false)

        // Показываем слайдер
        root.style.display = 'block'
        expect(slider.visibility?.check()).toBe(true)

        // Теперь переключаем слайд
        slider.scrollTo(1, instant)
        expect(slider.activeIndex).toBe(1)

        // Буллеты должны обновиться
        expect(bullets[0].classList.contains('tvist-v1__bullet--active')).toBe(false)
        expect(bullets[1].classList.contains('tvist-v1__bullet--active')).toBe(true)
      }
    )

    it('не должен переключать слайды при клике на буллет пагинации когда слайдер скрыт', () => {
      slider = new Tvist(root, {
        visibility: true,
        pagination: { clickable: true },
      })

      const pagination = root.querySelector('.tvist-v1__pagination')

      expect(pagination).not.toBeNull()

      const bullets = pagination!.querySelectorAll('.tvist-v1__bullet') as NodeListOf<HTMLElement>

      expect(slider.activeIndex).toBe(0)

      // Скрываем слайдер
      root.style.display = 'none'
      expect(slider.visibility?.check()).toBe(false)

      // Кликаем на второй буллет
      bullets[1].click()

      // Слайд НЕ должен переключиться
      expect(slider.activeIndex).toBe(0)
    })

    it('не должен эмитить события переключения слайдов когда слайдер скрыт', () => {
      const onSlideChange = vi.fn()

      slider = new Tvist(root, {
        visibility: true,
        on: {
          slideChange: onSlideChange,
        },
      })

      // Скрываем слайдер
      root.style.display = 'none'
      expect(slider.visibility?.check()).toBe(false)

      // Пытаемся переключить слайд
      slider.scrollTo(1)

      // События НЕ должны эмититься
      expect(onSlideChange).not.toHaveBeenCalled()
    })
  })
})

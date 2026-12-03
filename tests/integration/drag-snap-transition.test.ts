import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getRuntime } from '@core/runtime'
import { Tvist } from '@core/Tvist'
import { createMouseEvent, createSliderFixture, simulateDrag, type SliderFixture } from '../fixtures'

describe('Drag snap transition', () => {
  let fixture: SliderFixture
  let slider: Tvist
  let originalWidth: number

  beforeEach(() => {
    originalWidth = window.innerWidth
    window.innerWidth = 1200
    vi.useFakeTimers()
    fixture = createSliderFixture({ slidesCount: 3, width: 800 })
  })

  afterEach(() => {
    slider.destroy()
    fixture.cleanup()
    window.innerWidth = originalWidth
    vi.useRealTimers()
  })

  async function releaseDrag(deltaX: number) {
    const drag = simulateDrag({
      element: fixture.root,
      startX: 500,
      deltaX,
      duration: 100,
      releaseDelay: 250,
    })
    await vi.advanceTimersByTimeAsync(350)
    await drag
  }

  it.each([
    { deltaX: -300, index: 1 },
    { deltaX: -60, index: 0 },
  ])('uses the 400ms curve when snapping to slide $index', async ({ deltaX, index }) => {
    slider = new Tvist(fixture.root)

    await releaseDrag(deltaX)

    expect(slider.activeIndex).toBe(index)
    expect(slider.container.style.transition).toBe(
      'transform 400ms cubic-bezier(0.42, 0.65, 0.27, 0.99)',
    )
  })

  it('respects explicit speed on construction and through updateOptions', async () => {
    slider = new Tvist(fixture.root, { speed: 300 })
    await releaseDrag(-300)
    expect(slider.container.style.transition).toContain('transform 300ms')

    slider.scrollTo(0, true)
    slider.updateOptions({ speed: 0 })
    await releaseDrag(-300)
    expect(slider.activeIndex).toBe(1)
    expect(slider.container.style.transition).toBe('')

    slider.updateOptions({ speed: undefined })
    slider.prev()
    expect(slider.activeIndex).toBe(0)
    expect(slider.container.style.transition).toContain('transform 400ms')
  })

  it('uses the active breakpoint speed and restores the default when leaving it', async () => {
    window.innerWidth = 600
    slider = new Tvist(fixture.root, { breakpoints: { 767: { speed: 300 } } })
    await releaseDrag(-300)
    expect(slider.container.style.transition).toContain('transform 300ms')

    window.innerWidth = 1200
    await vi.advanceTimersByTimeAsync(500)
    slider.scrollTo(0, true)
    await releaseDrag(-300)
    expect(slider.container.style.transition).toContain('transform 400ms')
  })

  it('continues a centered drag from the interrupted transition position', async () => {
    slider = new Tvist(fixture.root, { center: true, peek: 100 })
    await releaseDrag(-300)
    await vi.advanceTimersByTimeAsync(100)

    fixture.root.dispatchEvent(createMouseEvent('mousedown', { clientX: 500, clientY: 100 }))
    const location = getRuntime(slider).__tvistInternal_engine.__tvistInternal_location
    const heldPosition = location.get()
    document.dispatchEvent(createMouseEvent('mousemove', { clientX: 476, clientY: 100 }))

    expect(location.get()).toBeCloseTo(heldPosition - 24)
    document.dispatchEvent(createMouseEvent('mouseup', { clientX: 476, clientY: 100 }))
  })
})

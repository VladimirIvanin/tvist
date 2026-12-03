import { getRuntime } from '../../src/core/runtime'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Tvist } from '@core/Tvist'
import { TVIST_CLASSES } from '@core/constants'
import '@modules/loop'
import '@modules/navigation'
import '@modules/pagination'
import '@modules/autoplay'
import '@modules/drag'
import { createMouseEvent, createSliderFixture, type SliderFixture } from '../fixtures'

describe('Loop rapid navigation', () => {
  let fixture: SliderFixture
  let slider: Tvist
  let prev: HTMLButtonElement
  let next: HTMLButtonElement

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
    fixture = createSliderFixture({ slidesCount: 3, width: 800 })
    prev = document.createElement('button')
    prev.className = TVIST_CLASSES.arrowPrev
    next = document.createElement('button')
    next.className = TVIST_CLASSES.arrowNext
    const pagination = document.createElement('div')
    pagination.className = TVIST_CLASSES.pagination
    fixture.root.append(prev, next, pagination)

    slider = new Tvist(fixture.root, {
      perPage: 1,
      speed: 300,
      loop: true,
      autoplay: { delay: 2600, pauseOnHover: true },
      arrows: true,
      pagination: true,
    })
  })

  afterEach(() => {
    slider?.destroy()
    fixture.cleanup()
    vi.useRealTimers()
  })

  it.each(['prev', 'next'] as const)(
    'keeps the viewport covered during repeated %s clicks and resumes autoplay',
    async (direction) => {
      fixture.root.dispatchEvent(new MouseEvent('mouseenter'))
      const button = direction === 'prev' ? prev : next
      const ended = vi.fn()
      slider.on('transitionEnd', ended)

      for (let i = 0; i < 60; i++) {
        button.click()
        const position = getRuntime(slider).engine.location.get()
        expect(position).toBeLessThanOrEqual(0)
        expect(position).toBeGreaterThanOrEqual(getRuntime(slider).engine.getMaxScrollPosition())
        await vi.advanceTimersByTimeAsync(20)
      }

      expect(ended).toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(600)
      const expectedIndices = direction === 'prev' ? [2, 1, 0, 2, 1] : [1, 2, 0, 1, 2]
      expect(ended.mock.calls.map(([index]) => index)).toEqual(expectedIndices)
      expect(getRuntime(slider).engine.animator.isAnimating()).toBe(false)
      expect(getRuntime(slider).engine.location.get()).toBe(getRuntime(slider).engine.target.get())
      const bullets = fixture.root.querySelectorAll(`.${TVIST_CLASSES.bullet}`)
      expect(bullets[slider.realIndex]?.classList.contains(TVIST_CLASSES.bulletActive)).toBe(true)

      const previousIndex = slider.realIndex
      fixture.root.dispatchEvent(new MouseEvent('mouseleave'))
      await vi.advanceTimersByTimeAsync(3000)
      expect(slider.realIndex).toBe((previousIndex + 1) % 3)
      expect(getRuntime(slider).engine.animator.isAnimating()).toBe(false)
    }
  )

  it('finishes the transition before following the latest arrow direction', async () => {
    const ended = vi.fn()
    slider.on('transitionEnd', ended)

    prev.click()
    await vi.advanceTimersByTimeAsync(60)
    prev.click()
    next.click()

    expect(slider.realIndex).toBe(2)
    await vi.advanceTimersByTimeAsync(240)
    expect(ended.mock.calls).toEqual([[2]])
    expect(slider.realIndex).toBe(0)
    await vi.advanceTimersByTimeAsync(300)
    expect(ended.mock.calls).toEqual([[2], [0]])
    expect(getRuntime(slider).engine.animator.isAnimating()).toBe(false)
    expect(getRuntime(slider).engine.location.get()).toBe(getRuntime(slider).engine.target.get())
  })

  it.each([
    ['prev', 'button'],
    ['prev', 'icon'],
    ['next', 'button'],
    ['next', 'icon'],
  ] as const)('finishes both steps after a repeat %s press on the %s', async (direction, targetType) => {
    const button = direction === 'prev' ? prev : next
    const firstIndex = direction === 'prev' ? 2 : 1
    const secondIndex = direction === 'prev' ? 1 : 2
    const events: string[] = []
    slider.on('transitionStart', index => events.push(`start ${index}`))
    slider.on('transitionEnd', index => events.push(`end ${index}`))
    slider.on('slideChangeEnd', index => events.push(`changeEnd ${index}`))

    button.click()
    await vi.advanceTimersByTimeAsync(60)
    const position = getRuntime(slider).engine.location.get()
    const stop = vi.spyOn(getRuntime(slider).engine.animator, 'stop')
    const target = targetType === 'button' ? button : button.querySelector('svg path')!

    target.dispatchEvent(createMouseEvent('mousedown', { clientX: 100, clientY: 100 }))
    expect(getRuntime(slider).engine.animator.isAnimating()).toBe(true)
    await vi.advanceTimersByTimeAsync(60)
    expect(getRuntime(slider).engine.location.get()).not.toBe(position)
    target.dispatchEvent(createMouseEvent('mouseup', { clientX: 100, clientY: 100 }))
    button.click()

    expect(stop).not.toHaveBeenCalled()
    expect(slider.realIndex).toBe(firstIndex)
    await vi.advanceTimersByTimeAsync(180)
    expect(slider.realIndex).toBe(secondIndex)
    expect(getRuntime(slider).engine.animator.isAnimating()).toBe(true)
    await vi.advanceTimersByTimeAsync(300)
    expect(events).toEqual([
      `start ${firstIndex}`,
      `end ${firstIndex}`,
      `changeEnd ${firstIndex}`,
      `start ${secondIndex}`,
      `end ${secondIndex}`,
      `changeEnd ${secondIndex}`,
    ])
    expect(getRuntime(slider).engine.animator.isAnimating()).toBe(false)
  })

  it('ignores pointer presses on pagination content for drag and holdToPause', async () => {
    slider.updateOptions({ holdToPause: true })
    next.click()
    await vi.advanceTimersByTimeAsync(60)
    const stop = vi.spyOn(getRuntime(slider).engine.animator, 'stop')
    const hold = vi.fn()
    slider.on('longPressStart', hold)
    const bullet = fixture.root.querySelector(`.${TVIST_CLASSES.bullet}`)!
    const label = document.createElement('span')
    bullet.appendChild(label)

    label.dispatchEvent(createMouseEvent('mousedown', { clientX: 100, clientY: 100 }))
    await vi.advanceTimersByTimeAsync(120)
    expect(getRuntime(slider).engine.animator.isAnimating()).toBe(true)
    expect(stop).not.toHaveBeenCalled()
    expect(hold).not.toHaveBeenCalled()
    label.dispatchEvent(createMouseEvent('mouseup', { clientX: 100, clientY: 100 }))
    await vi.advanceTimersByTimeAsync(120)
    expect(getRuntime(slider).engine.animator.isAnimating()).toBe(false)
  })

  it.each(['prev', 'next'] as const)(
    'defers exactly one %s when the position reaches the target before the completion callback',
    async (direction) => {
      const button = direction === 'prev' ? prev : next
      const ended = vi.fn()
      slider.on('transitionEnd', ended)
      button.click()
      const index = slider.realIndex

      // The browser clock can reach the transition deadline before its timer is dispatched.
      const clock = vi.spyOn(performance, 'now').mockReturnValue(300)
      expect(getRuntime(slider).engine.location.get()).toBe(getRuntime(slider).engine.target.get())
      expect(getRuntime(slider).engine.animator.isAnimating()).toBe(true)
      for (let i = 0; i < 10; i++) button.click()
      expect(slider.realIndex).toBe(index)

      clock.mockRestore()
      await vi.advanceTimersByTimeAsync(300)
      expect(ended).toHaveBeenCalledTimes(1)
      await vi.advanceTimersByTimeAsync(600)
      expect(ended.mock.calls).toEqual(direction === 'prev' ? [[2], [1]] : [[1], [2]])
      expect(getRuntime(slider).engine.animator.isAnimating()).toBe(false)
    }
  )

  it('defers a direction change until completion even after the track has reached its target', async () => {
    next.click()
    const clock = vi.spyOn(performance, 'now').mockReturnValue(300)
    next.click()
    prev.click()

    expect(slider.realIndex).toBe(1)
    clock.mockRestore()
    await vi.advanceTimersByTimeAsync(600)
    expect(slider.realIndex).toBe(0)
  })

  it('defers arrow clicks only', async () => {
    slider.next()
    slider.next()

    await vi.advanceTimersByTimeAsync(600)
    expect(slider.realIndex).toBe(1)
  })

  it('discards the deferred step when scrollTo replaces the transition', async () => {
    next.click()
    next.click()
    slider.scrollTo(0)

    await vi.advanceTimersByTimeAsync(600)
    expect(slider.realIndex).toBe(0)
  })

  it('allows every step when transitions are instant', () => {
    slider.updateOptions({ speed: 0 })
    for (let i = 1; i <= 10; i++) {
      prev.click()
      expect(slider.realIndex).toBe(((3 - i) % 3 + 3) % 3)
    }
    expect(getRuntime(slider).engine.animator.isAnimating()).toBe(false)
  })

  it('defers repeated arrow clicks during transitions without loop', async () => {
    slider.updateOptions({ loop: false })
    const ended = vi.fn()
    slider.on('transitionEnd', ended)

    next.click()
    await vi.advanceTimersByTimeAsync(20)
    next.click()

    expect(slider.realIndex).toBe(1)
    await vi.advanceTimersByTimeAsync(280)
    expect(ended.mock.calls).toEqual([[1]])
    expect(slider.realIndex).toBe(2)
    await vi.advanceTimersByTimeAsync(300)
    expect(ended.mock.calls).toEqual([[1], [2]])
    expect(getRuntime(slider).engine.animator.isAnimating()).toBe(false)
  })

  it('does not interrupt a transition on a press inside a custom arrow', async () => {
    slider.destroy()
    prev.className = 'promo-slider__arrow-prev'
    next.className = 'promo-slider__arrow-next'
    const icon = document.createElement('span')
    next.appendChild(icon)
    slider = new Tvist(fixture.root, {
      loop: { enabled: false, withClones: true },
      arrows: { prev, next },
      center: true,
      peek: 150,
      gap: 80,
      speed: 300,
    })
    const ended = vi.fn()
    slider.on('transitionEnd', ended)

    next.click()
    await vi.advanceTimersByTimeAsync(60)
    const animator = getRuntime(slider).engine.animator
    const stop = vi.spyOn(animator, 'stop')

    icon.dispatchEvent(createMouseEvent('mousedown', { clientX: 100, clientY: 100 }))
    expect(animator.isAnimating()).toBe(true)
    icon.dispatchEvent(createMouseEvent('mouseup', { clientX: 100, clientY: 100 }))
    icon.click()
    expect(stop).not.toHaveBeenCalled()
    expect(slider.realIndex).toBe(1)

    await vi.advanceTimersByTimeAsync(540)
    expect(ended.mock.calls).toEqual([[1], [2]])
    expect(animator.isAnimating()).toBe(false)
  })
})

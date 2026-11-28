import { describe, expect, it } from 'vitest'
import { companionModelOpacity, companionModelTransform } from './modelMath'

describe('companion model opacity', () => {
  it('fades in and out within the shared homepage progress range', () => {
    expect(companionModelOpacity(-1)).toBe(0)
    expect(companionModelOpacity(0)).toBeGreaterThan(0)
    expect(companionModelOpacity(0.24)).toBeGreaterThan(0)
    expect(companionModelOpacity(0.6)).toBeGreaterThan(companionModelOpacity(0.24))
    expect(companionModelOpacity(1)).toBe(0)
  })
})

describe('companion model transform', () => {
  it('keeps desktop and mobile placement bounded', () => {
    const desktop = companionModelTransform(0.4, 1440, false)
    const mobile = companionModelTransform(0.4, 390, false)
    const narrowMobile = companionModelTransform(0.4, 320, false)

    expect(desktop.position.x).toBeGreaterThan(0)
    expect(desktop.position.x).toBeLessThan(2.4)
    expect(mobile.position.x).toBeGreaterThan(0)
    expect(mobile.position.x).toBeLessThanOrEqual(0.42)
    expect(mobile.scale).toBeLessThanOrEqual(0.2)
    expect(narrowMobile.position.x).toBe(mobile.position.x)
    expect(narrowMobile.scale).toBe(mobile.scale)
    expect(mobile.scale).toBeLessThan(desktop.scale)
  })

  it('reduces continuous motion while preserving a visible scale', () => {
    const normal = companionModelTransform(0.55, 1440, false)
    const reduced = companionModelTransform(0.55, 1440, true)

    expect(Math.abs(reduced.rotation.x)).toBeLessThanOrEqual(Math.abs(normal.rotation.x))
    expect(Math.abs(reduced.rotation.y)).toBeLessThanOrEqual(Math.abs(normal.rotation.y))
    expect(reduced.scale).toBeGreaterThan(0)
    expect(reduced.scale).toBeLessThanOrEqual(normal.scale)
  })

  it('reverses continuously when progress moves backward', () => {
    const forward = companionModelTransform(0.7, 1440, false)
    const backward = companionModelTransform(0.3, 1440, false)

    expect(backward.position.x).toBeLessThan(forward.position.x)
    expect(backward.rotation.y).not.toBe(forward.rotation.y)
  })
})

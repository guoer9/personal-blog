import { describe, expect, it } from 'vitest'
import { clamp, damp, MotionEnergy, qualityProfile, resolveMotionStage, sceneMood, sceneMoodAt, springStep } from './motion'

describe('damp', () => {
  it('is effectively independent of frame subdivision', () => {
    const wholeStep = damp(10, 0, 6, 1 / 30)
    const firstHalf = damp(10, 0, 6, 1 / 60)
    const twoHalfSteps = damp(firstHalf, 0, 6, 1 / 60)

    expect(twoHalfSteps).toBeCloseTo(wholeStep, 12)
  })

  it('keeps the current value when elapsed time is zero or negative', () => {
    expect(damp(2, 10, 6, 0)).toBe(2)
    expect(damp(2, 10, 6, -1)).toBe(2)
  })

  it('falls back safely when a numeric input is not finite', () => {
    expect(damp(Number.NaN, 5, 6, 1 / 60)).toBe(5)
    expect(damp(5, Number.NaN, 6, 1 / 60)).toBe(5)
    expect(damp(5, 10, Number.NaN, 1 / 60)).toBe(5)
  })

  it('moves toward the target without overshooting it', () => {
    const next = damp(10, 0, 4, 0.25)

    expect(next).toBeGreaterThan(0)
    expect(next).toBeLessThan(10)
  })
})

describe('MotionEnergy', () => {
  it('turns pointer or scroll speed into a bounded visual impulse', () => {
    const pointerEnergy = new MotionEnergy()

    pointerEnergy.pulse(0.6, 0.5, 1.2)
    expect(pointerEnergy.advance(1000)).toBeCloseTo(1, 12)

    const scrollEnergy = new MotionEnergy()
    scrollEnergy.pulse(0.12, 0.1, 1.5)
    expect(scrollEnergy.advance(1000)).toBeCloseTo(0.8, 12)
  })

  it('keeps the strongest recent input and decays independently of frame subdivision', () => {
    const oneFrame = new MotionEnergy()
    const manyFrames = new MotionEnergy()
    oneFrame.pulse(0.3, 0.5, 1.2)
    manyFrames.pulse(0.3, 0.5, 1.2)

    const afterOneSecond = oneFrame.advance(0)
    const oneSecondLater = oneFrame.advance(1000)
    manyFrames.advance(0)
    for (let time = 1000 / 60; time <= 1000; time += 1000 / 60) {
      manyFrames.advance(time)
    }

    expect(afterOneSecond).toBeCloseTo(0.5, 12)
    expect(oneSecondLater).toBeCloseTo(manyFrames.advance(1000), 12)
  })

  it('ignores invalid samples and resets between scene lifetimes', () => {
    const energy = new MotionEnergy()
    energy.pulse(10, 0, 1)
    energy.pulse(Number.NaN, 1, 1)
    expect(energy.advance(0)).toBe(0)

    energy.pulse(0.4, 0.5, 1)
    expect(energy.advance(0)).toBeCloseTo(0.8, 12)
    energy.reset()
    expect(energy.advance(100)).toBe(0)
  })
})

describe('clamp', () => {
  it('keeps values inside the inclusive bounds', () => {
    expect(clamp(-2, -1, 1)).toBe(-1)
    expect(clamp(0, -1, 1)).toBe(0)
    expect(clamp(3, -1, 1)).toBe(1)
  })
})

describe('resolveMotionStage', () => {
  it('keeps a distinct visual state for each part of the homepage story', () => {
    expect(resolveMotionStage(0)).toBe('idea')
    expect(resolveMotionStage(0.28)).toBe('writing')
    expect(resolveMotionStage(0.62)).toBe('projects')
    expect(resolveMotionStage(0.84)).toBe('signal')
  })

  it('clamps progress outside the narrative range', () => {
    expect(resolveMotionStage(-1)).toBe('idea')
    expect(resolveMotionStage(2)).toBe('signal')
  })
})

describe('continuous story motion', () => {
  it('keeps the scene mood continuous at every stage boundary', () => {
    for (const boundary of [0.18, 0.48, 0.78]) {
      const before = sceneMoodAt(boundary - 0.0001)
      const after = sceneMoodAt(boundary + 0.0001)

      expect(Math.abs(after.scale - before.scale)).toBeLessThan(0.002)
      expect(Math.abs(after.rotationSpeed - before.rotationSpeed)).toBeLessThan(0.002)
    }
  })
})

describe('springStep', () => {
  it('settles the value while preserving momentum over small frames', () => {
    const first = springStep({ value: 0, velocity: 0 }, 100, 1 / 60)
    const second = springStep(first, 100, 1 / 60)

    expect(first.value).toBeGreaterThan(0)
    expect(second.value).toBeGreaterThan(first.value)
    expect(second.velocity).toBeGreaterThan(0)
  })

  it('returns a stable identical state for an invalid frame delta', () => {
    const state = { value: 20, velocity: -3 }
    expect(springStep(state, 0, 0)).toEqual(state)
  })
})

describe('qualityProfile', () => {
  it('uses a lighter scene on narrow or low-core devices', () => {
    expect(qualityProfile(390, 8).detail).toBe(3)
    expect(qualityProfile(1440, 2).detail).toBe(3)
    expect(qualityProfile(1440, 8).detail).toBe(4)
  })

  it('never raises the device pixel ratio above a bounded budget', () => {
    expect(qualityProfile(390, 8).pixelRatioCap).toBe(1.25)
    expect(qualityProfile(1440, 8).pixelRatioCap).toBe(1.75)
  })
})

describe('sceneMood', () => {
  it('keeps a coherent colour and form language across the story stages', () => {
    const idea = sceneMood('idea')
    const writing = sceneMood('writing')
    const projects = sceneMood('projects')
    const signal = sceneMood('signal')

    expect(idea.lightness).toBeGreaterThan(writing.lightness)
    expect(writing.rotationSpeed).toBeGreaterThan(idea.rotationSpeed)
    expect(projects.particleLift).toBe(signal.particleLift)
    expect(signal.scale).toBeLessThan(projects.scale)
  })
})

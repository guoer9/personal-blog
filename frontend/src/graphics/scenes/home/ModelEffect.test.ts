// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Mesh, MeshBasicMaterial, Scene } from 'three'
import { createVisualState } from '../../runtime/VisualState'
import type { SceneContext } from '../../runtime/types'
import { createModelEffect } from './ModelEffect'

function createContext() {
  const canvas = document.createElement('canvas')
  const renderCalls: Array<{ scene: Scene; autoClear: boolean; camera: unknown }> = []
  const renderer = {
    domElement: canvas,
    autoClear: true,
    clear: vi.fn(),
    render(scene: Scene, camera: unknown) {
      renderCalls.push({ scene, autoClear: this.autoClear, camera })
    },
  }
  return { renderer, renderCalls, context: { renderer } as unknown as SceneContext }
}

afterEach(() => { vi.restoreAllMocks() })

describe('procedural companion model effect', () => {
  it('builds a ready model and appends it without clearing the existing frame', () => {
    const { context, renderer, renderCalls } = createContext()
    const effect = createModelEffect(context)

    expect(renderer.domElement.dataset.companionModelState).toBe('ready')
    effect.resize(1200, 800, 2)
    effect.update(createVisualState({ viewportWidth: 1200, viewportHeight: 800, dpr: 2 }), 0.55, {
      bass: 0.4, mid: 0.3, treble: 0.2, energy: 0.5, active: true,
    })
    effect.render()

    expect(renderCalls).toHaveLength(1)
    expect(renderCalls[0]?.autoClear).toBe(false)
    expect(renderer.clear).toHaveBeenCalledWith(false, true, false)
    expect(renderer.autoClear).toBe(true)
    const meshes: Mesh[] = []
    renderCalls[0]!.scene.traverse((object) => { if (object instanceof Mesh) meshes.push(object) })
    expect(meshes.length).toBeGreaterThan(3)
    expect(meshes.some((mesh) => mesh.material && !Array.isArray(mesh.material) && mesh.material.opacity > 0)).toBe(true)
    expect(renderer.domElement.dataset.companionModelEnergy).toBe('0.5000')

    effect.update(createVisualState({ viewportWidth: 1200, viewportHeight: 800, dpr: 2 }), 0)
    const outerRing = renderCalls[0]!.scene.getObjectByName('companion-model-ring-2') as Mesh
    expect((outerRing.material as MeshBasicMaterial).opacity).toBeGreaterThan(0.2)
    effect.dispose()
  })

  it('keeps placement continuous when shared homepage progress reverses', () => {
    const { context, renderCalls } = createContext()
    const effect = createModelEffect(context)
    const visual = createVisualState({ viewportWidth: 1440, viewportHeight: 900 })

    effect.resize(1440, 900, 1)
    effect.update(visual, 0.7)
    effect.render()
    const root = renderCalls[0]!.scene.getObjectByName('companion-model-root')!
    const forwardX = root.position.x
    effect.update(visual, 0.3)
    effect.render()

    expect(root.position.x).toBeLessThan(forwardX)
    expect(renderCalls).toHaveLength(2)
    effect.dispose()
  })

  it('stops rendering and marks the canvas disposed after cleanup', () => {
    const { context, renderer, renderCalls } = createContext()
    const effect = createModelEffect(context)
    effect.resize(390, 844, 2)
    effect.update(createVisualState({ viewportWidth: 390, viewportHeight: 844, reducedMotion: true }), 0.5)
    effect.dispose()
    effect.render()

    expect(renderCalls).toHaveLength(0)
    expect(renderer.domElement.dataset.companionModelState).toBe('disposed')
  })
})

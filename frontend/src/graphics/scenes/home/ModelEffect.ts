import {
  AdditiveBlending,
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  Scene,
  TorusGeometry,
} from 'three'
import { companionModelConfig } from '@/data/stageModels'
import type { AudioFeatures } from '@/audio/performanceAudio'
import { companionModelOpacity, companionModelTransform } from './modelMath'
import { disposeSceneResources } from '../sceneResources'
import type { SceneContext, VisualState } from '../../runtime/types'

export interface ModelEffectController {
  update(visualState: Readonly<VisualState>, sceneProgress: number, audio?: Readonly<AudioFeatures>): void
  resize(width: number, height: number, dpr: number): void
  render(): void
  dispose(): void
}

type ModelRenderer = SceneContext['renderer'] & { autoClear?: boolean }

function normalizedAudio(value: number | undefined): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value ?? 0)) : 0
}

function setMaterialOpacity(material: MeshBasicMaterial | MeshStandardMaterial, opacity: number): void {
  const boundedOpacity = Math.min(1, Math.max(0, opacity))
  material.opacity = boundedOpacity
  material.transparent = boundedOpacity < 0.999
}

export function createModelEffect(context: SceneContext): ModelEffectController {
  const renderer = context.renderer as ModelRenderer
  const canvas = renderer.domElement
  const scene = new Scene()
  const camera = new PerspectiveCamera(28, 1, 0.1, 100)
  camera.position.set(0, 0.05, 6.4)

  const root = new Group()
  root.name = 'companion-model-root'
  scene.add(root)

  const darkMaterial = new MeshStandardMaterial({
    color: 0x304252,
    emissive: 0x101d28,
    emissiveIntensity: 1.05,
    metalness: 0.58,
    roughness: 0.3,
    transparent: true,
    opacity: 0.56,
  })
  const accentMaterial = new MeshStandardMaterial({
    color: companionModelConfig.accentColor,
    emissive: companionModelConfig.accentColor,
    emissiveIntensity: 0.8,
    metalness: 0.2,
    roughness: 0.26,
    transparent: true,
    opacity: 0.5,
  })
  const edgeMaterial = new MeshBasicMaterial({
    color: companionModelConfig.edgeColor,
    transparent: true,
    opacity: 0.38,
    blending: AdditiveBlending,
    depthWrite: false,
  })

  const pedestal = new Mesh(new CylinderGeometry(0.52, 0.68, 0.16, 6), darkMaterial)
  pedestal.position.y = -0.86
  root.add(pedestal)

  const spine = new Mesh(new OctahedronGeometry(0.54, 1), darkMaterial)
  spine.rotation.set(0.18, 0.2, 0.12)
  root.add(spine)

  const innerSignal = new Mesh(new TorusGeometry(0.34, 0.025, 6, 36), accentMaterial)
  innerSignal.rotation.x = Math.PI / 2
  innerSignal.position.z = 0.14
  root.add(innerSignal)

  const rings = [0.68, 0.83, 0.98].map((radius, index) => {
    const ring = new Mesh(new TorusGeometry(radius, 0.014, 5, 48), edgeMaterial)
    ring.name = `companion-model-ring-${index}`
    ring.rotation.set(index * 0.55, index * 0.28, index * 0.44)
    root.add(ring)
    return ring
  })

  const bars = Array.from({ length: 7 }, (_, index) => {
    const bar = new Mesh(new BoxGeometry(0.075, 0.24 + (index % 3) * 0.12, 0.075), accentMaterial)
    bar.name = `companion-model-bar-${index}`
    const angle = (index / 7) * Math.PI * 2
    bar.position.set(Math.cos(angle) * 0.47, -0.18 + Math.sin(angle * 2) * 0.08, Math.sin(angle) * 0.47)
    bar.rotation.z = angle * 0.24
    root.add(bar)
    return bar
  })

  const keyLight = new DirectionalLight(0xe6edff, 1.25)
  keyLight.position.set(-2, 2, 4)
  scene.add(keyLight, new HemisphereLight(0xeff5ff, 0x0b1117, 0.85))

  let disposed = false
  let currentOpacity = 0
  let currentEnergy = 0
  let viewportWidth = 1
  let viewportHeight = 1

  canvas.dataset.companionModelState = 'ready'
  canvas.dataset.companionModelSource = companionModelConfig.source.kind

  return {
    update(visualState, sceneProgress, audio) {
      if (disposed) return
      const energy = normalizedAudio(audio?.energy)
      const bass = normalizedAudio(audio?.bass)
      const treble = normalizedAudio(audio?.treble)
      const progress = Number.isFinite(sceneProgress) ? sceneProgress : 0
      const transform = companionModelTransform(progress, viewportWidth, visualState.reducedMotion)
      currentOpacity = companionModelOpacity(progress)
      currentEnergy += (energy - currentEnergy) * Math.min(1, Math.max(0, visualState.deltaSeconds * 8))
      root.position.set(
        transform.position.x + visualState.pointerX * 0.08,
        transform.position.y + visualState.pointerY * 0.05,
        transform.position.z,
      )
      root.rotation.set(
        transform.rotation.x + visualState.pointerY * 0.08,
        transform.rotation.y + visualState.pointerX * 0.12,
        transform.rotation.z,
      )
      root.scale.setScalar(transform.scale * (1 + currentEnergy * 0.045))
      root.visible = currentOpacity > 0.001

      const baseOpacity = currentOpacity * (0.72 + currentEnergy * 0.28)
      setMaterialOpacity(darkMaterial, baseOpacity * 0.88)
      setMaterialOpacity(accentMaterial, baseOpacity * (1.2 + bass * 0.2))
      setMaterialOpacity(edgeMaterial, baseOpacity * (1.7 + treble * 0.2))
      accentMaterial.emissiveIntensity = 0.55 + currentEnergy * 1.6

      rings.forEach((ring, index) => {
        ring.rotation.x += (0.0012 + energy * 0.0022) * (index + 1)
        ring.rotation.y -= (0.0007 + treble * 0.0014) * (index + 1)
      })
      bars.forEach((bar, index) => {
        const targetScale = 0.82 + bass * (0.32 + (index % 3) * 0.08)
        bar.scale.y += (targetScale - bar.scale.y) * Math.min(1, Math.max(0, visualState.deltaSeconds * 9))
      })

      canvas.dataset.companionModelProgress = Math.min(1, Math.max(0, progress)).toFixed(4)
      canvas.dataset.companionModelOpacity = currentOpacity.toFixed(4)
      canvas.dataset.companionModelEnergy = energy.toFixed(4)
    },
    resize(width, height, _dpr) {
      if (disposed) return
      viewportWidth = Number.isFinite(width) ? Math.max(1, width) : 1
      viewportHeight = Number.isFinite(height) ? Math.max(1, height) : 1
      camera.aspect = viewportWidth / viewportHeight
      camera.updateProjectionMatrix()
    },
    render() {
      if (disposed || !root.visible || currentOpacity <= 0.001) return
      const previousAutoClear = renderer.autoClear
      renderer.autoClear = false
      try {
        // The sphere's final fullscreen composite fills the default depth buffer.
        renderer.clear?.(false, true, false)
        renderer.render(scene, camera)
      } finally {
        renderer.autoClear = previousAutoClear
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      disposeSceneResources(scene)
      scene.clear()
      canvas.dataset.companionModelState = 'disposed'
      delete canvas.dataset.companionModelProgress
      delete canvas.dataset.companionModelOpacity
      delete canvas.dataset.companionModelEnergy
    },
  }
}

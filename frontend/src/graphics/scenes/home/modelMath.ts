import { companionModelConfig } from '@/data/stageModels'

export interface CompanionModelTransform {
  readonly position: { readonly x: number; readonly y: number; readonly z: number }
  readonly rotation: { readonly x: number; readonly y: number; readonly z: number }
  readonly scale: number
}

function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const normalized = Math.min(1, Math.max(0, (value - edge0) / Math.max(0.0001, edge1 - edge0)))
  return normalized * normalized * (3 - 2 * normalized)
}

export function companionModelOpacity(progress: number): number {
  if (!Number.isFinite(progress) || progress < 0) return 0
  const normalized = clamp01(progress)
  const exit = 1 - smoothstep(0.82, 1, normalized)
  const entrance = smoothstep(0, 0.42, normalized)
  return (0.22 + entrance * 0.42) * exit
}

export function companionModelTransform(progress: number, viewportWidth: number, reducedMotion: boolean): CompanionModelTransform {
  const normalized = clamp01(progress)
  const narrow = Number.isFinite(viewportWidth) && viewportWidth <= 700
  const travel = smoothstep(0.1, 0.72, normalized)
  const motionScale = reducedMotion ? companionModelConfig.reducedMotionScale : 1
  const baseX = narrow ? 0.4 : companionModelConfig.basePosition.x
  const travelX = narrow ? 0.02 : 0.38
  const baseScale = narrow ? 0.2 : companionModelConfig.baseScale
  const rotationAmount = motionScale * (0.06 + travel * 0.1)

  return {
    position: {
      x: baseX + travel * travelX,
      y: companionModelConfig.basePosition.y - travel * 0.08,
      z: companionModelConfig.basePosition.z + travel * 0.12,
    },
    rotation: {
      x: companionModelConfig.baseRotation.x + rotationAmount,
      y: companionModelConfig.baseRotation.y - rotationAmount * 1.55,
      z: companionModelConfig.baseRotation.z + rotationAmount * 0.7,
    },
    scale: baseScale * motionScale,
  }
}

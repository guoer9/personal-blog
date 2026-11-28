export type StageModelSource = { kind: 'procedural'; id: 'resonance-totem' }

export interface StageModelConfig {
  readonly id: string
  readonly source: StageModelSource
  readonly basePosition: { readonly x: number; readonly y: number; readonly z: number }
  readonly baseRotation: { readonly x: number; readonly y: number; readonly z: number }
  readonly baseScale: number
  readonly accentColor: number
  readonly edgeColor: number
  readonly reducedMotionScale: number
}

export const companionModelConfig: StageModelConfig = {
  id: 'resonance-totem',
  source: { kind: 'procedural', id: 'resonance-totem' },
  basePosition: { x: 1.38, y: 0.08, z: 0.18 },
  baseRotation: { x: 0.12, y: -0.38, z: -0.08 },
  baseScale: 0.94,
  accentColor: 0xc7ff2e,
  edgeColor: 0x6f8fff,
  reducedMotionScale: 0.92,
}

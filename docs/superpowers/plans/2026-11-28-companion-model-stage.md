# Companion Model Stage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a reversible, procedural Three.js companion model to the existing homepage music stage while preserving the current sphere, shared renderer, audio response, and fallback behavior.

**Architecture:** Add a focused `ModelEffect` owned by `HomeScene`. The effect builds a low-poly resonance totem from existing Three.js primitives, renders it transparently after the liquid sphere and portrait composite, and maps shared visual state, scroll progress, and audio features to bounded motion. A future GLB can replace the procedural source through the model configuration boundary.

**Tech Stack:** Vue 3, TypeScript, Three.js 0.187, Vitest, existing `VisualRuntime` and `HomeScene` lifecycle.

**Spec:** `docs/superpowers/specs/2026-11-28-companion-model-stage-design.md`

## Global Constraints

- Reuse the existing single `WebGLRenderer` and `VisualRuntime` animation frame.
- Keep DOM responsible for text, navigation, playback, and accessibility.
- Preserve existing dirty worktree changes and modify only the companion-model scope.
- Keep model state reversible through a scoped local commit and an explicit file list.
- Keep WebGL failure, reduced motion, context loss, page hiding, route changes, and model initialization failure readable and usable.
- Use ASCII source files unless an existing file requires another character set.

## Review Focus

- Transparent rendering after the portrait and liquid pipelines must not clear the existing frame. Test renderer state restoration and `autoClear` handling.
- Model updates must remain continuous when scroll reverses and must stay bounded on narrow viewports. Test progress clamping and responsive placement.
- Audio features may be zero, inactive, or missing. Test the model remains visible and stable without audio.
- Disposal must release every geometry and material owned by the effect. Test repeated mount and dispose paths.
- Model changes must not intercept homepage pointer interactions or alter DOM layout. Verify through the existing HomeScene tests and a browser smoke check.

### Task 1: Define model configuration and motion math

**Files:**
- Create: `frontend/src/data/stageModels.ts`
- Create: `frontend/src/graphics/scenes/home/modelMath.ts`
- Test: `frontend/src/graphics/scenes/home/modelMath.test.ts`

**Interfaces:**
- Produces `companionModelConfig`, `companionModelTransform(progress, viewportWidth, reducedMotion)`, and `companionModelOpacity(progress)`.

- [x] Write failing tests for clamped opacity, responsive lateral placement, reduced-motion scale, and continuous progress reversal.
- [x] Run the focused test and verify the absent module fails as expected.
- [x] Implement the configuration and pure motion helpers with bounded values and no browser dependencies.
- [x] Rerun the focused test and verify 4 tests pass.

### Task 2: Implement the procedural companion model effect

**Files:**
- Create: `frontend/src/graphics/scenes/home/ModelEffect.ts`
- Test: `frontend/src/graphics/scenes/home/ModelEffect.test.ts`

**Interfaces:**
- Consumes the configuration and math helpers from Task 1.
- Produces `createModelEffect(context)` with `update(visualState, sceneProgress, audio)`, `resize(width, height, dpr)`, `render()`, and `dispose()`.

- [x] Write failing lifecycle tests for construction, transparent rendering without clearing, audio response, responsive resize, and disposal.
- [x] Run the focused test and verify it fails because `ModelEffect` is absent.
- [x] Implement a low-poly resonance totem using Three.js primitives, transparent materials, a local perspective camera, bounded audio response, and renderer-state restoration.
- [x] Rerun the focused test and verify 3 tests pass.

### Task 3: Integrate the effect into the homepage scene

**Files:**
- Modify: `frontend/src/graphics/scenes/home/HomeScene.ts`
- Test: `frontend/src/graphics/scenes/home/HomeScene.test.ts`

**Interfaces:**
- Consumes the model effect from Task 2 and existing `HomePageState.sceneProgress`.
- Produces the render order `liquid -> portrait -> companion model` and disposes the model with the scene.

- [x] Write a failing HomeScene test for model creation, state forwarding, render order, and disposal.
- [x] Run the focused HomeScene test and verify it fails before integration.
- [x] Wire `HomeScene` to create, update, resize, render, and dispose the model effect using existing homepage state.
- [x] Rerun HomeScene and model-focused tests. 17 tests pass.

### Task 4: Add asset documentation, browser verification, and rollback checkpoint

**Files:**
- Modify: `docs/content/music-performance-assets.md`
- Modify: `docs/superpowers/specs/2026-11-28-companion-model-stage-design.md`
- Modify: `docs/superpowers/plans/2026-11-28-companion-model-stage.md`

- [x] Document the procedural model as the current visual fixture and record the future GLB replacement boundary.
- [x] Run the frontend test suite, production build, bundle check, and `git diff --check`.
- [x] Start the frontend development server on an available port and inspect desktop and mobile homepage rendering in a real browser.
- [x] Verify model canvas state, nonblank rendering, scroll reversal, and no horizontal overflow.
- [x] Commit only the companion-model files and record the commit hash as the rollback checkpoint. Leave unrelated pre-existing changes untouched.

## Execution Record

- Focused model and HomeScene tests: 17 passed.
- Full frontend suite: 65 files / 518 tests passed.
- Production build: passed. Existing Vite large-chunk advisories remain.
- Bundle budget: passed with main JS gzip at approximately 62 kB.
- Browser checks: 1200px, 390px, and 320px viewports rendered `companionModelState=ready`, kept document width equal to viewport width, and returned progress from `0.1892` at `scrollY=900` to `0.0000` after returning to the top.
- The local API returned HTTP 500 for `/api/v1/works` during browser inspection, so the homepage showed its existing program-load error state. This was independent of the companion-model canvas and did not block model rendering.

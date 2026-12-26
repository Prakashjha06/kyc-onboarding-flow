// On-device image quality checks.
//
// Why: a blurry or glary ID photo usually fails verification on the server,
// and the user finds out minutes later (or never comes back). Checking the
// image in the browser takes ~10-30 ms and lets them retake it straight away.
//
// The pixel maths is in pure functions (no DOM) so it can be unit tested.

import type { Capture, CheckStatus, QualityCheck, QualityReport } from '../types'

export type CaptureKind = 'document' | 'selfie'

export const THRESHOLDS = {
  minSide: {
    document: { fail: 600, warn: 900 },
    selfie: { fail: 320, warn: 480 },
  },
  brightness: { darkFail: 50, darkWarn: 80, brightWarn: 200, brightFail: 225 },
  sharpness: { fail: 40, warn: 100 },
  glare: { warn: 0.03, fail: 0.08 },
  /** Images are scaled to this longest side before analysis, so scores are comparable. */
  analysisSide: 800,
}

export function toGray(rgba: Uint8ClampedArray, width: number, height: number): Float32Array {
  const gray = new Float32Array(width * height)
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    // Rec. 601 luma
    gray[i] = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2]
  }
  return gray
}

export function meanLuma(gray: Float32Array): number {
  let sum = 0
  for (let i = 0; i < gray.length; i++) sum += gray[i]
  return gray.length ? sum / gray.length : 0
}

/** Variance of the Laplacian: a standard, cheap focus measure. Low = blurry. */
export function laplacianVariance(gray: Float32Array, width: number, height: number): number {
  if (width < 3 || height < 3) return 0
  let sum = 0
  let sumSq = 0
  let n = 0
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x
      const lap = gray[i - width] + gray[i + width] + gray[i - 1] + gray[i + 1] - 4 * gray[i]
      sum += lap
      sumSq += lap * lap
      n++
    }
  }
  const mean = sum / n
  return sumSq / n - mean * mean
}

/** Share of pixels that are blown out to (almost) pure white. */
export function glareRatio(gray: Float32Array, cutoff = 250): number {
  let count = 0
  for (let i = 0; i < gray.length; i++) if (gray[i] >= cutoff) count++
  return gray.length ? count / gray.length : 0
}

export interface PixelInput {
  data: Uint8ClampedArray
  width: number
  height: number
}

const worst = (statuses: CheckStatus[]): CheckStatus =>
  statuses.includes('fail') ? 'fail' : statuses.includes('warn') ? 'warn' : 'pass'

export function analyzePixels(
  pixels: PixelInput,
  natural: { width: number; height: number },
  kind: CaptureKind,
): Omit<QualityReport, 'ms'> {
  const gray = toGray(pixels.data, pixels.width, pixels.height)
  const checks: QualityCheck[] = []

  // 1. Resolution (of the original file, not the analysis copy)
  const minSide = Math.min(natural.width, natural.height)
  const res = THRESHOLDS.minSide[kind]
  const resStatus: CheckStatus = minSide < res.fail ? 'fail' : minSide < res.warn ? 'warn' : 'pass'
  checks.push({
    id: 'resolution',
    label: 'Resolution',
    status: resStatus,
    value: `${natural.width}×${natural.height}`,
    hint:
      resStatus === 'pass'
        ? 'Enough detail to read the text.'
        : 'Too small to read reliably. Move closer or use the main camera.',
  })

  // 2. Brightness
  const luma = meanLuma(gray)
  const b = THRESHOLDS.brightness
  const brightStatus: CheckStatus =
    luma < b.darkFail || luma > b.brightFail ? 'fail' : luma < b.darkWarn || luma > b.brightWarn ? 'warn' : 'pass'
  checks.push({
    id: 'brightness',
    label: 'Lighting',
    status: brightStatus,
    value: `${Math.round((luma / 255) * 100)}%`,
    hint:
      brightStatus === 'pass'
        ? 'Lighting looks even.'
        : luma < b.darkWarn
          ? 'Too dark. Move somewhere brighter or face a window.'
          : 'Overexposed. Move away from direct light.',
  })

  // 3. Sharpness
  const sharp = laplacianVariance(gray, pixels.width, pixels.height)
  const s = THRESHOLDS.sharpness
  const sharpStatus: CheckStatus = sharp < s.fail ? 'fail' : sharp < s.warn ? 'warn' : 'pass'
  checks.push({
    id: 'sharpness',
    label: 'Focus',
    status: sharpStatus,
    value: String(Math.round(sharp)),
    hint: sharpStatus === 'pass' ? 'Text edges are sharp.' : 'Looks blurry. Hold steady and tap the screen to focus.',
  })

  // 4. Glare
  const glare = glareRatio(gray)
  const g = THRESHOLDS.glare
  const glareStatus: CheckStatus = glare > g.fail ? 'fail' : glare > g.warn ? 'warn' : 'pass'
  checks.push({
    id: 'glare',
    label: 'Glare',
    status: glareStatus,
    value: `${(glare * 100).toFixed(1)}%`,
    hint:
      glareStatus === 'pass'
        ? 'No bright reflections.'
        : 'Light is reflecting off the card. Tilt it slightly or turn off the flash.',
  })

  return { checks, verdict: worst(checks.map((c) => c.status)) }
}

/** Decodes an image file, scales it down, runs the checks and returns a ready-to-use capture. */
export async function analyzeImage(blob: Blob, name: string, kind: CaptureKind): Promise<Capture> {
  if (!blob.type.startsWith('image/')) throw new Error('That file is not an image. Upload a JPG, PNG or HEIC photo.')
  const started = performance.now()
  const bitmap = await createImageBitmap(blob)
  try {
    const scale = Math.min(1, THRESHOLDS.analysisSide / Math.max(bitmap.width, bitmap.height))
    const w = Math.max(1, Math.round(bitmap.width * scale))
    const h = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Your browser could not read the image.')
    ctx.drawImage(bitmap, 0, 0, w, h)
    const { data } = ctx.getImageData(0, 0, w, h)
    const report = analyzePixels({ data, width: w, height: h }, { width: bitmap.width, height: bitmap.height }, kind)
    return {
      url: URL.createObjectURL(blob),
      name,
      width: bitmap.width,
      height: bitmap.height,
      report: { ...report, ms: Math.round(performance.now() - started) },
    }
  } finally {
    bitmap.close()
  }
}

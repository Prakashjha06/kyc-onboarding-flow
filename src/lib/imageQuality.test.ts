import { describe, expect, it } from 'vitest'
import { analyzePixels, glareRatio, laplacianVariance, meanLuma, toGray } from './imageQuality'

function image(w: number, h: number, fn: (x: number, y: number) => number) {
  const data = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = fn(x, y)
      const p = (y * w + x) * 4
      data[p] = data[p + 1] = data[p + 2] = v
      data[p + 3] = 255
    }
  return { data, width: w, height: h }
}

const checker = (x: number, y: number) => ((x >> 2) + (y >> 2)) % 2 ? 40 : 200
const big = { width: 1600, height: 1000 }
const status = (r: ReturnType<typeof analyzePixels>, id: string) => r.checks.find((c) => c.id === id)!.status

describe('pixel helpers', () => {
  it('converts to luma', () => {
    const g = toGray(new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]), 2, 1)
    expect(Math.round(g[0])).toBe(255)
    expect(g[1]).toBe(0)
  })
  it('a flat image has zero sharpness', () => {
    const img = image(50, 50, () => 128)
    expect(laplacianVariance(toGray(img.data, 50, 50), 50, 50)).toBe(0)
  })
  it('a checkerboard is sharp', () => {
    const img = image(64, 64, checker)
    expect(laplacianVariance(toGray(img.data, 64, 64), 64, 64)).toBeGreaterThan(1000)
  })
  it('measures brightness and glare', () => {
    const g = toGray(image(10, 10, (x) => (x < 2 ? 255 : 100)).data, 10, 10)
    expect(glareRatio(g)).toBeCloseTo(0.2)
    expect(meanLuma(g)).toBeCloseTo(131, 0)
  })
})

describe('analyzePixels', () => {
  it('passes a sharp, well-lit, large image', () => {
    const r = analyzePixels(image(200, 120, checker), big, 'document')
    expect(r.verdict).toBe('pass')
  })
  it('fails a flat (blurry) image', () => {
    const r = analyzePixels(image(200, 120, () => 130), big, 'document')
    expect(status(r, 'sharpness')).toBe('fail')
    expect(r.verdict).toBe('fail')
  })
  it('fails a dark image', () => {
    const r = analyzePixels(image(200, 120, (x, y) => (checker(x, y) > 100 ? 40 : 5)), big, 'document')
    expect(status(r, 'brightness')).toBe('fail')
  })
  it('fails heavy glare', () => {
    const r = analyzePixels(image(200, 120, (x, y) => (x < 40 ? 255 : checker(x, y))), big, 'document')
    expect(status(r, 'glare')).toBe('fail')
  })
  it('uses different resolution limits for documents and selfies', () => {
    const img = image(100, 100, checker)
    const small = { width: 500, height: 500 }
    expect(status(analyzePixels(img, small, 'document'), 'resolution')).toBe('fail')
    expect(status(analyzePixels(img, small, 'selfie'), 'resolution')).toBe('pass')
  })
})

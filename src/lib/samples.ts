// Generates fake "specimen" ID cards and a cartoon selfie on a canvas, so anyone
// reviewing the demo can try every path (good, blurry, dark, glare) without
// uploading a real document.

import type { Side } from '../types'

export type SampleVariant = 'good' | 'blurry' | 'dark' | 'glare'

// Cards are drawn in a 1200x760 design space and rendered at SCALE (1680x1064 px).
const W = 1200
const H = 760
const SCALE = 1.4

function addSensorNoise(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number) {
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  let seed = 42
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * amount * 2
    d[i] = Math.min(245, Math.max(0, d[i] + n))
    d[i + 1] = Math.min(245, Math.max(0, d[i + 1] + n))
    d[i + 2] = Math.min(245, Math.max(0, d[i + 2] + n))
  }
  ctx.putImageData(img, 0, 0)
}

function drawFront(ctx: CanvasRenderingContext2D, name: string, idNumber: string, docLabel: string) {
  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#dfe8f5')
  bg.addColorStop(1, '#efe8da')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // guilloche-style security lines
  ctx.strokeStyle = 'rgba(60, 90, 150, 0.18)'
  ctx.lineWidth = 2
  for (let k = 0; k < 26; k++) {
    ctx.beginPath()
    for (let x = 0; x <= W; x += 10) {
      const y = 180 + k * 22 + Math.sin(x / 45 + k) * 14
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }

  ctx.fillStyle = '#23407a'
  ctx.fillRect(0, 0, W, 120)
  ctx.fillStyle = '#f2f2f2'
  ctx.font = 'bold 46px system-ui, sans-serif'
  ctx.fillText(docLabel.toUpperCase(), 48, 78)
  ctx.font = 'bold 28px system-ui, sans-serif'
  ctx.fillText('SPECIMEN · NOT VALID', W - 380, 76)

  // photo
  ctx.fillStyle = '#b9c3d3'
  ctx.fillRect(56, 170, 300, 380)
  ctx.fillStyle = '#6d7b93'
  ctx.beginPath()
  ctx.arc(206, 300, 78, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(206, 520, 130, 110, 0, Math.PI, 0)
  ctx.fill()

  ctx.fillStyle = '#1b2233'
  const rows: [string, string][] = [
    ['Name', name],
    ['Date of birth', '14 / 08 / 2003'],
    ['Number', idNumber],
    ['Issued', '02 / 01 / 2024'],
  ]
  rows.forEach(([k, v], i) => {
    ctx.font = '26px system-ui, sans-serif'
    ctx.fillStyle = '#4a5468'
    ctx.fillText(k.toUpperCase(), 410, 200 + i * 95)
    ctx.font = 'bold 40px system-ui, sans-serif'
    ctx.fillStyle = '#1b2233'
    ctx.fillText(v, 410, 245 + i * 95)
  })

  ctx.font = '34px ui-monospace, Consolas, monospace'
  ctx.fillStyle = '#1b2233'
  ctx.fillText(`IDSPC${idNumber.replace(/\W/g, '')}<<<<<<<<<<<<<<<`.slice(0, 44), 56, 660)
  ctx.fillText(`${name.toUpperCase().replace(/\s+/g, '<<')}<<<<<<<<<<<<<<<<<<<<<<<<`.slice(0, 44), 56, 712)
}

function drawBack(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#e9e6de'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#1b2233'
  ctx.font = 'bold 34px system-ui, sans-serif'
  ctx.fillText('ADDRESS', 56, 90)
  ctx.font = '32px system-ui, sans-serif'
  ;['Flat 12, Sample Residency', 'Specimen Road, Demo Nagar', 'Pin 000000'].forEach((l, i) =>
    ctx.fillText(l, 56, 150 + i * 52),
  )
  // barcode
  let x = 56
  let seed = 7
  while (x < W - 56) {
    seed = (seed * 9301 + 49297) % 233280
    const w = 3 + (seed % 9)
    ctx.fillRect(x, 420, w, 220)
    x += w + 4 + (seed % 5)
  }
  ctx.font = '24px ui-monospace, Consolas, monospace'
  ctx.fillText('SPECIMEN · GENERATED FOR DEMO · NOT A REAL DOCUMENT', 56, 700)
}

function drawSelfie(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#c9d6e3')
  bg.addColorStop(1, '#8fa3b8')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#2f3b52'
  ctx.beginPath()
  ctx.ellipse(w / 2, h, w * 0.42, h * 0.3, 0, Math.PI, 0)
  ctx.fill()
  ctx.fillStyle = '#c58c62'
  ctx.fillRect(w / 2 - 50, h * 0.58, 100, 120)
  ctx.beginPath()
  ctx.ellipse(w / 2, h * 0.43, 170, 215, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#2a1d16'
  ctx.beginPath()
  ctx.ellipse(w / 2, h * 0.3, 185, 110, 0, Math.PI, 0)
  ctx.fill()
  ctx.fillStyle = '#1d1d1d'
  ;[-65, 65].forEach((dx) => {
    ctx.beginPath()
    ctx.ellipse(w / 2 + dx, h * 0.42, 16, 11, 0, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.strokeStyle = '#7a4a33'
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.arc(w / 2, h * 0.5, 55, 0.15 * Math.PI, 0.85 * Math.PI)
  ctx.stroke()
}

function applyVariant(src: HTMLCanvasElement, variant: SampleVariant): HTMLCanvasElement {
  const out = document.createElement('canvas')
  out.width = src.width
  out.height = src.height
  const ctx = out.getContext('2d')!
  if (variant === 'blurry') ctx.filter = 'blur(7px)'
  if (variant === 'dark') ctx.filter = 'brightness(0.22)'
  ctx.drawImage(src, 0, 0)
  ctx.filter = 'none'
  if (variant === 'glare') {
    const r = Math.max(src.width, src.height) * 0.3
    const g = ctx.createRadialGradient(src.width * 0.62, src.height * 0.4, 10, src.width * 0.62, src.height * 0.4, r)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.55, 'rgba(255,255,255,1)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, src.width, src.height)
  }
  return out
}

const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create sample image'))), 'image/jpeg', 0.92),
  )

export async function sampleDocument(
  side: Side,
  variant: SampleVariant,
  opts: { name: string; idNumber: string; docLabel: string },
): Promise<Blob> {
  const c = document.createElement('canvas')
  c.width = Math.round(W * SCALE)
  c.height = Math.round(H * SCALE)
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0)
  if (side === 'front') drawFront(ctx, opts.name || 'Sample Person', opts.idNumber || 'X0000000', opts.docLabel)
  else drawBack(ctx)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  addSensorNoise(ctx, c.width, c.height, 9)
  return toBlob(applyVariant(c, variant))
}

export async function sampleSelfie(variant: SampleVariant): Promise<Blob> {
  const c = document.createElement('canvas')
  c.width = 720
  c.height = 960
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  drawSelfie(ctx, c.width, c.height)
  addSensorNoise(ctx, c.width, c.height, 9)
  return toBlob(applyVariant(c, variant))
}

import { useEffect, useRef, useState, type DragEvent } from 'react'
import type { Capture, CaptureSlot, StepId } from '../types'
import { analyzeImage, type CaptureKind } from '../lib/imageQuality'
import type { SampleVariant } from '../lib/samples'
import { track } from '../lib/analytics'
import { QualityList } from './ui'

const VARIANTS: { id: SampleVariant; label: string }[] = [
  { id: 'good', label: 'Good' },
  { id: 'blurry', label: 'Blurry' },
  { id: 'dark', label: 'Too dark' },
  { id: 'glare', label: 'Glare' },
]

const VERDICT_TEXT = {
  pass: { title: 'Looks great', body: 'This photo should verify without problems.' },
  warn: { title: 'Usable, but could be better', body: 'You can continue, but a clearer photo is less likely to need manual review.' },
  fail: { title: 'Please retake this photo', body: 'We would most likely reject it. Fix the items marked below.' },
}

interface Props {
  slot: CaptureSlot
  step: StepId
  kind: CaptureKind
  title: string
  instructions: string
  capture?: Capture
  onChange: (c: Capture | undefined) => void
  makeSample: (variant: SampleVariant) => Promise<Blob>
  camera?: boolean
}

export function UploadSlot({ slot, step, kind, title, instructions, capture, onChange, makeSample, camera }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handle(blob: Blob, name: string) {
    setBusy(true)
    setError(null)
    try {
      const result = await analyzeImage(blob, name, kind)
      track('quality_result', step, `${slot}: ${result.report.verdict}`)
      onChange(result)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read that image.')
    } finally {
      setBusy(false)
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) void handle(file, file.name)
  }

  function retake() {
    track('retake', step, slot)
    onChange(undefined)
    setCameraOpen(false)
  }

  const headingId = `slot-${slot}`

  if (capture) {
    const v = VERDICT_TEXT[capture.report.verdict]
    return (
      <section className="slot" aria-labelledby={headingId}>
        <h2 id={headingId}>{title}</h2>
        <div className="slot-result">
          <img src={capture.url} alt={`Your ${title.toLowerCase()} photo`} className={kind === 'selfie' ? 'thumb-selfie' : ''} />
          <div>
            <div className={`verdict verdict-${capture.report.verdict}`} role="status">
              <strong>{v.title}</strong>
              <span>{v.body}</span>
            </div>
            <QualityList report={capture.report} />
            <button type="button" className="btn btn-ghost" onClick={retake}>
              Retake photo
            </button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="slot" aria-labelledby={headingId}>
      <h2 id={headingId}>{title}</h2>
      {cameraOpen ? (
        <CameraView
          onCapture={(blob) => {
            setCameraOpen(false)
            void handle(blob, 'camera.jpg')
          }}
          onCancel={() => setCameraOpen(false)}
          onDenied={() => {
            track('camera_denied', step)
            setCameraOpen(false)
            setError('Camera access was blocked. You can upload a photo instead, or allow the camera in your browser settings.')
          }}
        />
      ) : (
        <div
          className={`dropzone ${dragging ? 'dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          {busy ? (
            <p className="busy" role="status">
              <span className="spinner" aria-hidden="true" /> Checking photo quality…
            </p>
          ) : (
            <>
              <p className="muted">{instructions}</p>
              <div className="row">
                {camera && (
                  <button type="button" className="btn btn-primary" onClick={() => setCameraOpen(true)}>
                    Use camera
                  </button>
                )}
                <button type="button" className={`btn ${camera ? 'btn-secondary' : 'btn-primary'}`} onClick={() => inputRef.current?.click()}>
                  {camera ? 'Upload instead' : 'Take or upload photo'}
                </button>
              </div>
              <p className="hint">or drag an image here · JPG, PNG, HEIC</p>
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                capture={kind === 'selfie' ? 'user' : 'environment'}
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void handle(file, file.name)
                  e.target.value = ''
                }}
              />
            </>
          )}
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!busy && !cameraOpen && (
        <div className="samples">
          <span className="hint">{kind === 'selfie' ? 'No camera? Try a generated sample:' : 'No ID handy? Try a generated specimen:'}</span>
          {VARIANTS.map((v) => (
            <button
              key={v.id}
              type="button"
              className="chip"
              onClick={async () => {
                setBusy(true)
                try {
                  const blob = await makeSample(v.id)
                  await handle(blob, `sample-${v.id}.jpg`)
                } finally {
                  setBusy(false)
                }
              }}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

function CameraView({ onCapture, onCancel, onDenied }: { onCapture: (b: Blob) => void; onCancel: () => void; onDenied: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let stream: MediaStream | null = null
    let cancelled = false
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop())
          return
        }
        stream = s
        if (videoRef.current) {
          videoRef.current.srcObject = s
          void videoRef.current.play()
        }
      })
      .catch(() => !cancelled && onDenied())
    if (!navigator.mediaDevices) onDenied()
    return () => {
      cancelled = true
      stream?.getTracks().forEach((t) => t.stop())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function snap() {
    const v = videoRef.current
    if (!v || !v.videoWidth) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight
    c.getContext('2d')!.drawImage(v, 0, 0)
    c.toBlob((b) => b && onCapture(b), 'image/jpeg', 0.92)
  }

  return (
    <div className="camera">
      <div className="camera-frame">
        <video ref={videoRef} playsInline muted onLoadedData={() => setReady(true)} aria-label="Camera preview" />
        <div className="oval" aria-hidden="true" />
        {!ready && <p className="camera-wait">Starting camera…</p>}
      </div>
      <p className="hint">Fit your face inside the oval. Remove glasses and hats, and face the light.</p>
      <div className="row">
        <button type="button" className="btn btn-primary" onClick={snap} disabled={!ready}>
          Take selfie
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  )
}

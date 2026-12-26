import { useEffect, useRef, type ReactNode } from 'react'
import type { CheckStatus, QualityReport, StepId } from '../types'
import { PROGRESS_STEPS } from '../types'

/** Step title that takes keyboard / screen-reader focus when the step opens. */
export function StepTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    ref.current?.focus()
  }, [])
  return (
    <header className="step-head">
      <h1 ref={ref} tabIndex={-1}>
        {children}
      </h1>
      {sub && <p className="muted">{sub}</p>}
    </header>
  )
}

export function Stepper({ current, onJump, canJump }: { current: StepId; onJump: (s: StepId) => void; canJump: (s: StepId) => boolean }) {
  const idx = PROGRESS_STEPS.findIndex((s) => s.id === current)
  return (
    <nav aria-label="Progress" className="stepper">
      <ol>
        {PROGRESS_STEPS.map((s, i) => {
          const state = i < idx ? 'done' : i === idx ? 'current' : 'todo'
          const clickable = i < idx && canJump(s.id)
          return (
            <li key={s.id} className={`stepper-item ${state}`}>
              <button
                type="button"
                onClick={() => onJump(s.id)}
                disabled={!clickable}
                aria-current={state === 'current' ? 'step' : undefined}
              >
                <span className="dot" aria-hidden="true">
                  {state === 'done' ? '✓' : i + 1}
                </span>
                <span className="label">{s.label}</span>
              </button>
            </li>
          )
        })}
      </ol>
      <div className="stepper-bar" aria-hidden="true">
        <span style={{ width: `${(Math.max(idx, 0) / (PROGRESS_STEPS.length - 1)) * 100}%` }} />
      </div>
    </nav>
  )
}

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string | null
  children: ReactNode
}) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && (
        <p className="hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

const ICON: Record<CheckStatus, string> = { pass: '✓', warn: '!', fail: '✕' }

export function QualityList({ report }: { report: QualityReport }) {
  return (
    <div className="quality">
      <ul>
        {report.checks.map((c) => (
          <li key={c.id} className={`q-${c.status}`}>
            <span className="q-icon" aria-hidden="true">
              {ICON[c.status]}
            </span>
            <span className="q-label">
              {c.label}
              <span className="sr-only"> {c.status === 'pass' ? 'passed' : c.status === 'warn' ? 'warning' : 'failed'}</span>
            </span>
            <span className="q-hint">{c.hint}</span>
            <span className="q-value">{c.value}</span>
          </li>
        ))}
      </ul>
      <p className="q-meta">Checked on your device in {report.ms} ms. Nothing was uploaded.</p>
    </div>
  )
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className="actions">{children}</div>
}

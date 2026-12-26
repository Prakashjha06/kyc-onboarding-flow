import { useEffect, useState, useSyncExternalStore } from 'react'
import { PROGRESS_STEPS } from '../types'
import { clearEvents, countBy, getEvents, subscribe, timePerStep } from '../lib/analytics'
import { demoSettings } from '../lib/mockApi'

/** Side panel for the ops / product team: where do users spend time and get stuck? */
export function InsightsPanel({ onClose }: { onClose: () => void }) {
  const events = useSyncExternalStore(subscribe, getEvents)
  const [failNext, setFailNext] = useState(demoSettings.failNextSubmit)
  // The mock API switches the flag off after it fires; reflect that here.
  useEffect(() => setFailNext(demoSettings.failNextSubmit), [events])
  const times = timePerStep(events)
  const maxTime = Math.max(1, ...PROGRESS_STEPS.map((s) => times[s.id] ?? 0))

  const stats = [
    { label: 'Validation errors', value: countBy(events, 'validation_error') },
    { label: 'Photo retakes', value: countBy(events, 'retake') },
    { label: 'Failed photo checks', value: events.filter((e) => e.type === 'quality_result' && e.detail?.endsWith('fail')).length },
    { label: 'Submit errors', value: countBy(events, 'submit_error') },
  ]

  return (
    <aside className="insights" aria-label="Funnel insights">
      <div className="insights-head">
        <h2>Funnel insights</h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close insights">
          ✕
        </button>
      </div>
      <p className="hint">What the product team would see. Events are kept in this browser only.</p>

      <h3>Time per step</h3>
      <ul className="bars">
        {PROGRESS_STEPS.map((s) => {
          const t = times[s.id] ?? 0
          return (
            <li key={s.id}>
              <span>{s.label}</span>
              <span className="bar">
                <span style={{ width: `${(t / maxTime) * 100}%` }} />
              </span>
              <span className="mono">{t.toFixed(0)}s</span>
            </li>
          )
        })}
      </ul>

      <div className="stat-grid">
        {stats.map((s) => (
          <div key={s.label} className="stat">
            <span className="stat-value">{s.value}</span>
            <span className="stat-label">{s.label}</span>
          </div>
        ))}
      </div>

      <h3>Demo controls</h3>
      <label className="toggle">
        <input
          type="checkbox"
          checked={failNext}
          onChange={(e) => {
            demoSettings.failNextSubmit = e.target.checked
            setFailNext(e.target.checked)
          }}
        />
        Make the next submit fail (to see the retry flow)
      </label>

      <h3>
        Event log <span className="muted">({events.length})</span>
      </h3>
      <ol className="log" reversed>
        {[...events]
          .reverse()
          .slice(0, 40)
          .map((e, i) => (
            <li key={`${e.at}-${i}`}>
              <span className="mono">{new Date(e.at).toLocaleTimeString()}</span> <strong>{e.type}</strong> · {e.step}
              {e.detail && <span className="muted"> · {e.detail}</span>}
            </li>
          ))}
      </ol>
      <button type="button" className="link-btn" onClick={clearEvents}>
        Clear events
      </button>
    </aside>
  )
}

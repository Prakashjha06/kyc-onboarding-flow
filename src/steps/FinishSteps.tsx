import type { StepId } from '../types'
import { findCountry, findDoc } from '../lib/countries'
import { maskId } from '../lib/validators'
import { submitVerification } from '../lib/mockApi'
import { track } from '../lib/analytics'
import { clearSaved } from '../state/flow'
import { Actions, StepTitle } from '../components/ui'
import type { StepProps } from './StartSteps'

function formatDob(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
}

export function ReviewStep({ state, dispatch }: StepProps) {
  const country = findCountry(state.country)!
  const doc = findDoc(state.country, state.docType)!
  const d = state.details
  const sub = state.submission
  const submitting = sub.status === 'submitting'

  async function submit() {
    dispatch({ type: 'submitStart' })
    track('submit', 'review')
    try {
      const result = await submitVerification(state.captures)
      track('submit_success', 'review', result.status)
      clearSaved()
      dispatch({ type: 'submitDone', result })
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Something went wrong.'
      track('submit_error', 'review', message)
      dispatch({ type: 'submitError', message })
    }
  }

  const Edit = ({ to, label }: { to: StepId; label: string }) => (
    <button type="button" className="link-btn" onClick={() => dispatch({ type: 'go', step: to })} disabled={submitting}>
      Edit<span className="sr-only"> {label}</span>
    </button>
  )

  return (
    <div>
      <StepTitle sub="Check everything once. You can edit any section.">Review and submit</StepTitle>

      <dl className="review">
        <div>
          <dt>Document</dt>
          <dd>
            {country.flag} {doc.label}, {country.name}
          </dd>
          <Edit to="country" label="document" />
        </div>
        <div>
          <dt>Name</dt>
          <dd>
            {d.firstName} {d.lastName}
          </dd>
          <Edit to="details" label="name" />
        </div>
        <div>
          <dt>Date of birth</dt>
          <dd>{formatDob(d.dob)}</dd>
          <Edit to="details" label="date of birth" />
        </div>
        <div>
          <dt>{doc.idLabel}</dt>
          <dd className="mono">{maskId(d.idNumber)}</dd>
          <Edit to="details" label={doc.idLabel} />
        </div>
        <div>
          <dt>Email</dt>
          <dd>{d.email}</dd>
          <Edit to="details" label="email" />
        </div>
      </dl>

      <div className="review-photos">
        {(['front', 'back', 'selfie'] as const).map((slot) => {
          const c = state.captures[slot]
          if (!c) return null
          return (
            <figure key={slot} className={`verdict-border-${c.report.verdict}`}>
              <img src={c.url} alt={`${slot} photo`} />
              <figcaption>
                {slot === 'selfie' ? 'Selfie' : slot === 'front' ? 'ID front' : 'ID back'}
                {c.report.verdict === 'warn' && <span className="badge-warn">check</span>}
              </figcaption>
            </figure>
          )
        })}
        <button type="button" className="link-btn" onClick={() => dispatch({ type: 'go', step: 'document' })} disabled={submitting}>
          Retake photos
        </button>
      </div>

      <label className="consent">
        <input type="checkbox" checked={state.consent} onChange={(e) => dispatch({ type: 'setConsent', value: e.target.checked })} />
        <span>I agree that my ID and selfie can be used to verify my identity, and stored for as long as the law requires.</span>
      </label>

      {sub.status === 'error' && (
        <div className="error-box" role="alert">
          <strong>We couldn't submit your verification.</strong>
          <span>
            {sub.message} Your photos are still here, so just try again.
            {sub.attempts >= 2 && ' If it keeps failing, check your internet connection.'}
          </span>
        </div>
      )}

      <Actions>
        <button type="button" className="btn btn-ghost" onClick={() => dispatch({ type: 'go', step: 'selfie' })} disabled={submitting}>
          Back
        </button>
        <button type="button" className="btn btn-primary" disabled={!state.consent || submitting} onClick={submit}>
          {submitting ? (
            <>
              <span className="spinner" aria-hidden="true" /> Submitting…
            </>
          ) : sub.status === 'error' ? (
            'Try again'
          ) : (
            'Submit verification'
          )}
        </button>
      </Actions>
    </div>
  )
}

export function ResultStep({ state, dispatch }: StepProps) {
  if (state.submission.status !== 'done') return null
  const r = state.submission.result
  const approved = r.status === 'approved'
  return (
    <div className="result">
      <div className={`result-icon ${approved ? 'ok' : 'review'}`} aria-hidden="true">
        {approved ? '✓' : '⏳'}
      </div>
      <StepTitle
        sub={
          approved
            ? "You're verified. You can go back to the app and carry on."
            : 'A specialist will check your documents. Most reviews finish within 2 hours.'
        }
      >
        {approved ? 'Verification complete' : "We're reviewing your documents"}
      </StepTitle>
      {!approved && r.reasons.length > 0 && (
        <div className="note">
          <strong>Why manual review:</strong>
          <ul>
            {r.reasons.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="muted">
        Reference <span className="mono">{r.referenceId}</span> · We'll email {state.details.email}
      </p>
      <Actions>
        <button type="button" className="btn btn-secondary" onClick={() => dispatch({ type: 'reset' })}>
          Start a new verification
        </button>
      </Actions>
    </div>
  )
}

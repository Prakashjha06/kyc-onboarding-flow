import { useRef, useState, type FormEvent } from 'react'
import type { Details } from '../types'
import { findCountry, findDoc, validateIdNumber } from '../lib/countries'
import { normalizeId, validateDob, validateEmail, validateName } from '../lib/validators'
import { track } from '../lib/analytics'
import { Actions, Field, StepTitle } from '../components/ui'
import type { StepProps } from './StartSteps'

type Key = keyof Details
const ORDER: Key[] = ['firstName', 'lastName', 'dob', 'idNumber', 'email']

export function DetailsStep({ state, dispatch }: StepProps) {
  const country = findCountry(state.country)!
  const doc = findDoc(state.country, state.docType)!
  const d = state.details
  const [touched, setTouched] = useState<Partial<Record<Key, boolean>>>({})
  const [showSummary, setShowSummary] = useState(false)
  const summaryRef = useRef<HTMLDivElement>(null)

  const errors: Record<Key, string | null> = {
    firstName: validateName(d.firstName, 'First name'),
    lastName: validateName(d.lastName, 'Last name'),
    dob: validateDob(d.dob, country.minAge),
    idNumber: validateIdNumber(doc, d.idNumber),
    email: validateEmail(d.email),
  }
  const visible = (k: Key) => (touched[k] || showSummary ? errors[k] : null)
  const set = (k: Key, v: string) => dispatch({ type: 'setDetails', details: { [k]: v } })
  const blur = (k: Key) => {
    setTouched((t) => ({ ...t, [k]: true }))
    if (errors[k]) track('validation_error', 'details', `${k}: ${errors[k]}`)
  }

  const describedBy = (k: Key, hasHint = false) =>
    visible(k) ? `${k}-error` : hasHint ? `${k}-hint` : undefined

  function submit(e: FormEvent) {
    e.preventDefault()
    const failing = ORDER.filter((k) => errors[k])
    if (failing.length) {
      setShowSummary(true)
      failing.forEach((k) => track('validation_error', 'details', `${k}: ${errors[k]}`))
      requestAnimationFrame(() => summaryRef.current?.focus())
      return
    }
    dispatch({ type: 'setDetails', details: { idNumber: normalizeId(d.idNumber), firstName: d.firstName.trim(), lastName: d.lastName.trim(), email: d.email.trim() } })
    track('step_complete', 'details')
    dispatch({ type: 'go', step: 'document' })
  }

  function fillSample() {
    dispatch({
      type: 'setDetails',
      details: { firstName: 'Asha', lastName: 'Verma', dob: '2003-08-14', idNumber: doc.sample, email: 'asha.verma@example.com' },
    })
    setTouched({})
    setShowSummary(false)
  }

  const failing = ORDER.filter((k) => errors[k])
  const numeric = doc.type === 'aadhaar' || doc.type === 'emirates_id'
  const hasChecksum = doc.type === 'aadhaar' || doc.type === 'emirates_id' || doc.type === 'national_id'

  return (
    <form onSubmit={submit} noValidate>
      <StepTitle sub={`Enter them exactly as they appear on your ${doc.label}.`}>Your details</StepTitle>

      {showSummary && failing.length > 0 && (
        <div className="error-summary" tabIndex={-1} ref={summaryRef} role="alert">
          <strong>Fix {failing.length === 1 ? 'this' : `these ${failing.length}`} to continue:</strong>
          <ul>
            {failing.map((k) => (
              <li key={k}>
                <a href={`#${k}`}>{errors[k]}</a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid-2">
        <Field id="firstName" label="First name" error={visible('firstName')}>
          <input
            id="firstName"
            autoComplete="given-name"
            value={d.firstName}
            onChange={(e) => set('firstName', e.target.value)}
            onBlur={() => blur('firstName')}
            aria-invalid={!!visible('firstName')}
            aria-describedby={describedBy('firstName')}
          />
        </Field>
        <Field id="lastName" label="Last name" error={visible('lastName')}>
          <input
            id="lastName"
            autoComplete="family-name"
            value={d.lastName}
            onChange={(e) => set('lastName', e.target.value)}
            onBlur={() => blur('lastName')}
            aria-invalid={!!visible('lastName')}
            aria-describedby={describedBy('lastName')}
          />
        </Field>
      </div>

      <Field id="dob" label="Date of birth" hint={`You must be ${country.minAge} or older.`} error={visible('dob')}>
        <input
          id="dob"
          type="date"
          autoComplete="bday"
          value={d.dob}
          max={new Date().toISOString().slice(0, 10)}
          onChange={(e) => set('dob', e.target.value)}
          onBlur={() => blur('dob')}
          aria-invalid={!!visible('dob')}
          aria-describedby={describedBy('dob', true)}
        />
      </Field>

      <Field id="idNumber" label={doc.idLabel} hint={`Spaces and dashes are fine. Example: ${doc.placeholder}`} error={visible('idNumber')}>
        <input
          id="idNumber"
          inputMode={numeric ? 'numeric' : 'text'}
          autoCapitalize="characters"
          spellCheck={false}
          placeholder={doc.placeholder}
          value={d.idNumber}
          onChange={(e) => set('idNumber', e.target.value)}
          onBlur={() => blur('idNumber')}
          aria-invalid={!!visible('idNumber')}
          aria-describedby={describedBy('idNumber', true)}
        />
      </Field>

      <Field id="email" label="Email" hint="We'll email you the result." error={visible('email')}>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={d.email}
          onChange={(e) => set('email', e.target.value)}
          onBlur={() => blur('email')}
          aria-invalid={!!visible('email')}
          aria-describedby={describedBy('email', true)}
        />
      </Field>

      <button type="button" className="link-btn" onClick={fillSample}>
        Fill sample data{hasChecksum ? ` (passes the ${doc.idLabel} checksum)` : ''}
      </button>

      <Actions>
        <button type="button" className="btn btn-ghost" onClick={() => dispatch({ type: 'go', step: 'country' })}>
          Back
        </button>
        <button type="submit" className="btn btn-primary">
          Continue
        </button>
      </Actions>
    </form>
  )
}

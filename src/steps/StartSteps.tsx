import type { Dispatch } from 'react'
import type { Action, FlowState } from '../state/flow'
import { COUNTRIES, findCountry } from '../lib/countries'
import { track } from '../lib/analytics'
import { Actions, StepTitle } from '../components/ui'

export interface StepProps {
  state: FlowState
  dispatch: Dispatch<Action>
}

export function WelcomeStep({ dispatch }: StepProps) {
  return (
    <div className="welcome">
      <StepTitle sub="It takes about 2 minutes. Have your ID ready, or try it with a generated specimen.">
        Let's verify your identity
      </StepTitle>
      <ol className="welcome-list">
        <li>
          <span aria-hidden="true">🌍</span>
          <div>
            <strong>Pick your country and ID</strong>
            <p className="muted">5 countries, with the ID types each one accepts.</p>
          </div>
        </li>
        <li>
          <span aria-hidden="true">🪪</span>
          <div>
            <strong>Photograph your ID</strong>
            <p className="muted">We check blur, lighting and glare on your device, so you can retake straight away.</p>
          </div>
        </li>
        <li>
          <span aria-hidden="true">🙂</span>
          <div>
            <strong>Take a selfie</strong>
            <p className="muted">So we can match you to the photo on your ID.</p>
          </div>
        </li>
      </ol>
      <p className="privacy-note">
        🔒 Your photos stay in this browser tab. This is a demo: nothing is sent to a server.
      </p>
      <Actions>
        <button type="button" className="btn btn-primary btn-lg" onClick={() => dispatch({ type: 'go', step: 'country' })}>
          Start verification
        </button>
      </Actions>
    </div>
  )
}

export function CountryStep({ state, dispatch }: StepProps) {
  const country = findCountry(state.country)
  return (
    <div>
      <StepTitle sub="Choose the country that issued your ID.">Where is your ID from?</StepTitle>

      <fieldset className="choice-grid">
        <legend className="sr-only">Issuing country</legend>
        {COUNTRIES.map((c) => (
          <label key={c.code} className={`choice ${state.country === c.code ? 'selected' : ''}`}>
            <input
              type="radio"
              name="country"
              value={c.code}
              checked={state.country === c.code}
              onChange={() => dispatch({ type: 'setCountry', code: c.code })}
            />
            <span className="flag" aria-hidden="true">
              {c.flag}
            </span>
            <span>{c.name}</span>
          </label>
        ))}
      </fieldset>

      {country && (
        <fieldset className="doc-list">
          <legend>Which document will you use?</legend>
          {country.docs.map((d) => (
            <label key={d.type} className={`doc-option ${state.docType === d.type ? 'selected' : ''}`}>
              <input
                type="radio"
                name="doc"
                value={d.type}
                checked={state.docType === d.type}
                onChange={() => dispatch({ type: 'setDocType', docType: d.type })}
              />
              <span>
                <strong>{d.label}</strong>
                <span className="muted"> · {d.sides.length === 2 ? 'front and back' : 'photo page only'}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      <Actions>
        <button type="button" className="btn btn-ghost" onClick={() => dispatch({ type: 'go', step: 'welcome' })}>
          Back
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!state.docType}
          onClick={() => {
            track('step_complete', 'country', `${state.country}/${state.docType}`)
            dispatch({ type: 'go', step: 'details' })
          }}
        >
          Continue
        </button>
      </Actions>
    </div>
  )
}

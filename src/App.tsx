import { useEffect, useReducer, useState, type CSSProperties, type ReactNode } from 'react'
import { canEnter, reducer, restore, save } from './state/flow'
import { track } from './lib/analytics'
import { Stepper } from './components/ui'
import { InsightsPanel } from './components/InsightsPanel'
import { CountryStep, WelcomeStep, type StepProps } from './steps/StartSteps'
import { DetailsStep } from './steps/DetailsStep'
import { DocumentStep, SelfieStep } from './steps/CaptureSteps'
import { ResultStep, ReviewStep } from './steps/FinishSteps'
import type { StepId } from './types'

const SCREENS: Record<StepId, (p: StepProps) => ReactNode> = {
  welcome: WelcomeStep,
  country: CountryStep,
  details: DetailsStep,
  document: DocumentStep,
  selfie: SelfieStep,
  review: ReviewStep,
  result: ResultStep,
}

/** Lets a client theme the flow to its own brand: ?brand=0f766e */
function brandFromUrl(): CSSProperties | undefined {
  const hex = new URLSearchParams(location.search).get('brand')
  return hex && /^[0-9a-f]{6}$/i.test(hex) ? ({ '--brand': `#${hex}` } as CSSProperties) : undefined
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, restore)
  const [insights, setInsights] = useState(false)
  const [brand] = useState(brandFromUrl)

  useEffect(() => save(state), [state])
  useEffect(() => {
    track('step_view', state.step)
  }, [state.step])
  useEffect(() => {
    if (state.resumed) track('resume', state.step)
    // only on first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const Screen = SCREENS[state.step]
  const showStepper = state.step !== 'welcome' && state.step !== 'result'

  return (
    <div className={`app ${insights ? 'with-insights' : ''}`} style={brand}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="shell">
        <header className="topbar">
          <span className="logo">
            <span className="logo-mark" aria-hidden="true">
              ◆
            </span>
            Verify
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInsights((v) => !v)} aria-expanded={insights}>
            📊 Funnel insights
          </button>
        </header>

        <main id="main" className="card">
          {state.resumed && state.step !== 'welcome' && (
            <div className="banner" role="status">
              <span>Welcome back! We saved your answers. Photos are never saved, so you'll retake those.</span>
              <button type="button" className="link-btn" onClick={() => dispatch({ type: 'dismissResumed' })}>
                Dismiss
              </button>
            </div>
          )}
          {showStepper && (
            <Stepper current={state.step} canJump={(s) => canEnter(s, state)} onJump={(s) => dispatch({ type: 'go', step: s })} />
          )}
          <div key={state.step} className="screen">
            <Screen state={state} dispatch={dispatch} />
          </div>
        </main>

        <footer className="foot">
          Demo KYC onboarding flow by Prakash Jha · React + TypeScript · Not affiliated with any company · No data leaves your browser
        </footer>
      </div>
      {insights && <InsightsPanel onClose={() => setInsights(false)} />}
    </div>
  )
}

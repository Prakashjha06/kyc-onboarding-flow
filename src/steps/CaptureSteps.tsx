import { findDoc } from '../lib/countries'
import { sampleDocument, sampleSelfie } from '../lib/samples'
import { track } from '../lib/analytics'
import { canEnter } from '../state/flow'
import { Actions, StepTitle } from '../components/ui'
import { UploadSlot } from '../components/UploadSlot'
import type { StepProps } from './StartSteps'

export function DocumentStep({ state, dispatch }: StepProps) {
  const doc = findDoc(state.country, state.docType)!
  const name = `${state.details.firstName} ${state.details.lastName}`.trim()
  const ready = canEnter('selfie', state)
  const hasWarn = doc.sides.some((s) => state.captures[s]?.report.verdict === 'warn')

  return (
    <div>
      <StepTitle sub="Place it on a dark, plain surface. Make sure all four corners are in the photo.">
        Photograph your {doc.label}
      </StepTitle>

      {doc.sides.map((side) => (
        <UploadSlot
          key={side}
          slot={side}
          step="document"
          kind="document"
          title={doc.sides.length === 1 ? doc.label : `${side === 'front' ? 'Front' : 'Back'} of ${doc.label}`}
          instructions={side === 'front' ? 'The side with your photo.' : 'Flip the card over.'}
          capture={state.captures[side]}
          onChange={(capture) => dispatch({ type: 'setCapture', slot: side, capture })}
          makeSample={(variant) => sampleDocument(side, variant, { name, idNumber: state.details.idNumber, docLabel: doc.label })}
        />
      ))}

      {hasWarn && ready && (
        <p className="note">One photo has a warning. You can continue, but it may go to manual review (slower).</p>
      )}

      <Actions>
        <button type="button" className="btn btn-ghost" onClick={() => dispatch({ type: 'go', step: 'details' })}>
          Back
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!ready}
          onClick={() => {
            track('step_complete', 'document')
            dispatch({ type: 'go', step: 'selfie' })
          }}
        >
          Continue
        </button>
      </Actions>
    </div>
  )
}

export function SelfieStep({ state, dispatch }: StepProps) {
  const ready = canEnter('review', state)
  return (
    <div>
      <StepTitle sub="We compare it with the photo on your ID. Use a plain background and even light.">Take a selfie</StepTitle>
      <UploadSlot
        slot="selfie"
        step="selfie"
        kind="selfie"
        title="Selfie"
        instructions="Look straight at the camera with a neutral face."
        capture={state.captures.selfie}
        onChange={(capture) => dispatch({ type: 'setCapture', slot: 'selfie', capture })}
        makeSample={sampleSelfie}
        camera
      />
      <Actions>
        <button type="button" className="btn btn-ghost" onClick={() => dispatch({ type: 'go', step: 'document' })}>
          Back
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!ready}
          onClick={() => {
            track('step_complete', 'selfie')
            dispatch({ type: 'go', step: 'review' })
          }}
        >
          Continue
        </button>
      </Actions>
    </div>
  )
}

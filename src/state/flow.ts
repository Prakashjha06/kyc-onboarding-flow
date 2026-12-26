import type { Capture, CaptureSlot, Details, DocType, StepId, VerificationResult } from '../types'
import { findDoc } from '../lib/countries'

export interface FlowState {
  step: StepId
  country: string | null
  docType: DocType | null
  details: Details
  captures: Partial<Record<CaptureSlot, Capture>>
  consent: boolean
  submission:
    | { status: 'idle' }
    | { status: 'submitting' }
    | { status: 'error'; message: string; attempts: number }
    | { status: 'done'; result: VerificationResult }
  /** True when progress was restored from a previous visit. */
  resumed: boolean
}

export type Action =
  | { type: 'go'; step: StepId }
  | { type: 'setCountry'; code: string }
  | { type: 'setDocType'; docType: DocType }
  | { type: 'setDetails'; details: Partial<Details> }
  | { type: 'setCapture'; slot: CaptureSlot; capture: Capture | undefined }
  | { type: 'setConsent'; value: boolean }
  | { type: 'submitStart' }
  | { type: 'submitError'; message: string }
  | { type: 'submitDone'; result: VerificationResult }
  | { type: 'dismissResumed' }
  | { type: 'reset' }

export const emptyDetails: Details = { firstName: '', lastName: '', dob: '', idNumber: '', email: '' }

export const initialState: FlowState = {
  step: 'welcome',
  country: null,
  docType: null,
  details: emptyDetails,
  captures: {},
  consent: false,
  submission: { status: 'idle' },
  resumed: false,
}

function revoke(c?: Capture) {
  if (c) URL.revokeObjectURL(c.url)
}

/** Is everything needed to *enter* this step already filled in? */
export function canEnter(step: StepId, s: FlowState): boolean {
  const doc = findDoc(s.country, s.docType)
  switch (step) {
    case 'welcome':
    case 'country':
      return true
    case 'details':
      return !!doc
    case 'document':
      return !!doc && !!s.details.idNumber
    case 'selfie':
      return !!doc && doc.sides.every((side) => s.captures[side] && s.captures[side]!.report.verdict !== 'fail')
    case 'review':
      return canEnter('selfie', s) && !!s.captures.selfie && s.captures.selfie.report.verdict !== 'fail'
    case 'result':
      return s.submission.status === 'done'
  }
}

export function reducer(s: FlowState, a: Action): FlowState {
  switch (a.type) {
    case 'go':
      return canEnter(a.step, s) ? { ...s, step: a.step } : s
    case 'setCountry':
      if (a.code === s.country) return s
      Object.values(s.captures).forEach(revoke)
      return { ...s, country: a.code, docType: null, captures: {}, details: { ...s.details, idNumber: '' } }
    case 'setDocType':
      if (a.docType === s.docType) return s
      Object.values(s.captures).forEach(revoke)
      return { ...s, docType: a.docType, captures: {}, details: { ...s.details, idNumber: '' } }
    case 'setDetails':
      return { ...s, details: { ...s.details, ...a.details } }
    case 'setCapture': {
      revoke(s.captures[a.slot])
      const captures = { ...s.captures }
      if (a.capture) captures[a.slot] = a.capture
      else delete captures[a.slot]
      return { ...s, captures }
    }
    case 'setConsent':
      return { ...s, consent: a.value }
    case 'submitStart':
      return { ...s, submission: { status: 'submitting' } }
    case 'submitError': {
      const attempts = s.submission.status === 'error' ? s.submission.attempts + 1 : 1
      return { ...s, submission: { status: 'error', message: a.message, attempts } }
    }
    case 'submitDone':
      return { ...s, submission: { status: 'done', result: a.result }, step: 'result' }
    case 'dismissResumed':
      return { ...s, resumed: false }
    case 'reset':
      Object.values(s.captures).forEach(revoke)
      return { ...initialState, step: 'country' }
  }
}

// ---------- Save & resume ----------
// Form answers are saved so a user who drops off can continue later.
// Photos are NOT saved: ID images should never sit in localStorage.

const KEY = 'kyc-demo:progress'

interface Saved {
  step: StepId
  country: string | null
  docType: DocType | null
  details: Details
}

export function save(s: FlowState) {
  if (s.step === 'result' || s.step === 'welcome') {
    localStorage.removeItem(KEY)
    return
  }
  const data: Saved = { step: s.step, country: s.country, docType: s.docType, details: s.details }
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    /* ignore */
  }
}

export function restore(): FlowState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return initialState
    const saved = JSON.parse(raw) as Saved
    const base: FlowState = {
      ...initialState,
      country: saved.country,
      docType: saved.docType,
      details: { ...emptyDetails, ...saved.details },
      resumed: true,
    }
    // Photos are not restored, so the furthest we can resume is the document step.
    const order: StepId[] = ['country', 'details', 'document']
    const target = order.includes(saved.step) ? saved.step : 'document'
    const step = [...order].reverse().find((st) => order.indexOf(st) <= order.indexOf(target) && canEnter(st, base))
    return { ...base, step: step ?? 'country' }
  } catch {
    return initialState
  }
}

export function clearSaved() {
  localStorage.removeItem(KEY)
}

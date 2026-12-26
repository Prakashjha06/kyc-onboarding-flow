export type StepId = 'welcome' | 'country' | 'details' | 'document' | 'selfie' | 'review' | 'result'

/** Steps shown in the progress bar (welcome and result sit outside it). */
export const PROGRESS_STEPS: { id: StepId; label: string }[] = [
  { id: 'country', label: 'Country' },
  { id: 'details', label: 'Details' },
  { id: 'document', label: 'ID document' },
  { id: 'selfie', label: 'Selfie' },
  { id: 'review', label: 'Review' },
]

export type DocType =
  | 'aadhaar'
  | 'pan'
  | 'passport'
  | 'driving_licence'
  | 'national_id'
  | 'emirates_id'

export type Side = 'front' | 'back'
export type CaptureSlot = Side | 'selfie'

export interface Details {
  firstName: string
  lastName: string
  dob: string // yyyy-mm-dd
  idNumber: string
  email: string
}

export type CheckStatus = 'pass' | 'warn' | 'fail'

export interface QualityCheck {
  id: 'resolution' | 'brightness' | 'sharpness' | 'glare'
  label: string
  status: CheckStatus
  value: string
  hint: string
}

export interface QualityReport {
  checks: QualityCheck[]
  verdict: CheckStatus
  /** Milliseconds the on-device analysis took. */
  ms: number
}

export interface Capture {
  url: string
  name: string
  width: number
  height: number
  report: QualityReport
}

export interface VerificationResult {
  status: 'approved' | 'manual_review'
  referenceId: string
  reasons: string[]
}

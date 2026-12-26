// Stand-in for the verification API. It waits like a real request would and
// decides the outcome from the on-device quality reports, so every path in the
// UI (approved, manual review, network error + retry) can be demoed.

import type { Capture, CaptureSlot, VerificationResult } from '../types'

export const demoSettings = { failNextSubmit: false }

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

const SLOT_LABEL: Record<CaptureSlot, string> = {
  front: 'ID front',
  back: 'ID back',
  selfie: 'Selfie',
}

export async function submitVerification(
  captures: Partial<Record<CaptureSlot, Capture>>,
): Promise<VerificationResult> {
  await delay(1600)
  if (demoSettings.failNextSubmit) {
    demoSettings.failNextSubmit = false
    throw new Error('The connection timed out before we got a reply.')
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('You seem to be offline.')
  }

  const reasons: string[] = []
  for (const [slot, cap] of Object.entries(captures) as [CaptureSlot, Capture][]) {
    const flagged = cap.report.checks.filter((c) => c.status !== 'pass').map((c) => c.label.toLowerCase())
    if (flagged.length) reasons.push(`${SLOT_LABEL[slot]}: ${flagged.join(', ')} below ideal`)
  }

  return {
    status: reasons.length ? 'manual_review' : 'approved',
    referenceId: 'VRF-' + Math.random().toString(36).slice(2, 10).toUpperCase(),
    reasons,
  }
}

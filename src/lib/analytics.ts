// A tiny funnel tracker. In production these events would go to the
// analytics pipeline; here they are kept in localStorage and shown in the
// "Funnel insights" panel so you can see where users get stuck.

import type { StepId } from '../types'

export type EventType =
  | 'step_view'
  | 'step_complete'
  | 'validation_error'
  | 'quality_result'
  | 'retake'
  | 'camera_denied'
  | 'resume'
  | 'submit'
  | 'submit_error'
  | 'submit_success'

export interface FlowEvent {
  type: EventType
  step: StepId
  at: number
  detail?: string
}

const KEY = 'kyc-demo:events'
const MAX = 300

function load(): FlowEvent[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as FlowEvent[]) : []
  } catch {
    return []
  }
}

let events: FlowEvent[] = load()
const listeners = new Set<() => void>()

function emit() {
  try {
    localStorage.setItem(KEY, JSON.stringify(events))
  } catch {
    /* storage full or blocked: keep in memory only */
  }
  listeners.forEach((l) => l())
}

export function track(type: EventType, step: StepId, detail?: string) {
  events = [...events, { type, step, at: Date.now(), detail }].slice(-MAX)
  emit()
}

export function clearEvents() {
  events = []
  emit()
}

export const getEvents = () => events

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Seconds spent on each step, measured from one step_view to the next. */
export function timePerStep(list: FlowEvent[], now = Date.now()): Partial<Record<StepId, number>> {
  const out: Partial<Record<StepId, number>> = {}
  const views = list.filter((e) => e.type === 'step_view')
  views.forEach((v, i) => {
    const end = views[i + 1]?.at ?? now
    out[v.step] = (out[v.step] ?? 0) + Math.max(0, end - v.at) / 1000
  })
  return out
}

export function countBy(list: FlowEvent[], type: EventType): number {
  return list.filter((e) => e.type === type).length
}

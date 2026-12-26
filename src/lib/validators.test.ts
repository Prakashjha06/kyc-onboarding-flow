import { describe, expect, it } from 'vitest'
import {
  ageOn,
  luhnCheckDigit,
  luhnValid,
  maskId,
  normalizeId,
  nricValid,
  validateDob,
  validateEmail,
  validateName,
  verhoeffCheckDigit,
  verhoeffValid,
} from './validators'
import { COUNTRIES, validateIdNumber } from './countries'

describe('Verhoeff (Aadhaar)', () => {
  it('accepts a number built with its own check digit', () => {
    const base = '23412341234'
    expect(verhoeffValid(base + verhoeffCheckDigit(base))).toBe(true)
  })
  it('catches every single-digit typo', () => {
    const base = '98765432101'
    const good = base + verhoeffCheckDigit(base)
    for (let i = 0; i < good.length; i++) {
      for (let d = 0; d <= 9; d++) {
        if (String(d) === good[i]) continue
        const bad = good.slice(0, i) + d + good.slice(i + 1)
        expect(verhoeffValid(bad)).toBe(false)
      }
    }
  })
  it('catches swapped neighbouring digits', () => {
    const good = '23412341234' + verhoeffCheckDigit('23412341234')
    const swapped = good[0] + good[2] + good[1] + good.slice(3)
    expect(verhoeffValid(swapped)).toBe(false)
  })
  it('rejects non-digits', () => expect(verhoeffValid('12ab')).toBe(false))
})

describe('Luhn (Emirates ID)', () => {
  it('validates a known good number', () => expect(luhnValid('79927398713')).toBe(true))
  it('rejects a typo', () => expect(luhnValid('79927398710')).toBe(false))
  it('builds check digits that validate', () => {
    const base = '78419901234567'
    expect(luhnValid(base + luhnCheckDigit(base))).toBe(true)
  })
})

describe('Singapore NRIC', () => {
  it('accepts the classic example S1234567D', () => expect(nricValid('S1234567D')).toBe(true))
  it('rejects a wrong check letter', () => expect(nricValid('S1234567A')).toBe(false))
  it('applies the +4 offset for T prefixes', () => expect(nricValid('T1234567J')).toBe(true))
  it('uses the FIN table for F prefixes', () => expect(nricValid('F1234567N')).toBe(true))
})

describe('every country sample passes its own rule', () => {
  for (const c of COUNTRIES)
    for (const d of c.docs)
      it(`${c.code} ${d.type}: ${d.sample}`, () => expect(validateIdNumber(d, d.sample)).toBeNull())
})

describe('ID rules', () => {
  const aadhaar = COUNTRIES[0].docs[0]
  const pan = COUNTRIES[0].docs[1]
  it('lets people type spaces and dashes', () => {
    expect(validateIdNumber(aadhaar, aadhaar.sample.replace(/(\d{4})/g, '$1 ').trim())).toBeNull()
    expect(normalizeId(' ab-cd 12 ')).toBe('ABCD12')
  })
  it('explains a business PAN', () => expect(validateIdNumber(pan, 'ABCCE1234F')).toMatch(/business/))
  it('rejects Aadhaar starting with 1', () => expect(validateIdNumber(aadhaar, '123456789012')).toMatch(/never start/))
})

describe('dates and names', () => {
  const today = new Date(2026, 11, 25)
  it('computes age around birthdays', () => {
    expect(ageOn('2008-12-25', today)).toBe(18)
    expect(ageOn('2008-12-26', today)).toBe(17)
  })
  it('rejects impossible dates', () => expect(ageOn('2001-02-30', today)).toBeNull())
  it('enforces the minimum age', () => {
    expect(validateDob('2008-12-26', 18, today)).toMatch(/at least 18/)
    expect(validateDob('2003-08-14', 21, today)).toBeNull()
  })
  it('allows accented and hyphenated names', () => {
    expect(validateName('José-María', 'First name')).toBeNull()
    expect(validateName("D'Souza", 'Last name')).toBeNull()
    expect(validateName('R2D2', 'First name')).not.toBeNull()
  })
  it('checks emails', () => {
    expect(validateEmail('a@b.co')).toBeNull()
    expect(validateEmail('a@b')).not.toBeNull()
  })
  it('masks all but the last 4', () => expect(maskId('ABCPE1234F')).toBe('••••••234F'))
})

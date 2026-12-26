import type { DocType, Side } from '../types'
import { luhnCheckDigit, luhnValid, normalizeId, nricValid, verhoeffCheckDigit, verhoeffValid } from './validators'

export interface DocRule {
  type: DocType
  label: string
  sides: Side[]
  idLabel: string
  placeholder: string
  /** A valid-looking sample number, used by the "Fill sample data" button. */
  sample: string
  /** Returns an error message, or null when the (normalized) number is fine. */
  validate: (normalized: string) => string | null
}

export interface Country {
  code: string
  name: string
  flag: string
  minAge: number
  docs: DocRule[]
}

const pattern =
  (re: RegExp, message: string) =>
  (v: string): string | null =>
    re.test(v) ? null : message

export const COUNTRIES: Country[] = [
  {
    code: 'IN',
    name: 'India',
    flag: '🇮🇳',
    minAge: 18,
    docs: [
      {
        type: 'aadhaar',
        label: 'Aadhaar card',
        sides: ['front', 'back'],
        idLabel: 'Aadhaar number',
        placeholder: '1234 5678 9012',
        sample: '23412341234' + verhoeffCheckDigit('23412341234'),
        validate: (v) => {
          if (!/^\d{12}$/.test(v)) return 'Aadhaar numbers have 12 digits.'
          if (/^[01]/.test(v)) return 'Aadhaar numbers never start with 0 or 1.'
          if (!verhoeffValid(v)) return 'This number fails the Aadhaar checksum. Check for a typo.'
          return null
        },
      },
      {
        type: 'pan',
        label: 'PAN card',
        sides: ['front'],
        idLabel: 'PAN',
        placeholder: 'ABCPE1234F',
        sample: 'ABCPE1234F',
        validate: (v) => {
          if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(v)) return 'PAN is 5 letters, 4 digits, then 1 letter (e.g. ABCPE1234F).'
          if (v[3] !== 'P') return 'The 4th letter of a personal PAN is P. This looks like a business PAN.'
          return null
        },
      },
      {
        type: 'passport',
        label: 'Passport',
        sides: ['front'],
        idLabel: 'Passport number',
        placeholder: 'K1234567',
        sample: 'K1234567',
        validate: pattern(/^[A-Z][1-9]\d{6}$/, 'Indian passport numbers are 1 letter then 7 digits.'),
      },
    ],
  },
  {
    code: 'US',
    name: 'United States',
    flag: '🇺🇸',
    minAge: 18,
    docs: [
      {
        type: 'driving_licence',
        label: "Driver's license",
        sides: ['front', 'back'],
        idLabel: 'License number',
        placeholder: 'D1234567',
        sample: 'D1234567',
        validate: pattern(/^[A-Z0-9]{4,16}$/, 'License numbers are 4 to 16 letters or digits.'),
      },
      {
        type: 'passport',
        label: 'Passport',
        sides: ['front'],
        idLabel: 'Passport number',
        placeholder: '567890123',
        sample: '567890123',
        validate: pattern(/^(\d{9}|[A-Z]\d{8})$/, 'US passport numbers are 9 digits, or 1 letter and 8 digits.'),
      },
    ],
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    flag: '🇬🇧',
    minAge: 18,
    docs: [
      {
        type: 'driving_licence',
        label: 'Driving licence',
        sides: ['front', 'back'],
        idLabel: 'Licence number',
        placeholder: 'MORGA753116SM9IJ',
        sample: 'MORGA753116SM9IJ',
        validate: pattern(
          /^[A-Z9]{5}\d{6}[A-Z9]{2}\d[A-Z]{2}$/,
          'UK licence numbers are 16 characters (e.g. MORGA753116SM9IJ).',
        ),
      },
      {
        type: 'passport',
        label: 'Passport',
        sides: ['front'],
        idLabel: 'Passport number',
        placeholder: '123456789',
        sample: '123456789',
        validate: pattern(/^\d{9}$/, 'UK passport numbers have 9 digits.'),
      },
    ],
  },
  {
    code: 'SG',
    name: 'Singapore',
    flag: '🇸🇬',
    minAge: 18,
    docs: [
      {
        type: 'national_id',
        label: 'NRIC / FIN card',
        sides: ['front', 'back'],
        idLabel: 'NRIC / FIN',
        placeholder: 'S1234567D',
        sample: 'S1234567D',
        validate: (v) => {
          if (!/^[STFG]\d{7}[A-Z]$/.test(v)) return 'NRIC/FIN is S, T, F or G, 7 digits, then a letter.'
          if (!nricValid(v)) return 'The last letter does not match. Check for a typo.'
          return null
        },
      },
      {
        type: 'passport',
        label: 'Passport',
        sides: ['front'],
        idLabel: 'Passport number',
        placeholder: 'K1234567A',
        sample: 'K1234567A',
        validate: pattern(/^[A-Z]\d{7}[A-Z]$/, 'Singapore passport numbers are a letter, 7 digits, a letter.'),
      },
    ],
  },
  {
    code: 'AE',
    name: 'United Arab Emirates',
    flag: '🇦🇪',
    minAge: 21,
    docs: [
      {
        type: 'emirates_id',
        label: 'Emirates ID',
        sides: ['front', 'back'],
        idLabel: 'Emirates ID number',
        placeholder: '784-1990-1234567-1',
        sample: '78419901234567' + luhnCheckDigit('78419901234567'),
        validate: (v) => {
          if (!/^784\d{12}$/.test(v)) return 'Emirates ID numbers are 15 digits starting with 784.'
          if (!luhnValid(v)) return 'This number fails the Emirates ID checksum. Check for a typo.'
          return null
        },
      },
      {
        type: 'passport',
        label: 'Passport',
        sides: ['front'],
        idLabel: 'Passport number',
        placeholder: 'A1234567',
        sample: 'A1234567',
        validate: pattern(/^[A-Z0-9]{6,9}$/, 'Passport numbers are 6 to 9 letters or digits.'),
      },
    ],
  },
]

export function findCountry(code: string | null): Country | undefined {
  return COUNTRIES.find((c) => c.code === code)
}

export function findDoc(code: string | null, type: DocType | null): DocRule | undefined {
  return findCountry(code)?.docs.find((d) => d.type === type)
}

export function validateIdNumber(rule: DocRule, raw: string): string | null {
  const v = normalizeId(raw)
  if (!v) return `Enter your ${rule.idLabel}.`
  return rule.validate(v)
}

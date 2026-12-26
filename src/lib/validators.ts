// Checksum and format validators used to catch typos *before* a request
// hits the verification backend. Each one is a pure function so it is easy to test.

// ---------- Verhoeff (used by India's Aadhaar) ----------
const V_D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
]
const V_P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
]
const V_INV = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9]

export function verhoeffValid(digits: string): boolean {
  if (!/^\d+$/.test(digits)) return false
  let c = 0
  const rev = digits.split('').reverse()
  for (let i = 0; i < rev.length; i++) c = V_D[c][V_P[i % 8][Number(rev[i])]]
  return c === 0
}

export function verhoeffCheckDigit(digits: string): string {
  let c = 0
  const rev = digits.split('').reverse()
  for (let i = 0; i < rev.length; i++) c = V_D[c][V_P[(i + 1) % 8][Number(rev[i])]]
  return String(V_INV[c])
}

// ---------- Luhn (used by UAE Emirates ID) ----------
export function luhnValid(digits: string): boolean {
  if (!/^\d+$/.test(digits)) return false
  let sum = 0
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i])
    if (i % 2 === 1) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
  }
  return sum % 10 === 0
}

export function luhnCheckDigit(digits: string): string {
  for (let d = 0; d <= 9; d++) if (luhnValid(digits + d)) return String(d)
  return '0'
}

// ---------- Singapore NRIC / FIN ----------
const NRIC_WEIGHTS = [2, 7, 6, 5, 4, 3, 2]
export function nricValid(value: string): boolean {
  const m = /^([STFG])(\d{7})([A-Z])$/.exec(value)
  if (!m) return false
  const [, prefix, digits, check] = m
  let sum = digits.split('').reduce((acc, d, i) => acc + Number(d) * NRIC_WEIGHTS[i], 0)
  if (prefix === 'T' || prefix === 'G') sum += 4
  const table = prefix === 'S' || prefix === 'T' ? 'JZIHGFEDCBA' : 'XWUTRQPNMLK'
  return table[sum % 11] === check
}

// ---------- Generic helpers ----------
/** Strips spaces and dashes and upper-cases, so users can type IDs the way they are printed. */
export function normalizeId(value: string): string {
  return value.replace(/[\s-]/g, '').toUpperCase()
}

export function ageOn(dobIso: string, today: Date = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobIso)
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const dob = new Date(y, mo - 1, d)
  if (dob.getFullYear() !== y || dob.getMonth() !== mo - 1 || dob.getDate() !== d) return null
  let age = today.getFullYear() - y
  const beforeBirthday =
    today.getMonth() < mo - 1 || (today.getMonth() === mo - 1 && today.getDate() < d)
  if (beforeBirthday) age--
  return age
}

export function validateName(value: string, label: string): string | null {
  const v = value.trim()
  if (!v) return `Enter your ${label.toLowerCase()}.`
  if (v.length < 2) return `${label} looks too short.`
  if (!/^[\p{L}][\p{L}' .-]*$/u.test(v)) return `${label} can only contain letters, spaces, apostrophes and hyphens.`
  return null
}

export function validateDob(value: string, minAge: number, today: Date = new Date()): string | null {
  if (!value) return 'Enter your date of birth.'
  const age = ageOn(value, today)
  if (age === null) return 'Enter a real date.'
  if (age < 0) return 'Date of birth cannot be in the future.'
  if (age < minAge) return `You need to be at least ${minAge} to open an account.`
  if (age > 120) return 'Check the year: that makes you over 120.'
  return null
}

export function validateEmail(value: string): string | null {
  const v = value.trim()
  if (!v) return 'Enter your email so we can tell you the result.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter an email like name@example.com.'
  return null
}

/** Shows only the last 4 characters of an ID, for the review screen. */
export function maskId(value: string): string {
  const v = normalizeId(value)
  if (v.length <= 4) return v
  return '•'.repeat(v.length - 4) + v.slice(-4)
}

# Verify: a KYC onboarding flow with on-device photo checks

A small React + TypeScript project I built while applying for the **Software Engineer I (Frontend)** role at AiPrise.
It is my take on the part of the product end users actually touch: the onboarding flow where they enter their details,
photograph their ID and take a selfie.

> Demo only. Not affiliated with AiPrise. Uses generated "specimen" documents; no data leaves the browser.

**Live demo:** https://prakashjha06.github.io/kyc-onboarding-flow/ · **Time to try:** about 2 minutes (every step has a "try a sample" button)

## The problem I focused on

In a KYC flow, most failed verifications and drop-offs come from two things:

1. **Bad photos.** Blurry, dark or glary ID images get rejected by the backend, and the user finds out minutes later,
   or by email after they have left.
2. **Typos in ID numbers.** A mistyped Aadhaar or NRIC number causes a mismatch that a human then has to look at.

Both can be caught **in the browser, before anything is uploaded**.

## What it does

| Feature | Why it matters |
| --- | --- |
| **On-device image quality checks** (resolution, lighting, focus via Laplacian variance, glare) in about 15-25 ms | User retakes the photo straight away instead of failing later. A "fail" blocks Continue, a "warn" lets them continue but flags possible manual review |
| **Checksum validation for ID numbers:** Aadhaar (Verhoeff), Emirates ID (Luhn), Singapore NRIC/FIN (weighted mod 11), plus format rules for PAN, passports and licences in 5 countries | Catches typos as the user types, with a message that says *what* is wrong ("this looks like a business PAN") |
| **Country → document rules**: each country lists its accepted IDs, which sides are needed, and the minimum age (UAE 21, others 18) | Mirrors how a global compliance product is configured |
| **Save and resume**: answers are saved to localStorage, **photos never are** | A user who drops off can continue later; ID images don't sit in storage |
| **Selfie with live camera** (getUserMedia, oval guide, mirror preview) and an upload fallback if camera access is denied | Works on laptops and phones |
| **Review screen** with the ID number masked, per-section Edit links, consent, and a retry flow on network errors that keeps the photos | No one has to re-take photos because of a timeout |
| **Funnel insights panel**: time per step, validation errors, retakes, failed photo checks, event log | The data a product team needs to find where users get stuck |
| **White-label theming:** `?brand=0f766e` re-colours the whole flow | A B2B onboarding flow needs to match each client's brand |
| **Accessibility**: labelled fields, `aria-invalid` and `aria-describedby`, an error summary that links to each field, focus moved to each step's heading, keyboard-only use, `prefers-reduced-motion` | Onboarding is for everyone |

## Try these paths

- **Happy path:** India → Aadhaar → "Fill sample data" → "Good" samples → Submit → *Verification complete*
- **Typo:** type `2341 2341 2345` as the Aadhaar number → checksum error
- **Bad photo:** pick the "Blurry", "Too dark" or "Glare" sample → see the check that failed and the fix
- **Manual review:** use a photo that only gets a warning → the result screen explains why it went to review
- **Network failure:** open *Funnel insights* → tick "Make the next submit fail" → Submit → Try again
- **Resume:** fill in your details, reload the page → you're back where you were
- **Theme:** add `?brand=0f766e` to the URL

## Tech

- React 19, TypeScript (strict), Vite. No UI library, no state library.
- The flow is a typed `useReducer` state machine with step guards (`canEnter`), so the user can't reach a step
  without what it needs (for example, Selfie stays locked until both ID photos pass).
- The pixel analysis (`src/lib/imageQuality.ts`) and the validators (`src/lib/validators.ts`) are pure functions with
  **40 unit tests** (Vitest). For example, one test proves the Aadhaar checksum catches every single-digit typo.
- Images are scaled to 800 px before analysis, so scores are comparable and fast on low-end phones.

```
src/
  lib/validators.ts      Verhoeff, Luhn, NRIC, age, name, email
  lib/countries.ts       country → document rules
  lib/imageQuality.ts    resolution / brightness / sharpness / glare
  lib/samples.ts         generated specimen IDs for the demo
  lib/analytics.ts       funnel events
  lib/mockApi.ts         stand-in verification API
  state/flow.ts          reducer, step guards, save & resume
  steps/                 one component per screen
```

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 40 unit tests
npm run build    # static build in dist/
```

## What I'd do next with real backend access

- Document edge detection and auto-capture when the card is steady and in frame
- MRZ / OCR read-back to pre-fill name and date of birth, and cross-check them with what the user typed
- Passive liveness hints on the selfie (face size, centred, eyes open) before upload
- Send funnel events to the real analytics pipeline, and A/B test copy on the steps with the most drop-off
- i18n (Hindi, Arabic with RTL)

---

Built by **Prakash Jha** · B.Tech CSD, 2026 · [GitHub](https://github.com/Prakashjha06)

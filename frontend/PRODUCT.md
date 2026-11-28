# Product

<!-- impeccable:product-schema 1 -->

> Init was answered from the codebase and the user's written brief (no interview round, at the user's request). Facts marked *(inferred)* come from code, not from the user.

## Platform

web

## Users
Charge nurses on a postpartum / obstetrics unit, working fast at a hospital workstation. Their job: scan a worklist of recently discharged postpartum patients, spot who needs action now (critical, review, outreach), open that patient's chart, read the SBAR handoff, and intervene, including texting the patient directly. Secondary audience for this build: hackathon judges watching the dashboard on a projector.

## Product Purpose
Companion Loop is a postpartum remote-monitoring nurse dashboard. Patients answer automated multilingual SMS check-ins; an AI triage layer classifies each reply RED / YELLOW / AMBER / GREEN and drafts an SBAR handoff, deflects routine FAQs, and escalates only the exceptions to nurses. Success: a nurse sees who needs action within seconds and can act without reading the whole census.

## Positioning
Exception-only triage for discharged postpartum patients over plain SMS, in the patient's own language (e.g. Tigrinya, Somali, Arabic), with antipyretic-masked-fever detection and interpreter flagging built into the alert itself. *(inferred from seed data and alert logic)*

## Operating Context
- Hospital workstation, desktop browser, 1280–1920px wide; also shown on a projector for judging.
- Worklist of triage cards (sorted RED, YELLOW, AMBER), a census table of all enrolled patients, a patient chart view with a clinical summary/SBAR document and a nurse-facing phone showing the live SMS thread.
- Hybrid live mode: one patient (Selam T., PT-1041) is wired to a live SMS backend; the rest is mock demo data. A companion demo phone app plays the patient.
- Clinician login / lock screen and a profile menu with preferences (e.g. alert chime). *(inferred)*

## Capabilities and Constraints
- Triage colors are fixed in meaning: RED = critical / immediate escalation, YELLOW = nurse review, AMBER (orange) = outreach / no response, GREEN = stable. Shades may change for contrast; meaning may not.
- Live alerts carry a LIVE badge; new alerts chime; changed census rows flash.
- Nurse can acknowledge alerts, reclassify a patient's status manually, and send SMS as nurse.
- Classification is deterministic; summaries are descriptive only, not diagnoses.
- React + Vite + TypeScript + Tailwind v4, lucide-react icons. No heavy new dependencies.

## Brand Commitments
- Name: Companion Loop.
- Footer text must remain exactly: "PHIPA-Aware | Local Data Sovereignty | Mock Demo Data Only".
- The nurse phone deliberately mirrors the patient demo phone (iPhone frame, iMessage bubbles, typing indicator).
- Voice: calm, trustworthy, clinical, high-legibility. Not playful, not marketing.

## Evidence on Hand
- All patients are mock demo data (src/data/seed.ts, src/data/threads.ts) except the live SMS thread for PT-1041. No real patient data, testimonials, outcomes, or clinical validation claims exist; do not fabricate them.

## Product Principles
1. Exceptions first: the worklist shows only who needs action; everything else is one click away.
2. The patient, their status, and the key vital are the first things read on any card.
3. Trust through restraint: no decoration, no alarm theatre beyond what the triage level warrants.
4. Language equity is clinical information, not a footnote (interpreter flags travel with the alert).
5. The nurse stays in control: AI drafts and deflects, the nurse decides and can always intervene.

## Accessibility & Inclusion
WCAG AA contrast minimum, including on yellow and amber status surfaces; readable on a projector (type size and contrast matter). Full keyboard access with visible focus rings. Status never conveyed by color alone (tag text accompanies color).

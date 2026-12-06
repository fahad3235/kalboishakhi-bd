# Kalboishakhi BD — Nor'wester Safety Guide for Bangladesh

An offline, bilingual (English / বাংলা) safety guide for **Kalboishakhi** — the violent pre-monsoon thunderstorms (nor'westers) that strike Bangladesh in March, April and May. It explains what a Kalboishakhi is, helps you judge the risk from what you can see and hear right now, gives a before/during/after safety checklist, teaches the facts, and lets you log the storms you experience — all in your browser, with no network requests and no account.

## The problem

Kalboishakhi storms arrive with almost no warning: sudden gusts, lightning, hail and heavy rain, often in the afternoon or evening. The 1989 Daulatpur–Saturia tornado killed about 1,300 people — the deadliest tornado in recorded history — and lightning kills roughly 300 people a year in Bangladesh. People need plain, verified safety guidance in Bangla and English that works offline, on a basic phone, during a power cut.

## Features

- **Guide** — what a Kalboishakhi is, a live season badge (in-season / peak season / off-season, with a countdown in days to the next season start on 15 March), and six verified facts.
- **Risk Check** — tick what you observe (sky, wind, temperature, thunder, hail, time of day). A weighted score (0–28) gives a Low / Moderate / High / Very high level with advice for each level, a "check BMD" note, and a clear label: *a guide, not a forecast*.
- **Safety** — a 15-item checklist in three phases (Before 5, During 6, After 4), saved in your browser with a progress bar.
- **Learn** — how a Kalboishakhi forms (5 steps), six warning signs, a wind-speed guide table (bands <40, 40–59, 60–79, 80–99, ≥100 km/h — labelled a guide, not an official BMD scale), the 1989 tornado story, lightning facts, five myths vs facts, and four FAQs.
- **Quiz** — 8 questions drawn only from the verified facts, with shuffled options, a per-answer explanation, and a persisted best score.
- **My Storms** — log a storm (validated date, place, optional wind estimate, hail, damage, notes), with stats (storms logged, hail storms, worst wind), single-entry delete, JSON export / strict import, and typed-`DELETE` erase-all.
- **Bilingual** — full English / বাংলা toggle, persisted, with Bengali digits throughout in Bangla mode.

## Stack

Plain HTML, CSS and JavaScript. No build step, no dependencies, no frameworks, no external fonts or images (inline SVG only). Classic scripts — `file://` cannot load ES modules. Data and pure logic live in `js/data.js` (`window.KalboishakhiData`); the UI lives in `js/app.js`. Storage is `localStorage` only; the app makes zero network requests.

## Run it

Open `index.html` in any modern browser, or serve the folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Test it

```bash
node tests/test.mjs        # unit tests (pure logic)
node tests/smoke.mjs 1280  # headless-Chrome smoke test, desktop
node tests/smoke.mjs 390   # headless-Chrome smoke test, mobile
```

The smoke test drives the Playwright-cached `headless_shell` over raw CDP with Node's built-in WebSocket — no npm dependencies. See `TEST_RESULTS.md` for the real counts.

## Sources (facts verified 2026-12-06)

Every dated or numbered claim in the app was web-verified on 2026-12-06:

- **Name & season** — Kalboishakhi means "calamity of Baishakh" (Bengali month mid-April–mid-May); also called nor'wester, blowing in from the northwest in the pre-monsoon months March, April and May, when the land is hottest.
- **Formation** — dry westerly winds meet warm, moist air from the Bay of Bengal, throwing up towering thunderclouds — often over West Bengal and the Chhotanagpur plateau — that travel south-east across Bangladesh.
- **Wind** — BMD typically warns of 60–80 km/h winds; severe nor'westers have topped 160 km/h (reported usual range 113–130 km/h, often over 162 km/h).
- **1989 tornado** — Daulatpur–Saturia tornado, 26 April 1989, ~6:30 pm: about 1,300 dead (WMO estimate), 12,000 injured, 80,000 homeless — the deadliest tornado in recorded history; ~80 km path, ~1.5 km wide, rated F3.
- **Lightning** — declared a natural disaster in Bangladesh on 17 May 2016; more than 80 people killed by lightning in two days that May; more than 3,600 killed by lightning since 2015, roughly 300 a year on average.
- **Tornado frequency** — Bangladesh sees about 6 tornadoes a year on average, with the peak in April; tornadoes mainly occur in pre-monsoon (March–May) and post-monsoon (October–November).
- **Emergency number** — 999 (national emergency). BMD = Bangladesh Meteorological Department.

## Limitations

- The Risk Check is a guide based on observable warning signs, **not a forecast** — it cannot replace BMD warnings, and conditions can change in minutes.
- The wind-speed table is a plain-language guide, **not an official BMD scale**.
- Season and risk logic use the device's local date and time.
- Storm logs and quiz scores live only in the browser's `localStorage`; clearing browser data erases them (export a JSON backup first).
- No live weather data: the app is fully offline by design.

## Status

**BUILT — awaiting repo creation/push by parent.** Local build complete and tested (see `TEST_RESULTS.md`): 49 unit tests and 57 smoke checks green at both 1280px and 390px.

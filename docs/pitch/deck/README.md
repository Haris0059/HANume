# FactCheck 4-minute pitch deck

Open `index.html` in Chrome (double-click works, no internet needed). Colours and logo are the web app's
(Apple blue `#0071e3` shield and "Fact**Check**" from `frontend/src/shared/components/ui.tsx`, no gradients, D55/D56; verdict colours from `ResultCard.tsx`).

| Key | Action |
|---|---|
| → / Space / click | next slide |
| ← / right-click | previous slide |
| 1–9, 0 | jump to slide (0 = slide 10) |
| F | full screen |
| N | speaker notes with timings (visible on screen: rehearsal only) |
| T / R | rehearsal timer start-stop / reset (turns red after 4:00) |

| # | Slide | Time |
|---|---|---|
| 1 | Title + pitch line + team | 0:00 |
| 2 | Hook: edited bus-fare screenshot vs the published page | 0:10 |
| 3 | Problem: who needs it, desks are slow, chatbots invent sources | 0:40 |
| 4 | How it works + **demo video** (loops on the right) | 1:05 |
| 5 | Edited screenshot: the 3 changed regions | 2:00 |
| 6 | Why trust it: AI points to IDs, quotes from the DB, verdict by code | 2:25 |
| 7 | Test results (from `docs/test-plan.md`) | 2:55 |
| 8 | Business model: Free, Pro, Newsroom, Enterprise, Education | 3:15 |
| 9 | Go to market + competition | 3:40 |
| 10 | Close | 3:50 |

## Where things come from
- `assets/demo.mp4`: screen recording of the web app in its blue design (`npm run dev` on main 635c8f8, 18 Dec 2026), 27 s, silent.
  **Recorded in demo mode (fake API, sample data)**, so a yellow "Demo mode" bar and "demo data" tags are visible.
  To replace it with a recording of the real backend, save the new clip as `assets/demo.mp4` (16:9, silent).
- `assets/fc302-shared.png`, `assets/s02-original.png`: from `data/sample-pack/` (FC-302 and S-02).
- Slide 5 boxes: the 3 regions `backend/app/engine/image_diff.py` finds on FC-302 vs S-02.
- Slide 7 numbers: `docs/test-plan.md` summary. Prices: `docs/business-plan.md`.

## One file to send
`python3 build-single.py` writes `FactCheck-Pitch.html` with the images and video inlined.

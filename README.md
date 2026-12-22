# DSA Mission Tracker

A focused, local-first personal study tracker for a **161-day DSA-in-Python mission**:
**1 January 2027 → 10 June 2027** (Asia/Kolkata).

The tracker only reports what you actually record. Nothing is pre-filled, simulated, or
auto-reset.

## Mission rules (fixed by design)

| Rule | Value |
| --- | --- |
| Start | 1 January 2027 |
| End | 10 June 2027 |
| Duration | 161 days |
| Weekday study minimum (Mon–Fri) | 8 hours (extra time always counts) |
| Weekend study minimum (Sat–Sun) | 10 hours (extra time always counts) |
| Total planned study | 115 × 8h + 46 × 10h = **1,380 hours** |
| LeetCode | At least **1 solved** problem per day (attempted ≠ solved) |
| Grace day | One per calendar month; protects the streak without counting the day as complete |
| Time zone | Asia/Kolkata (IST) for all date boundaries |

A day counts as **complete** only when both are recorded for that date:

1. at least the 8h/10h study minimum logged manually (9h on a weekday or 12h on a weekend is
   fine and counts),
2. at least one LeetCode problem marked **solved** (attempts are counted separately and
   never count as solved).

Past days without both tasks stay visible as incomplete/missed. Future days can never
be completed. Study time is entered manually; there is no automatic timer. Minimums cannot be
lowered, and a grace day protects an active streak without faking a complete day.

**Mission weeks and months:** weeks are 7-day blocks counted from Day 1, not calendar
Mon–Sun weeks — Week 1 is **1–7 Jan**, Week 2 is **8–14 Jan**, and so on (23 weeks × 60h =
1,380h; each week is 5 × 8h weekdays + 2 × 10h weekend days = **60h**). “This week” in the
Study Tracker uses that block and its 60h target. Monthly targets use every mission day in
that calendar month (e.g. January 2027 = 21 weekdays × 8h + 10 weekend days × 10h = **268h**).

## Pages

- **Dashboard** — today's loop first: day number, streak-risk banner, completion-seal
  moment, grace day, check-in, pace, and today's plan / plan for tomorrow. A compact metric
  strip holds streaks, weekly consistency, grace day, days done/left, and study totals.
  Below it are collapsible weekly review (open by default on Sundays, with reflection),
  **Calendar / 161-day chain tabs** (the chain keeps day 7/14/30/60/100 milestone marks;
  tapping a calendar date opens that study record), collapsible milestones, pre-mission
  countdown, backup reminder, and a copyable summary.
- **Study Tracker** — manual study entries with hours, minutes, category, and what you
  studied via the **Add study time** button/modal; edit/delete entries, per-date record
  history, search and category filter across all old entries, weekly and monthly totals.
- **LeetCode Tracker** — today's solved/attempted status, link to LeetCode, **Add problem**
  button/modal with duplicate protection (same problem or URL on the same day is blocked), a
  star mark for tricky problems to do again, a mistake/notes box shown on revision,
  difficulty and topic, searchable/filterable history (search includes mistake notes),
  easy/medium/hard counts.
- **Revision** — queue of starred problems and mistake notes, oldest revision first, with
  "Mark revised today" / undo; collapsible topic strength list sorted weakest first (solved,
  attempted, mistake notes, last practiced).
- **Analytics** — compact metric strip and three tabs: **Study trends** (daily bars vs
  target, cumulative planned vs actual), **Study mix** (weekly study, category
  distribution, monthly record), and **LeetCode & streaks** (weekly solved problems stacked
  by difficulty plus streak stats). Charts render only from recorded data.
- **Settings** — theme (dark default / light), reminder times and notification permission,
  JSON export, import with **Merge** or **Replace**, reset with confirmation, plus
  collapsible mission rules and about sections.

Keyboard shortcuts on a laptop: `L` opens the quick log, `C` opens LeetCode, `?` shows the
shortcut list, and `Esc` closes dialogs. Shortcuts are ignored while typing in a field.

## Quick start (local)

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 31 core-logic tests (node:test)
npm run build      # production build into dist/
npm run preview    # serve the production build locally
```

The app opens directly on **Day 1 (Friday, 1 January 2027)** even if the real date is earlier,
so you can use and test it immediately. Records logged before 1 January 2027 are saved as real
records for those dates — use **Reset all data** before starting for real.

## Data & backups

- All data lives in this browser's **LocalStorage** under the key `dsa-mission-tracker:v1`.
  There is no account, no server database, and no analytics.
- Use **Settings → Export JSON backup** regularly. The app shows how old your last export
  is and warns when no backup exists or the last one is over 7 days old.
- **Import** validates the file, rejects future records, normalizes invalid entries, and opens
  a confirmation preview with two choices:
  - **Merge with current data** combines sessions and problems, skips exact duplicates, keeps
    local settings/theme, and keeps one grace day per month (local grace day wins).
  - **Import and replace** swaps all current records for the backup.
  Older backups containing removed GitHub fields import safely: those fields are dropped and
  study/LeetCode records are preserved.
- LocalStorage is per browser/profile and can be lost if site data is cleared. Export is the
  backup mechanism.
- **Reset all data** requires typing `RESET` and cannot be undone.

### Opening before 1 January 2027

There is no separate preview mode. Any real date before 1 January 2027 is treated as
mission day 1 so the tracker is immediately usable, and the Dashboard shows a countdown to
the real start. Anything you log is stored as a real record for that date. Reset all data
before the real mission starts if you used test entries.

## Reminders — important limitation

Daily in-app reminders and browser notifications are checked **only while this tab is
open**. They are not background push notifications. A service worker plus a push backend
would be required to notify when the site is closed; that is intentionally not implemented.
Reminder times use Asia/Kolkata.

## Deploying to Vercel

The project is a standard static Vite app.

1. Push the repository to your Git provider.
2. In Vercel, **Import** the repository. Framework preset: **Vite**.
   - Build command: `npm run build`
   - Output directory: `dist`
3. Deploy. Routing uses URL hashes (`#/dashboard`, `#/study`, …), so no SPA rewrite rules
   are needed.

## Project structure

```
src/lib/constants.js       Mission constants, categories, difficulties
src/lib/dates.js           Asia/Kolkata date keys and formatting helpers
src/lib/mission.js         Phase, targets, elapsed days, date resolution
src/lib/stats.js           Day stats, streaks, weekly review, revision queue, topic strength
src/lib/storage.js         Defaults, LocalStorage load/save, export/import/merge validation
src/lib/achievements.js    Milestones unlocked only from real thresholds
src/lib/lastEntry.js       Remembers last category/duration for faster manual logging
src/lib/quickLog.js        Carries the L shortcut across routes to the dashboard quick log
src/store/reducer.js       Pure reducer (unit tested in Node)
src/store/AppContext.jsx   Provider: persistence, reminders, toasts, theme
src/components/            Layout, UI primitives, progress ring, icons
src/pages/                 Dashboard, StudyTracker, LeetCodeTracker, RevisionQueue, Analytics, Settings
tests/core.test.js         31 node:test tests for logic, storage, reducer
```

## Testing checklist (manual)

Run `npm run dev`, open the app, and verify:

**Active day (opens directly on Day 1 before 1 Jan 2027; real date afterwards)**
- [ ] Before the real start, the Dashboard shows a countdown to 1 Jan 2027 and a preview of
      Day 1.
- [ ] No study timer exists; time is added only through the manual form.
- [ ] Study Tracker: open **Add study time**, enter hours/minutes/category/what you studied
      → the dialog closes, the entry appears in history labeled `Manual`, and a toast
      confirms the duration.
- [ ] Study Tracker shows **This week · 1 Jan – 7 Jan · / 60h** and **This month · January
      2027 · / 268h** on Day 1 (not a Mon–Sun week or an 8h target).
- [ ] Manual entries can be edited and deleted.
- [ ] Logging study that meets the 8h weekday / 10h weekend target marks the study task met;
      partial time keeps the day incomplete.
- [ ] Add a problem with the star mark and a mistake note → history shows **Do again** and
      the note under **Remember next time**; the star button toggles it later and the note
      can be edited.
- [ ] Add a LeetCode problem as **Attempted** while study target is met → today still shows
      incomplete ("attempted does not count").
- [ ] Toggle it to **Solved** → today's LeetCode requirement is met, difficulty counts update.
- [ ] Adding the same problem URL again for the same date is rejected as a duplicate.
- [ ] No GitHub tracker, nav tab, settings section, or contribution prompt appears; an old
      `#/github` link opens the Dashboard instead.
- [ ] Target is 8h on a weekday and 10h on a weekend date (e.g. 2027-01-02).
- [ ] Full 8h logs as complete only when at least one solved LeetCode problem is also logged;
      partial study keeps the day incomplete.
- [ ] Reload the page → all data persists.
- [ ] Analytics shows charts populated from real data only; dark/light toggle restyles them.
- [ ] Dashboard calendar tab: click a past/current date → Study Tracker opens on that date;
      month arrows stay inside Jan–Jun 2027.
- [ ] Dashboard **161-day chain** tab shows 5 milestone marks (days 7, 14, 30, 60, 100).
- [ ] Weekly review is collapsed by default on non-Sundays and opens on click; it is open by
      default on a Sunday. Milestones is collapsed and opens on click.
- [ ] Save a plan for tomorrow, reload → it persists; when today has a saved plan it appears
      at the top with **Clear**.
- [ ] Revision page lists starred/note problems, filters work, **Mark revised today** persists
      across reload and does not change completed days; Topic strength starts collapsed and
      opens to show weakest first.
- [ ] Study Tracker search finds entries by note, category label, or date; clearing filters
      returns to the daily record. Editing/deleting a search result affects its real date.
- [ ] Keyboard: `L` opens quick log, `C` opens LeetCode, `?` opens shortcuts, `Esc` closes.

**Rules & dates**
- [ ] A past date with missing work stays incomplete forever.
- [ ] Future dates in date pickers are blocked (`max` = today); manually added future records
      cannot complete.
- [ ] After 10 June 2027 the Dashboard switches to the ended final-record view.

**Data**
- [ ] Export JSON downloads a file; "last export" updates.
- [ ] Import an earlier export → preview appears; **Import and replace** restores it.
- [ ] Import and choose **Merge with current data** → local theme/settings stay, records
      combine, duplicate sessions/problems are skipped.
- [ ] Import malformed JSON → clear error, no data changed.
- [ ] Import a file containing only future records → rejected.
- [ ] Reset requires typing `RESET` and clears all records.
- [ ] Reminder page states notifications only work while the tab is open; test reminder
      either fires a browser notification (if granted) or an in-app toast.

**Layout & accessibility**
- [ ] Desktop: fixed sidebar, six pages reachable.
- [ ] Mobile (≈390px): bottom navigation with six tabs; no horizontal page overflow.
- [ ] Keyboard: skip link, focus-visible rings, modals close on Escape.

Core logic, storage, reducer, dedupe, and import/export rules are covered automatically by
`npm test`.

## Design decisions

- Dark theme by default with an optional light theme; green accent; no gradients or
  marketing noise.
- Strict honesty over streak vanity: attempted ≠ solved, study time is entered manually as
  claimed, and missing past days are shown, not hidden.
- Mission completion % is actual recorded hours ÷ 1,380 planned hours.

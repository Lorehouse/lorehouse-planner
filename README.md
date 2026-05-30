# Lorehouse Planner

A homeschool curriculum planner built with Vite (vanilla JS). Tracks children, subjects, flexible schedules, holidays, and visualizes subject density over time.

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Run the dev server
npm run dev
```

Then open http://localhost:5173 in your browser.

## Building for production

```bash
npm run build
# output goes to dist/
```

## Project structure

```
src/
  main.js          # entry point, routing
  state.js         # all data, date helpers, scheduling logic
  styles.css       # global styles + CSS variables
  ui.js            # shared UI utilities (toast)
  views/
    week.js        # week-at-a-glance grid
    day.js         # per-child day view
    density.js     # Chart.js subject density lines
    setup.js       # children / subjects / assignments / holidays
```

## Data

Everything is stored in `localStorage` under the key `hs-planner-v1`. No server needed.

To reset all data, run in the browser console:
```js
localStorage.removeItem('hs-planner-v1'); location.reload();
```

## Frequency types

| Key | Meaning |
|-----|---------|
| `daily` | Every school day |
| `mwf` | Monday, Wednesday, Friday |
| `tt` | Tuesday, Thursday |
| `mf` | Monday and Friday only |
| `weekly` | One specific weekday |
| `nth` | Every Nth school day (skips weekends & holidays automatically) |

## Planned features

- [ ] Drag-to-reorder subjects within a day
- [ ] Copy a week's schedule to another week
- [ ] Date range per assignment (already supported in data; UI coming)
- [ ] Export to PDF / printable week view
- [ ] iCal / Google Calendar sync

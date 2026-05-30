// ── DEFAULT STATE ──────────────────────────────────────────────────────────
const STORAGE_KEY = 'hs-planner-v1';

export const state = {
  children: [
    { id: 'c1', name: 'Child 1', color: '#2563eb' },
  ],
  subjects: [
    { id: 's1', name: 'Language Arts', category: 'LA', color: '#2563eb' },
    { id: 's2', name: 'Math',          category: 'Math', color: '#b45309' },
    { id: 's3', name: 'Science',       category: 'Sci',  color: '#7c3aed' },
    { id: 's4', name: 'History',       category: 'Hist', color: '#b91c1c' },
    { id: 's5', name: 'Art / Music',   category: 'Art',  color: '#0891b2' },
    { id: 's6', name: 'Pool / Swim',   category: 'Pool', color: '#0369a1' },
  ],
  assignments: [],
  holidays: [
    { id: 'h1', date: '2025-07-04', name: 'Independence Day' },
    { id: 'h2', date: '2025-09-01', name: 'Labor Day' },
  ],
  dayOffs: {},           // { 'YYYY-MM-DD': true }
  currentWeek: getMonday(new Date()),
  currentView: 'week',
  densityChild: 'all',
  densityRange: '12w',
  dayViewSelection: null,  // populated on first render
  dayViewDate: null,
};

// ── DATE HELPERS ───────────────────────────────────────────────────────────
export function getMonday(d) {
  const dt = new Date(d);
  const day = dt.getDay();
  const diff = dt.getDate() - day + (day === 0 ? -6 : 1);
  dt.setDate(diff);
  dt.setHours(0, 0, 0, 0);
  return dt.toISOString().split('T')[0];
}

export function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}

export function isWeekend(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  return d.getDay() === 0 || d.getDay() === 6;
}

export function isHoliday(dateStr) {
  return state.holidays.some(h => h.date === dateStr);
}

export function isDayOff(dateStr) {
  return !!state.dayOffs[dateStr];
}

export function isSchoolDay(dateStr) {
  return !isWeekend(dateStr) && !isHoliday(dateStr) && !isDayOff(dateStr);
}

export function getWeekDates(mondayStr) {
  return [0, 1, 2, 3, 4].map(i => addDays(mondayStr, i));
}

export function formatDate(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatDateLong(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatWeekRange(mondayStr) {
  const fri = addDays(mondayStr, 4);
  const m = new Date(mondayStr + 'T12:00:00');
  const f = new Date(fri + 'T12:00:00');
  const mo = m.toLocaleDateString('en-US', { month: 'long' });
  const fo = f.toLocaleDateString('en-US', { month: 'long' });
  if (mo === fo) return `${mo} ${m.getDate()}–${f.getDate()}, ${m.getFullYear()}`;
  return `${m.toLocaleDateString('en-US', { month: 'short' })} ${m.getDate()} – ${f.toLocaleDateString('en-US', { month: 'short' })} ${f.getDate()}, ${m.getFullYear()}`;
}

export function uniqueId() {
  return Math.random().toString(36).slice(2, 9);
}

export function hexToLight(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},0.12)`;
}

// ── SCHEDULING LOGIC ───────────────────────────────────────────────────────

/**
 * Count school days from startStr up to and including dateStr.
 * Used for "every Nth school day" scheduling.
 */
function getNthSchoolDay(dateStr, startStr) {
  let count = 0;
  let cur = startStr;
  while (cur <= dateStr) {
    if (isSchoolDay(cur)) count++;
    if (cur === dateStr) return count;
    cur = addDays(cur, 1);
  }
  return count;
}

/**
 * Does this assignment's frequency rule fire on this date?
 * freq shapes:
 *   { type: 'daily' }
 *   { type: 'mwf' }
 *   { type: 'tt' }
 *   { type: 'mf' }
 *   { type: 'weekly', weekday: 1 }   (1=Mon … 5=Fri)
 *   { type: 'nth', n: 3 }            (every 3rd school day from startDate)
 *   { type: 'days', days: [1,3] }    (specific weekday numbers)
 */
export function matchesFrequency(freq, dateStr, startStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const wd = d.getDay(); // 0=Sun … 6=Sat

  if (wd === 0 || wd === 6) return false;

  switch (freq.type) {
    case 'daily':   return true;
    case 'mwf':     return [1, 3, 5].includes(wd);
    case 'tt':      return [2, 4].includes(wd);
    case 'mf':      return [1, 5].includes(wd);
    case 'weekly':  return wd === (freq.weekday ?? 1);
    case 'nth': {
      const n = freq.n || 3;
      const nth = getNthSchoolDay(dateStr, startStr);
      return nth % n === 1;
    }
    case 'days':    return (freq.days || []).includes(wd);
    default:        return false;
  }
}

export function getAssignmentsForDate(childId, dateStr) {
  if (!isSchoolDay(dateStr)) return [];
  return state.assignments.filter(a => {
    if (a.childId !== childId) return false;
    const start = a.startDate || '2025-06-01';
    const end   = a.endDate   || '2099-12-31';
    if (dateStr < start || dateStr > end) return false;
    return matchesFrequency(a.frequency, dateStr, start);
  });
}

// ── PERSISTENCE ────────────────────────────────────────────────────────────
export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      children:    state.children,
      subjects:    state.subjects,
      assignments: state.assignments,
      holidays:    state.holidays,
      dayOffs:     state.dayOffs,
    }));
  } catch (e) {
    console.warn('Could not save to localStorage:', e);
  }
}

export function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      Object.assign(state, {
        children:    saved.children    ?? state.children,
        subjects:    saved.subjects    ?? state.subjects,
        assignments: saved.assignments ?? state.assignments,
        holidays:    saved.holidays    ?? state.holidays,
        dayOffs:     saved.dayOffs     ?? state.dayOffs,
      });
    }
  } catch (e) {
    console.warn('Could not load from localStorage:', e);
  }
}

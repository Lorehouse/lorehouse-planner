import {
  state, getWeekDates, formatDate, formatWeekRange,
  addDays, isSchoolDay, isHoliday, isDayOff,
  getAssignmentsForDate, hexToLight, save,
} from '../state.js';
import { showToast } from '../ui.js';

export function renderWeek(el, rerender) {
  const dates = getWeekDates(state.currentWeek);
  const today = new Date().toISOString().split('T')[0];

  // ── header ──
  const header = document.createElement('div');
  header.className = 'week-header';

  const weekNav = document.createElement('div');
  weekNav.className = 'week-nav';
  weekNav.innerHTML = `
    <button id="wk-prev" aria-label="Previous week">‹</button>
    <span class="week-label">${formatWeekRange(state.currentWeek)}</span>
    <button id="wk-next" aria-label="Next week">›</button>
  `;
  header.appendChild(weekNav);

  const todayBtn = document.createElement('button');
  todayBtn.className = 'btn';
  todayBtn.textContent = 'Today';
  todayBtn.onclick = () => { state.currentWeek = getMonday(new Date()); rerender(); };

  function getMonday(d) {
    const dt = new Date(d); const day = dt.getDay();
    const diff = dt.getDate() - day + (day === 0 ? -6 : 1);
    dt.setDate(diff); dt.setHours(0,0,0,0);
    return dt.toISOString().split('T')[0];
  }

  const dayOffBtn = document.createElement('button');
  dayOffBtn.className = 'btn';
  dayOffBtn.style.fontSize = '11px';
  dayOffBtn.textContent = 'Toggle day off…';
  dayOffBtn.onclick = () => promptToggleDayOff(dates, rerender);

  const copyBtn = document.createElement('button');
  copyBtn.className = 'btn';
  copyBtn.style.fontSize = '11px';
  copyBtn.textContent = 'Copy week…';
  copyBtn.onclick = () => copyWeekToClipboard(dates);

  header.appendChild(todayBtn);
  header.appendChild(dayOffBtn);
  header.appendChild(copyBtn);
  el.appendChild(header);

  weekNav.querySelector('#wk-prev').onclick = () => {
    state.currentWeek = addDays(state.currentWeek, -7); rerender();
  };
  weekNav.querySelector('#wk-next').onclick = () => {
    state.currentWeek = addDays(state.currentWeek, 7); rerender();
  };

  // ── grid ──
  const grid = document.createElement('div');
  grid.className = 'week-grid';

  // column header row
  grid.appendChild(makeDiv('wg-cell wg-corner'));
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  dates.forEach((d, i) => {
    const off = !isSchoolDay(d);
    const isToday = d === today;
    let label = `${dayNames[i]}<br><span style="font-size:10px;font-weight:400;">${formatDate(d)}</span>`;
    if (isHoliday(d)) {
      const h = state.holidays.find(h => h.date === d);
      label += `<br><span style="font-size:9px;color:var(--c-accent);font-weight:500;">${h?.name ?? 'Holiday'}</span>`;
    } else if (isDayOff(d)) {
      label += `<br><span style="font-size:9px;color:var(--c-muted);">day off</span>`;
    }
    const cell = makeDiv(`wg-cell wg-day-head${isToday ? ' today' : ''}${off ? ' off' : ''}`);
    cell.innerHTML = label;
    grid.appendChild(cell);
  });

  // child rows
  if (!state.children.length) {
    const msg = makeDiv('wg-cell');
    msg.style.gridColumn = '1 / -1';
    msg.style.textAlign = 'center';
    msg.style.padding = '2rem';
    msg.style.color = 'var(--c-muted)';
    msg.textContent = 'Add children in Setup to get started.';
    grid.appendChild(msg);
  } else {
    state.children.forEach(child => {
      const label = makeDiv('wg-cell wg-child-label');
      label.textContent = child.name;
      grid.appendChild(label);

      dates.forEach(d => {
        if (!isSchoolDay(d)) {
          grid.appendChild(makeDiv('wg-cell wg-day-off', '—'));
          return;
        }
        const assignments = getAssignmentsForDate(child.id, d);
        const cell = makeDiv('wg-cell');
        if (!assignments.length) {
          const free = document.createElement('span');
          free.style.cssText = 'color:var(--c-border);font-size:10px;';
          free.textContent = 'free';
          cell.appendChild(free);
        } else {
          assignments.forEach(a => {
            const subj = state.subjects.find(s => s.id === a.subjectId);
            if (!subj) return;
            const pill = document.createElement('div');
            pill.className = 'block-pill';
            pill.style.background = hexToLight(subj.color);
            pill.style.color = subj.color;
            pill.textContent = subj.name.length > 14 ? subj.name.slice(0, 13) + '…' : subj.name;
            cell.appendChild(pill);
          });
        }
        grid.appendChild(cell);
      });
    });
  }

  el.appendChild(grid);
}

function makeDiv(className, text = '') {
  const d = document.createElement('div');
  d.className = className;
  if (text) d.textContent = text;
  return d;
}

function copyWeekToClipboard(dates) {
  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const lines = [formatWeekRange(state.currentWeek), ''];

  dates.forEach((d, i) => {
    if (!isSchoolDay(d)) {
      let reason = 'Weekend';
      if (isHoliday(d)) reason = state.holidays.find(h => h.date === d)?.name ?? 'Holiday';
      else if (isDayOff(d)) reason = 'Day off';
      lines.push(`${dayNames[i]}, ${formatDate(d)} — ${reason}`);
    } else {
      lines.push(`${dayNames[i]}, ${formatDate(d)}`);
      state.children.forEach(child => {
        const asgns = getAssignmentsForDate(child.id, d);
        if (!asgns.length) return;
        const subjects = asgns.map(a => {
          const subj = state.subjects.find(s => s.id === a.subjectId);
          return subj ? subj.name + (a.duration ? ` (${a.duration}m)` : '') : null;
        }).filter(Boolean);
        lines.push(`  ${child.name}: ${subjects.join(' · ')}`);
      });
    }
    lines.push('');
  });

  navigator.clipboard.writeText(lines.join('\n')).then(() => {
    showToast('Week copied to clipboard!');
  }).catch(() => {
    showToast('Could not copy — try again.');
  });
}

function promptToggleDayOff(dates, rerender) {
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const lines = dates.map((d, i) => {
    const off = isDayOff(d);
    return `${i + 1}. ${dayNames[i]} ${formatDate(d)}${off ? '  [off]' : ''}`;
  });
  const choice = prompt(
    'Enter number to toggle that day on/off:\n\n' + lines.join('\n')
  );
  const idx = parseInt(choice) - 1;
  if (idx >= 0 && idx <= 4) {
    const d = dates[idx];
    if (state.dayOffs[d]) {
      delete state.dayOffs[d];
      showToast('Day restored to schedule.');
    } else {
      state.dayOffs[d] = true;
      showToast('Day marked as off.');
    }
    save();
    rerender();
  }
}

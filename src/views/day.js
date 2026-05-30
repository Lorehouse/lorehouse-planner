import {
  state, addDays, isSchoolDay, isHoliday, isDayOff,
  formatDateLong, formatDate, getAssignmentsForDate, hexToLight, save,
} from '../state.js';

let dragId = null;

export function renderDay(el, rerender) {
  // initialise selection on first use
  if (!state.dayViewDate) {
    state.dayViewDate = new Date().toISOString().split('T')[0];
  }
  if (!state.dayViewSelection) {
    state.dayViewSelection = state.children.map(c => c.id);
  }

  // ── header ──
  const header = document.createElement('div');
  header.className = 'day-header';

  const nav = document.createElement('div');
  nav.className = 'week-nav';

  const prevBtn = document.createElement('button');
  prevBtn.textContent = '‹';
  prevBtn.setAttribute('aria-label', 'Previous day');
  prevBtn.onclick = () => { state.dayViewDate = addDays(state.dayViewDate, -1); rerender(); };

  const dateLabel = document.createElement('span');
  dateLabel.style.cssText = 'font-family:var(--ff-head);font-size:16px;font-weight:300;';
  dateLabel.textContent = formatDateLong(state.dayViewDate);

  const nextBtn = document.createElement('button');
  nextBtn.textContent = '›';
  nextBtn.setAttribute('aria-label', 'Next day');
  nextBtn.onclick = () => { state.dayViewDate = addDays(state.dayViewDate, 1); rerender(); };

  nav.appendChild(prevBtn);
  nav.appendChild(dateLabel);
  nav.appendChild(nextBtn);
  header.appendChild(nav);

  // child selector chips
  const tabs = document.createElement('div');
  tabs.className = 'child-tabs';
  state.children.forEach(c => {
    const btn = document.createElement('button');
    btn.className = 'child-tab' + (state.dayViewSelection.includes(c.id) ? ' active' : '');
    btn.textContent = c.name;
    btn.onclick = () => {
      if (state.dayViewSelection.includes(c.id)) {
        if (state.dayViewSelection.length > 1) {
          state.dayViewSelection = state.dayViewSelection.filter(x => x !== c.id);
        }
      } else {
        state.dayViewSelection = [...state.dayViewSelection, c.id];
      }
      rerender();
    };
    tabs.appendChild(btn);
  });
  header.appendChild(tabs);
  el.appendChild(header);

  // ── non-school day message ──
  if (!isSchoolDay(state.dayViewDate)) {
    const msg = document.createElement('div');
    msg.className = 'empty-state';
    let icon = '🌅';
    let text = 'Weekend — enjoy the rest!';
    if (isHoliday(state.dayViewDate)) {
      const h = state.holidays.find(h => h.date === state.dayViewDate);
      icon = '🎉'; text = `Holiday: ${h?.name ?? 'Holiday'}`;
    } else if (isDayOff(state.dayViewDate)) {
      icon = '☀️'; text = 'Day off — enjoy!';
    }
    msg.innerHTML = `<div class="big">${icon}</div><div>${text}</div>`;
    el.appendChild(msg);
    return;
  }

  // ── schedule columns ──
  const schedule = document.createElement('div');
  schedule.className = 'day-schedule';

  const visibleChildren = state.children.filter(c => state.dayViewSelection.includes(c.id));

  if (!visibleChildren.length) {
    const msg = document.createElement('div');
    msg.className = 'empty-state';
    msg.textContent = 'Select at least one child above.';
    el.appendChild(msg);
    return;
  }

  visibleChildren.forEach(child => {
    const col = document.createElement('div');
    col.className = 'child-day-col';

    const colHead = document.createElement('div');
    colHead.className = 'child-day-col-head';
    colHead.textContent = child.name;
    col.appendChild(colHead);

    const body = document.createElement('div');
    body.className = 'child-day-col-body';

    const assignments = getAssignmentsForDate(child.id, state.dayViewDate);

    if (!assignments.length) {
      const empty = document.createElement('div');
      empty.style.cssText = 'color:var(--c-muted);font-size:12px;padding:8px 0;';
      empty.textContent = 'No subjects scheduled.';
      body.appendChild(empty);
    } else {
      assignments.forEach(a => {
        const subj = state.subjects.find(s => s.id === a.subjectId);
        if (!subj) return;
        const block = document.createElement('div');
        block.className = 'day-block';
        block.style.background = hexToLight(subj.color);
        block.style.color = subj.color;
        block.draggable = true;

        const name = document.createElement('div');
        name.textContent = subj.name;
        block.appendChild(name);

        if (a.duration) {
          const dur = document.createElement('div');
          dur.className = 'dur';
          dur.textContent = `${a.duration} min`;
          block.appendChild(dur);
        }
        if (a.note) {
          const note = document.createElement('div');
          note.className = 'note';
          note.textContent = a.note;
          block.appendChild(note);
        }
        if (a.endDate) {
          const daysLeft = Math.round(
            (new Date(a.endDate + 'T12:00:00') - new Date(state.dayViewDate + 'T12:00:00')) / 86400000
          );
          const endLabel = document.createElement('div');
          endLabel.className = 'end-date' + (daysLeft <= 7 ? ' ending-soon' : '');
          endLabel.textContent = daysLeft === 0 ? 'Last day' : `Until ${formatDate(a.endDate)}`;
          block.appendChild(endLabel);
        }

        block.addEventListener('dragstart', e => {
          dragId = a.id;
          e.dataTransfer.effectAllowed = 'move';
          block.style.opacity = '0.4';
        });
        block.addEventListener('dragend', () => {
          block.style.opacity = '';
          dragId = null;
        });
        block.addEventListener('dragover', e => {
          if (dragId && dragId !== a.id) {
            e.preventDefault();
            block.classList.add('drag-over');
          }
        });
        block.addEventListener('dragleave', () => {
          block.classList.remove('drag-over');
        });
        block.addEventListener('drop', e => {
          e.preventDefault();
          block.classList.remove('drag-over');
          if (!dragId || dragId === a.id) return;
          const fromIdx = state.assignments.findIndex(x => x.id === dragId);
          const toIdx = state.assignments.findIndex(x => x.id === a.id);
          if (fromIdx === -1 || toIdx === -1) return;
          const [moved] = state.assignments.splice(fromIdx, 1);
          state.assignments.splice(toIdx, 0, moved);
          dragId = null;
          save();
          rerender();
        });

        body.appendChild(block);
      });
    }

    col.appendChild(body);
    schedule.appendChild(col);
  });

  el.appendChild(schedule);
}

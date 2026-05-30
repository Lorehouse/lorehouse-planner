import { state, uniqueId, save, formatDate } from '../state.js';
import { showToast } from '../ui.js';

const FREQ_OPTIONS = [
  { id: 'daily',  label: 'Daily' },
  { id: 'mwf',    label: 'M·W·F' },
  { id: 'tt',     label: 'T·Th' },
  { id: 'mf',     label: 'M·F' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'nth',    label: 'Every Nth' },
];

const CATEGORIES = ['LA','Math','Sci','Hist','Art','PE','Pool','Other'];

let selectedFreq = { type: 'daily' };

export function renderSetup(el, rerender) {
  const grid = document.createElement('div');
  grid.className = 'settings-grid';

  grid.appendChild(buildChildrenCard(rerender));
  grid.appendChild(buildSubjectsCard(rerender));
  grid.appendChild(buildAssignmentsCard(rerender));
  grid.appendChild(buildHolidaysCard(rerender));

  el.appendChild(grid);
}

// ── CHILDREN ──────────────────────────────────────────────────────────────
function buildChildrenCard(rerender) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `<h3>Children</h3>`;

  const list = document.createElement('div');
  list.id = 'children-list';
  renderChildrenList(list, rerender);
  card.appendChild(list);

  // add form
  const form = document.createElement('div');
  form.className = 'form-row';
  form.style.marginTop = '10px';

  const nameInput = document.createElement('input');
  nameInput.placeholder = "Child's name";
  nameInput.style.flex = '1';
  nameInput.id = 'new-child-name';

  const colorInput = document.createElement('input');
  colorInput.type = 'color';
  colorInput.value = '#2563eb';
  colorInput.id = 'new-child-color';
  colorInput.style.cssText = 'width:36px;height:28px;border-radius:4px;cursor:pointer;flex:none;';

  const addBtn = document.createElement('button');
  addBtn.className = 'btn primary';
  addBtn.textContent = 'Add';
  addBtn.onclick = () => {
    const name = nameInput.value.trim();
    if (!name) return;
    state.children.push({ id: uniqueId(), name, color: colorInput.value });
    nameInput.value = '';
    save();
    showToast('Child added!');
    rerender();
  };

  form.appendChild(nameInput);
  form.appendChild(colorInput);
  form.appendChild(addBtn);
  card.appendChild(form);
  return card;
}

function renderChildrenList(list, rerender) {
  list.innerHTML = '';
  if (!state.children.length) {
    list.innerHTML = `<div style="color:var(--c-muted);font-size:12px;padding:4px 0;">No children yet.</div>`;
    return;
  }
  state.children.forEach(c => {
    const row = document.createElement('div');
    row.className = 'subject-row';
    row.innerHTML = `
      <span class="color-dot" style="background:${c.color}"></span>
      <span style="flex:1;font-size:13px;">${c.name}</span>
    `;
    const del = document.createElement('button');
    del.className = 'btn danger sm';
    del.textContent = '×';
    del.onclick = () => {
      if (!confirm(`Remove ${c.name}? This will also delete their assignments.`)) return;
      state.children = state.children.filter(x => x.id !== c.id);
      state.assignments = state.assignments.filter(a => a.childId !== c.id);
      save(); rerender();
    };
    row.appendChild(del);
    list.appendChild(row);
  });
}

// ── SUBJECTS ──────────────────────────────────────────────────────────────
function buildSubjectsCard(rerender) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `<h3>Subjects</h3>`;

  const list = document.createElement('div');
  state.subjects.forEach(s => {
    const row = document.createElement('div');
    row.className = 'subject-row';
    row.innerHTML = `
      <span class="color-dot" style="background:${s.color}"></span>
      <span style="flex:1;font-size:13px;">${s.name}</span>
      <span style="font-size:10px;color:var(--c-muted);padding:0 6px;">${s.category}</span>
    `;
    const del = document.createElement('button');
    del.className = 'btn danger sm';
    del.textContent = '×';
    del.onclick = () => {
      if (!confirm(`Remove "${s.name}"? This will also delete its assignments.`)) return;
      state.subjects = state.subjects.filter(x => x.id !== s.id);
      state.assignments = state.assignments.filter(a => a.subjectId !== s.id);
      save(); rerender();
    };
    row.appendChild(del);
    list.appendChild(row);
  });
  card.appendChild(list);

  // add form
  const form = document.createElement('div');
  form.className = 'form-row';
  form.style.marginTop = '10px';

  const nameInput = document.createElement('input');
  nameInput.placeholder = 'Subject name';
  nameInput.style.flex = '1';

  const catSel = document.createElement('select');
  catSel.style.cssText = 'width:70px;font-size:12px;padding:4px 6px;border:1px solid var(--c-border);border-radius:5px;background:var(--c-bg);color:var(--c-text);font-family:var(--ff-body);';
  CATEGORIES.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat; opt.textContent = cat;
    catSel.appendChild(opt);
  });

  const colorInput = document.createElement('input');
  colorInput.type = 'color';
  colorInput.value = '#7c3aed';
  colorInput.style.cssText = 'width:36px;height:28px;border-radius:4px;cursor:pointer;flex:none;';

  const addBtn = document.createElement('button');
  addBtn.className = 'btn primary';
  addBtn.textContent = 'Add';
  addBtn.onclick = () => {
    const name = nameInput.value.trim();
    if (!name) return;
    state.subjects.push({ id: uniqueId(), name, category: catSel.value, color: colorInput.value });
    nameInput.value = '';
    save(); showToast('Subject added!'); rerender();
  };

  form.appendChild(nameInput);
  form.appendChild(catSel);
  form.appendChild(colorInput);
  form.appendChild(addBtn);
  card.appendChild(form);
  return card;
}

// ── ASSIGNMENTS ───────────────────────────────────────────────────────────
function buildAssignmentsCard(rerender) {
  const card = document.createElement('div');
  card.className = 'card wide';
  card.innerHTML = `<h3>Assignments</h3>`;

  // existing assignments
  const list = document.createElement('div');
  list.style.marginBottom = '12px';
  if (!state.assignments.length) {
    list.innerHTML = `<div style="color:var(--c-muted);font-size:12px;padding:4px 0;">No assignments yet.</div>`;
  } else {
    state.assignments.forEach(a => {
      const child = state.children.find(c => c.id === a.childId);
      const subj = state.subjects.find(s => s.id === a.subjectId);
      if (!child || !subj) return;
      const freqLabel = FREQ_OPTIONS.find(f => f.id === a.frequency?.type)?.label ?? a.frequency?.type;
      const row = document.createElement('div');
      row.className = 'subject-row';
      row.innerHTML = `
        <span class="color-dot" style="background:${subj.color}"></span>
        <span style="font-size:12px;flex:1;">
          <strong>${child.name}</strong> — ${subj.name}
          <span style="color:var(--c-muted);">(${freqLabel}${a.duration ? ', ' + a.duration + ' min' : ''})</span>
          <span style="font-size:10px;color:var(--c-muted);margin-left:4px;">${formatDate(a.startDate)} → ${a.endDate ? formatDate(a.endDate) : 'ongoing'}</span>
          ${a.note ? `<em style="font-size:11px;color:var(--c-muted);"> · ${a.note}</em>` : ''}
        </span>
      `;
      const del = document.createElement('button');
      del.className = 'btn danger sm';
      del.textContent = '×';
      del.onclick = () => {
        state.assignments = state.assignments.filter(x => x.id !== a.id);
        save(); rerender();
      };
      row.appendChild(del);
      list.appendChild(row);
    });
  }
  card.appendChild(list);

  // add form
  const form = document.createElement('div');
  form.className = 'asgn-form';
  form.innerHTML = `<div class="asgn-form-title">Add assignment</div>`;

  const formGrid = document.createElement('div');
  formGrid.className = 'asgn-form-grid';

  // child multi-selector
  let selectedChildIds = state.children.map(c => c.id);

  const childField = makeField('Children');
  const childChips = document.createElement('div');
  childChips.className = 'freq-options';

  function syncChildChips() {
    const allSel = selectedChildIds.length === state.children.length;
    allChip.className = 'freq-btn' + (allSel ? ' sel' : '');
    perChildBtns.forEach(([id, btn]) => {
      btn.className = 'freq-btn' + (selectedChildIds.includes(id) ? ' sel' : '');
    });
  }

  const allChip = document.createElement('button');
  allChip.type = 'button';
  allChip.className = 'freq-btn sel';
  allChip.textContent = 'All';
  allChip.onclick = () => {
    selectedChildIds = state.children.map(c => c.id);
    syncChildChips();
  };
  if (state.children.length > 1) childChips.appendChild(allChip);

  const perChildBtns = state.children.map(c => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'freq-btn sel';
    btn.textContent = c.name;
    btn.onclick = () => {
      if (selectedChildIds.includes(c.id)) {
        if (selectedChildIds.length > 1) selectedChildIds = selectedChildIds.filter(x => x !== c.id);
      } else {
        selectedChildIds = [...selectedChildIds, c.id];
      }
      syncChildChips();
    };
    childChips.appendChild(btn);
    return [c.id, btn];
  });

  childField.appendChild(childChips);
  formGrid.appendChild(childField);

  // subject selector
  const subjField = makeField('Subject');
  const subjSel = document.createElement('select');
  state.subjects.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id; opt.textContent = s.name;
    subjSel.appendChild(opt);
  });
  subjField.appendChild(subjSel);
  formGrid.appendChild(subjField);

  // frequency picker
  const freqField = makeField('Frequency');
  const freqRow = document.createElement('div');
  freqRow.className = 'freq-options';
  selectedFreq = { type: 'daily' };
  FREQ_OPTIONS.forEach(f => {
    const btn = document.createElement('button');
    btn.className = 'freq-btn' + (f.id === 'daily' ? ' sel' : '');
    btn.textContent = f.label;
    btn.onclick = () => {
      freqRow.querySelectorAll('.freq-btn').forEach(b => b.classList.remove('sel'));
      btn.classList.add('sel');
      selectedFreq = { type: f.id };
      nthField.style.display = f.id === 'nth' ? '' : 'none';
      weekdayField.style.display = f.id === 'weekly' ? '' : 'none';
    };
    freqRow.appendChild(btn);
  });
  freqField.appendChild(freqRow);
  formGrid.appendChild(freqField);

  // Nth N value
  const nthField = makeField('N (every Nth)');
  nthField.style.display = 'none';
  const nthInput = document.createElement('input');
  nthInput.type = 'number'; nthInput.min = '2'; nthInput.max = '10';
  nthInput.placeholder = '3'; nthInput.style.width = '55px';
  nthField.appendChild(nthInput);
  formGrid.appendChild(nthField);

  // weekday for 'weekly'
  const weekdayField = makeField('Day of week');
  weekdayField.style.display = 'none';
  const wdSel = document.createElement('select');
  [['Mon',1],['Tue',2],['Wed',3],['Thu',4],['Fri',5]].forEach(([label, val]) => {
    const opt = document.createElement('option');
    opt.value = val; opt.textContent = label;
    wdSel.appendChild(opt);
  });
  weekdayField.appendChild(wdSel);
  formGrid.appendChild(weekdayField);

  // duration
  const durField = makeField('Minutes');
  const durInput = document.createElement('input');
  durInput.type = 'number'; durInput.placeholder = '30'; durInput.style.width = '65px';
  durField.appendChild(durInput);
  formGrid.appendChild(durField);

  // start date
  const startField = makeField('Start date');
  const startInput = document.createElement('input');
  startInput.type = 'date';
  startInput.value = new Date().toISOString().split('T')[0];
  startInput.style.width = '130px';
  startField.appendChild(startInput);
  formGrid.appendChild(startField);

  // end date
  const endField = makeField('End date');
  const endInput = document.createElement('input');
  endInput.type = 'date';
  endInput.placeholder = 'optional';
  endInput.style.width = '130px';
  endField.appendChild(endInput);
  formGrid.appendChild(endField);

  // note
  const noteField = makeField('Note');
  const noteInput = document.createElement('input');
  noteInput.placeholder = 'optional';
  noteInput.style.width = '110px';
  noteField.appendChild(noteInput);
  formGrid.appendChild(noteField);

  // add button
  const addDiv = makeField('\u00a0');
  const addBtn = document.createElement('button');
  addBtn.className = 'btn primary';
  addBtn.textContent = 'Add';
  addBtn.onclick = () => {
    const subjectId = subjSel.value;
    if (!selectedChildIds.length || !subjectId) return;
    let freq = { ...selectedFreq };
    if (freq.type === 'nth') freq.n = parseInt(nthInput.value) || 3;
    if (freq.type === 'weekly') freq.weekday = parseInt(wdSel.value);
    const shared = {
      subjectId,
      frequency: freq,
      duration: durInput.value ? parseInt(durInput.value) : null,
      startDate: startInput.value || new Date().toISOString().split('T')[0],
      endDate: endInput.value || null,
      note: noteInput.value.trim() || null,
    };
    selectedChildIds.forEach(childId => {
      state.assignments.push({ id: uniqueId(), childId, ...shared });
    });
    durInput.value = '';
    noteInput.value = '';
    endInput.value = '';
    const n = selectedChildIds.length;
    save();
    showToast(n > 1 ? `Added for ${n} children!` : 'Assignment added!');
    rerender();
  };
  addDiv.appendChild(addBtn);
  formGrid.appendChild(addDiv);

  form.appendChild(formGrid);
  card.appendChild(form);
  return card;
}

function makeField(label) {
  const f = document.createElement('div');
  f.className = 'asgn-form-field';
  const lbl = document.createElement('label');
  lbl.textContent = label;
  f.appendChild(lbl);
  return f;
}

// ── HOLIDAYS ──────────────────────────────────────────────────────────────
function buildHolidaysCard(rerender) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `<h3>Holidays &amp; breaks</h3>`;

  const list = document.createElement('div');
  state.holidays
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .forEach(h => {
      const row = document.createElement('div');
      row.className = 'holiday-item';
      row.innerHTML = `
        <span style="color:var(--c-muted);font-size:11px;min-width:70px;">${formatDate(h.date)}</span>
        <span class="name">${h.name}</span>
      `;
      const del = document.createElement('button');
      del.className = 'btn danger sm';
      del.textContent = '×';
      del.onclick = () => {
        state.holidays = state.holidays.filter(x => x.id !== h.id);
        save(); rerender();
      };
      row.appendChild(del);
      list.appendChild(row);
    });
  if (!state.holidays.length) {
    list.innerHTML = `<div style="color:var(--c-muted);font-size:12px;padding:4px 0;">No holidays added.</div>`;
  }
  card.appendChild(list);

  const form = document.createElement('div');
  form.className = 'form-row';
  form.style.marginTop = '10px';

  const dateInput = document.createElement('input');
  dateInput.type = 'date';
  dateInput.style.width = '130px';

  const nameInput = document.createElement('input');
  nameInput.placeholder = 'Holiday name';
  nameInput.style.flex = '1';

  const addBtn = document.createElement('button');
  addBtn.className = 'btn primary';
  addBtn.textContent = 'Add';
  addBtn.onclick = () => {
    const date = dateInput.value;
    const name = nameInput.value.trim();
    if (!date || !name) return;
    state.holidays.push({ id: uniqueId(), date, name });
    dateInput.value = '';
    nameInput.value = '';
    save(); showToast('Holiday added!'); rerender();
  };

  form.appendChild(dateInput);
  form.appendChild(nameInput);
  form.appendChild(addBtn);
  card.appendChild(form);
  return card;
}

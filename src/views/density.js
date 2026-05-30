import Chart from 'chart.js/auto';
import {
  state, getMonday, addDays, getWeekDates,
  isSchoolDay, formatDate, getAssignmentsForDate,
} from '../state.js';

let densityChart = null;

export function renderDensity(el) {
  // controls
  const controls = document.createElement('div');
  controls.className = 'density-controls';

  controls.innerHTML = `
    <label style="font-size:12px;color:var(--c-muted);">Child</label>
    <select id="dc-child">
      <option value="all" ${state.densityChild === 'all' ? 'selected' : ''}>All children</option>
      ${state.children.map(c => `<option value="${c.id}" ${state.densityChild === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
    </select>
    <label style="font-size:12px;color:var(--c-muted);">Range</label>
    <select id="dc-range">
      <option value="8w"  ${state.densityRange === '8w'  ? 'selected' : ''}>8 weeks</option>
      <option value="12w" ${state.densityRange === '12w' ? 'selected' : ''}>12 weeks</option>
      <option value="26w" ${state.densityRange === '26w' ? 'selected' : ''}>26 weeks (½ year)</option>
    </select>
  `;
  el.appendChild(controls);

  controls.querySelector('#dc-child').onchange = (e) => {
    state.densityChild = e.target.value;
    drawChart();
  };
  controls.querySelector('#dc-range').onchange = (e) => {
    state.densityRange = e.target.value;
    drawChart();
  };

  // legend (populated by drawChart)
  const legendEl = document.createElement('div');
  legendEl.className = 'legend';
  legendEl.id = 'density-legend';
  el.appendChild(legendEl);

  // canvas
  const wrap = document.createElement('div');
  wrap.className = 'chart-wrap';
  const canvas = document.createElement('canvas');
  canvas.id = 'densityCanvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Subject density over time — sessions per week by category');
  canvas.textContent = 'Line chart showing how many sessions per week each subject category receives over the selected time range.';
  wrap.appendChild(canvas);
  el.appendChild(wrap);

  // draw after DOM settles
  requestAnimationFrame(drawChart);
}

function drawChart() {
  if (densityChart) { densityChart.destroy(); densityChart = null; }

  const canvas = document.getElementById('densityCanvas');
  const legendEl = document.getElementById('density-legend');
  if (!canvas) return;

  const weeks = parseInt(state.densityRange) || 12;
  const startStr = getMonday(new Date());
  const labels = [];
  const weekStarts = [];

  for (let w = 0; w < weeks; w++) {
    const ws = addDays(startStr, w * 7);
    weekStarts.push(ws);
    labels.push(formatDate(ws));
  }

  const childIds = state.densityChild === 'all'
    ? state.children.map(c => c.id)
    : [state.densityChild];

  // collect categories from subjects
  const catMap = {};
  state.subjects.forEach(s => {
    if (!catMap[s.category]) {
      catMap[s.category] = { label: s.name, color: s.color, data: [] };
    }
  });

  weekStarts.forEach(ws => {
    const dates = getWeekDates(ws);
    const counts = {};
    Object.keys(catMap).forEach(k => (counts[k] = 0));

    dates.forEach(d => {
      if (!isSchoolDay(d)) return;
      childIds.forEach(cid => {
        getAssignmentsForDate(cid, d).forEach(a => {
          const s = state.subjects.find(x => x.id === a.subjectId);
          if (s) counts[s.category] = (counts[s.category] || 0) + 1;
        });
      });
    });

    Object.keys(catMap).forEach(cat => {
      catMap[cat].data.push(counts[cat] || 0);
    });
  });

  const datasets = Object.values(catMap)
    .filter(c => c.data.some(d => d > 0))
    .map((c, i) => ({
      label: c.label,
      data: c.data,
      borderColor: c.color,
      backgroundColor: c.color + '18',
      fill: false,
      tension: 0.4,
      borderWidth: 2,
      pointRadius: 3,
      borderDash: i % 2 === 1 ? [5, 3] : [],
    }));

  // legend
  if (legendEl) {
    if (!datasets.length) {
      legendEl.innerHTML = `<span style="color:var(--c-muted);font-size:12px;">No assignments yet — add some in Setup.</span>`;
    } else {
      legendEl.innerHTML = datasets.map(d =>
        `<span style="display:flex;align-items:center;gap:4px;">
          <span class="legend-dot" style="background:${d.borderColor};"></span>
          ${d.label}
        </span>`
      ).join('');
    }
  }

  if (!datasets.length) return;

  densityChart = new Chart(canvas, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y} session${ctx.parsed.y !== 1 ? 's' : ''}`,
          },
        },
      },
      scales: {
        x: {
          ticks: {
            font: { size: 10 },
            maxRotation: 45,
            autoSkip: true,
            maxTicksLimit: 14,
          },
          grid: { color: 'rgba(0,0,0,0.05)' },
        },
        y: {
          beginAtZero: true,
          ticks: { stepSize: 1, font: { size: 10 } },
          grid: { color: 'rgba(0,0,0,0.05)' },
          title: {
            display: true,
            text: 'sessions / week',
            font: { size: 11 },
            color: '#7a7468',
          },
        },
      },
    },
  });
}

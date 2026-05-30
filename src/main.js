import './styles.css';
import { state, load } from './state.js';
import { renderWeek } from './views/week.js';
import { renderDay } from './views/day.js';
import { renderDensity } from './views/density.js';
import { renderSetup } from './views/setup.js';

const VIEWS = [
  { id: 'week',    label: '⊞ Week' },
  { id: 'day',     label: '◫ Day' },
  { id: 'density', label: '∿ Density' },
  { id: 'setup',   label: '⚙ Setup' },
];

function render() {
  renderNav();
  const main = document.getElementById('main');
  main.innerHTML = '';

  switch (state.currentView) {
    case 'week':    renderWeek(main, render);    break;
    case 'day':     renderDay(main, render);     break;
    case 'density': renderDensity(main, render); break;
    case 'setup':   renderSetup(main, render);   break;
  }
}

function renderNav() {
  const nav = document.getElementById('nav');
  nav.innerHTML = '';
  VIEWS.forEach(v => {
    const btn = document.createElement('button');
    btn.textContent = v.label;
    btn.className = state.currentView === v.id ? 'active' : '';
    btn.onclick = () => { state.currentView = v.id; render(); };
    nav.appendChild(btn);
  });
}

// ── bootstrap ──
// Build the app shell that render() expects, then mount into #app
const appEl = document.getElementById('app');
appEl.innerHTML = `
  <div class="app">
    <header>
      <div class="logo"><em>Lore</em>house Planner</div>
      <nav id="nav"></nav>
    </header>
    <main id="main"></main>
  </div>
`;

load();
render();

/* ══════════════════════════════════════════
   SpendSmart v2 — app.js
   Full-featured personal finance tracker
   ══════════════════════════════════════════ */

// ── CANVAS roundRect POLYFILL (for older browsers) ──
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
    const radius = Array.isArray(r) ? r[0] : (r || 0);
    this.moveTo(x + radius, y);
    this.lineTo(x + w - radius, y);
    this.quadraticCurveTo(x + w, y, x + w, y + radius);
    this.lineTo(x + w, y + h - radius);
    this.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    this.lineTo(x + radius, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - radius);
    this.lineTo(x, y + radius);
    this.quadraticCurveTo(x, y, x + radius, y);
    this.closePath();
    return this;
  };
}

// ── DATA ─────────────────────────────────────
let transactions = JSON.parse(localStorage.getItem('ss_tx')  || '[]');
let budgets      = JSON.parse(localStorage.getItem('ss_budgets') || '{}');
let recurring    = JSON.parse(localStorage.getItem('ss_recurring') || '[]');

// ── UI STATE ─────────────────────────────────
let currentType       = 'income';
let quickType         = 'income';
let currentView       = 'dashboard';
let editingId         = null;

// ── CATEGORIES ───────────────────────────────
const CATEGORIES = {
  income: [
    { id: 'salary',     label: '💼 Salary',      color: '#22d3a5' },
    { id: 'freelance',  label: '🔧 Freelance',    color: '#34d399' },
    { id: 'business',   label: '📦 Business',     color: '#6ee7b7' },
    { id: 'investment', label: '💹 Investment',   color: '#a7f3d0' },
    { id: 'gift',       label: '🎁 Gift',         color: '#d1fae5' },
    { id: 'refund',     label: '↩ Refund',        color: '#ecfdf5' },
  ],
  expense: [
    { id: 'food',       label: '🍔 Food & Dining', color: '#ff5c7c' },
    { id: 'housing',    label: '🏠 Housing & Rent', color: '#f97316' },
    { id: 'transport',  label: '🚗 Transport',    color: '#facc15' },
    { id: 'shopping',   label: '🛍️ Shopping',    color: '#a78bfa' },
    { id: 'health',     label: '🏥 Healthcare',   color: '#fb7185' },
    { id: 'entertain',  label: '🎬 Entertainment',color: '#c084fc' },
    { id: 'education',  label: '📚 Education',    color: '#38bdf8' },
    { id: 'utilities',  label: '💡 Utilities',    color: '#6366f1' },
    { id: 'travel',     label: '✈️ Travel',       color: '#22d3ee' },
    { id: 'subs',       label: '📱 Subscriptions',color: '#e879f9' },
    { id: 'other',      label: '📌 Other',        color: '#94a3b8' },
  ]
};
const ALL_CATS = [...CATEGORIES.income, ...CATEGORIES.expense];

// ── HELPERS ───────────────────────────────────
const fmt  = n => '₹' + (n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtK = n => n >= 100000 ? '₹' + (n/100000).toFixed(1) + 'L' : n >= 1000 ? '₹' + (n/1000).toFixed(1) + 'K' : fmt(n);
const today = () => new Date().toISOString().split('T')[0];
const catMeta = id => ALL_CATS.find(c => c.id === id) || { label: '📌 Other', color: '#94a3b8' };
const dateStr = d => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

function save() {
  localStorage.setItem('ss_tx', JSON.stringify(transactions));
  localStorage.setItem('ss_budgets', JSON.stringify(budgets));
  localStorage.setItem('ss_recurring', JSON.stringify(recurring));
}

function toast(msg, type = 'default') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.borderColor = type === 'error' ? 'rgba(255,92,124,0.4)' : type === 'success' ? 'rgba(34,211,165,0.4)' : 'rgba(255,255,255,0.08)';
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2800);
}

function shake(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 400);
}

// ── CLOCK & GREETING ─────────────────────────
function updateClock() {
  const now = new Date();
  document.getElementById('live-clock').textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const h = now.getHours();
  document.getElementById('greeting').textContent =
    h < 12 ? 'Good morning ☀️' : h < 17 ? 'Good afternoon 🌤' : h < 21 ? 'Good evening 🌆' : 'Good night 🌙';
}
document.getElementById('topbar-date').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
updateClock();
setInterval(updateClock, 1000);

// ── THEME ─────────────────────────────────────
let isDark = localStorage.getItem('ss_theme') !== 'light';
function applyTheme() {
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  document.getElementById('theme-icon').textContent = isDark ? '☀' : '☾';
}
applyTheme();
document.getElementById('theme-toggle').addEventListener('click', () => {
  isDark = !isDark;
  localStorage.setItem('ss_theme', isDark ? 'dark' : 'light');
  applyTheme();
});

// ── MOBILE NAV ────────────────────────────────
function toggleMobileNav() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ── VIEW SWITCHING ────────────────────────────
function switchView(view, btn) {
  currentView = view;
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('view-' + view).classList.add('active');
  if (btn) btn.classList.add('active');
  refreshView(view);
}

function refreshView(view) {
  if (view === 'dashboard')    renderDashboard();
  if (view === 'transactions') renderTransactions();
  if (view === 'analytics')    renderAnalytics();
  if (view === 'budgets')      renderBudgets();
  if (view === 'recurring')    renderRecurring();
}

// ── POPULATE SELECTS ──────────────────────────
function populateSelects() {
  const allCatOpts = type => CATEGORIES[type].map(c => `<option value="${c.id}">${c.label}</option>`).join('');
  const combinedOpts = `<option value="">— Select —</option><optgroup label="Income">${allCatOpts('income')}</optgroup><optgroup label="Expense">${allCatOpts('expense')}</optgroup>`;

  ['f-category', 'r-category', 'budget-cat', 'q-category'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (id === 'budget-cat') {
      el.innerHTML = CATEGORIES.expense.map(c => `<option value="${c.id}">${c.label}</option>`).join('');
    } else if (id === 'f-category') {
      el.innerHTML = combinedOpts;
      setDefaultCategory();
    } else {
      el.innerHTML = combinedOpts;
    }
  });

  // Filter category dropdown
  const fc = document.getElementById('filter-cat');
  if (fc) {
    fc.innerHTML = '<option value="all">All Categories</option>' + ALL_CATS.map(c => `<option value="${c.id}">${c.label}</option>`).join('');
  }
  // Trend year
  const years = [...new Set(transactions.map(t => t.date.slice(0, 4)))];
  if (!years.includes(new Date().getFullYear().toString())) years.push(new Date().getFullYear().toString());
  years.sort((a, b) => b - a);
  const ty = document.getElementById('trend-year');
  if (ty) ty.innerHTML = years.map(y => `<option value="${y}">${y}</option>`).join('');
}

function setDefaultCategory() {
  const el = document.getElementById('f-category');
  if (!el) return;
  el.innerHTML = `<option value="">— Select —</option>` +
    `<optgroup label="Income">` + CATEGORIES.income.map(c => `<option value="${c.id}">${c.label}</option>`).join('') + `</optgroup>` +
    `<optgroup label="Expense">` + CATEGORIES.expense.map(c => `<option value="${c.id}">${c.label}</option>`).join('') + `</optgroup>`;
}

// ── TYPE TOGGLE ───────────────────────────────
function setType(type) {
  currentType = type;
  const ib = document.getElementById('btn-income'), eb = document.getElementById('btn-expense');
  ib.classList.remove('income-active', 'expense-active');
  eb.classList.remove('income-active', 'expense-active');
  if (type === 'income')  { ib.classList.add('income-active');  ib.classList.add('active'); eb.classList.remove('active'); }
  if (type === 'expense') { eb.classList.add('expense-active'); eb.classList.add('active'); ib.classList.remove('active'); }
}

function setQuickType(type) {
  quickType = type;
  const ib = document.getElementById('q-btn-income'), eb = document.getElementById('q-btn-expense');
  [ib, eb].forEach(b => { b.classList.remove('active', 'income-active', 'expense-active'); });
  if (type === 'income')  { ib.classList.add('active', 'income-active'); }
  if (type === 'expense') { eb.classList.add('active', 'expense-active'); }
}

// ── ADD TRANSACTION ───────────────────────────
function addTransaction() {
  const desc   = document.getElementById('f-desc').value.trim();
  const amount = parseFloat(document.getElementById('f-amount').value);
  const date   = document.getElementById('f-date').value;
  const cat    = document.getElementById('f-category').value || 'other';
  const method = document.getElementById('f-method').value;
  const note   = document.getElementById('f-note').value.trim();
  const tags   = document.getElementById('f-tags').value.split(',').map(t => t.trim()).filter(Boolean);

  if (!desc)           return shake('f-desc');
  if (!amount || amount <= 0) return shake('f-amount');
  if (!date)           return shake('f-date');

  const tx = { id: Date.now(), type: currentType, desc, amount, date, cat, method, note, tags };
  transactions.unshift(tx);
  save();
  clearForm();
  renderDashboard();
  renderTransactions();
  renderBudgets();
  toast(`Added: ${desc}`, 'success');

  // Check budget warning
  checkBudgetAlert(cat, amount);
}

function checkBudgetAlert(cat, amount) {
  if (currentType !== 'expense') return;
  const budget = budgets[cat];
  if (!budget) return;
  const month = today().slice(0, 7);
  const spent = transactions.filter(t => t.type === 'expense' && t.cat === cat && t.date.startsWith(month)).reduce((s, t) => s + t.amount, 0);
  const pct = (spent / budget) * 100;
  if (pct >= 100) toast(`⚠️ Budget exceeded for ${catMeta(cat).label}!`, 'error');
  else if (pct >= 80) toast(`🔔 ${Math.round(pct)}% of ${catMeta(cat).label} budget used`, 'default');
}

function clearForm() {
  ['f-desc', 'f-amount', 'f-note', 'f-tags'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const fd = document.getElementById('f-date'); if (fd) fd.value = today();
  const fc = document.getElementById('f-category'); if (fc) fc.value = '';
}

function deleteTransaction(id) {
  const tx = transactions.find(t => t.id === id);
  transactions = transactions.filter(t => t.id !== id);
  save();
  renderDashboard();
  renderTransactions();
  renderBudgets();
  if (tx) toast(`Deleted: ${tx.desc}`);
}

// ── QUICK ADD ─────────────────────────────────
function openQuickAdd() {
  document.getElementById('quick-modal').classList.add('active');
  document.getElementById('q-amount').focus();
}
function closeQuickAdd() {
  document.getElementById('quick-modal').classList.remove('active');
  ['q-desc', 'q-amount'].forEach(id => document.getElementById(id).value = '');
}

function quickAdd() {
  const desc   = document.getElementById('q-desc').value.trim();
  const amount = parseFloat(document.getElementById('q-amount').value);
  const cat    = document.getElementById('q-category').value || 'other';
  if (!desc)          return shake('q-desc');
  if (!amount || amount <= 0) return shake('q-amount');
  const tx = { id: Date.now(), type: quickType, desc, amount, date: today(), cat, method: '💳 Card', note: '', tags: [] };
  transactions.unshift(tx);
  save();
  closeQuickAdd();
  renderDashboard();
  renderTransactions();
  toast(`Quick add: ${desc}`, 'success');
}

// ── CLEAR FILTERS ─────────────────────────────
function clearAllFilters() {
  document.getElementById('tx-search').value = '';
  document.getElementById('filter-type').value = 'all';
  document.getElementById('filter-cat').value = 'all';
  document.getElementById('filter-period').value = 'all';
  renderTransactions();
}

// ── DATE FILTERING ────────────────────────────
function filterByPeriod(txs, period) {
  const now = new Date(); const t = today();
  const weekStart = new Date(now); weekStart.setDate(now.getDate() - now.getDay());
  return txs.filter(tx => {
    const d = new Date(tx.date + 'T00:00:00');
    if (period === 'today') return tx.date === t;
    if (period === 'week')  return d >= weekStart;
    if (period === 'month') return tx.date.slice(0, 7) === t.slice(0, 7);
    if (period === 'year')  return tx.date.slice(0, 4) === t.slice(0, 4);
    return true;
  });
}

// ── RENDER DASHBOARD ──────────────────────────
function renderDashboard() {
  const month = today().slice(0, 7);
  const monthTx = transactions.filter(t => t.date.startsWith(month));
  const income  = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;
  const savings = income > 0 ? ((income - expense) / income) * 100 : 0;

  // KPIs
  const balEl = document.getElementById('kpi-balance');
  balEl.textContent = fmt(balance);
  balEl.style.color = balance >= 0 ? 'var(--income)' : 'var(--expense)';
  document.getElementById('kpi-balance-sub').textContent = balance >= 0 ? '💚 Positive cash flow' : '⚠️ Expenses exceed income';
  document.getElementById('kpi-income').textContent = fmt(income);
  document.getElementById('kpi-income-sub').textContent = monthTx.filter(t => t.type === 'income').length + ' transactions';
  document.getElementById('kpi-expense').textContent = fmt(expense);
  document.getElementById('kpi-expense-sub').textContent = monthTx.filter(t => t.type === 'expense').length + ' transactions';
  document.getElementById('kpi-savings').textContent = Math.max(0, savings).toFixed(1) + '%';
  document.getElementById('kpi-savings-sub').textContent = income > 0 ? fmt(Math.max(0, income - expense)) + ' saved' : 'of income saved';

  // Savings ring
  const ringFill = document.getElementById('savings-ring-fill');
  const circumference = 150.8;
  const pct = Math.min(Math.max(savings, 0), 100) / 100;
  ringFill.style.strokeDashoffset = circumference - pct * circumference;
  ringFill.style.stroke = savings >= 20 ? 'var(--income)' : savings >= 10 ? 'var(--gold)' : 'var(--expense)';

  // Mini sparklines via canvas
  drawSparkline('sparkline-balance', transactions, 14);

  // Main chart
  drawMainChart();

  // Recent
  renderRecentList();

  // Donut + category bars
  renderDonut();
  renderCategoryBars();
}

// ── SPARKLINE ─────────────────────────────────
function drawSparkline(containerId, txs, days) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = '<canvas></canvas>';
  const canvas = el.querySelector('canvas');
  canvas.width  = el.offsetWidth || 200;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const data = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    const inc = txs.filter(t => t.type === 'income'  && t.date === ds).reduce((s, t) => s + t.amount, 0);
    const exp = txs.filter(t => t.type === 'expense' && t.date === ds).reduce((s, t) => s + t.amount, 0);
    data.push(inc - exp);
  }
  if (data.every(d => d === 0)) return;
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const w = canvas.width, h = canvas.height;
  const points = data.map((v, i) => ({ x: (i / (data.length - 1)) * w, y: h - ((v - min) / range) * (h - 4) - 2 }));

  ctx.beginPath();
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(124,110,247,0.3)');
  grad.addColorStop(1, 'rgba(124,110,247,0)');
  ctx.moveTo(points[0].x, h);
  points.forEach(p => ctx.lineTo(p.x, p.y));
  ctx.lineTo(points[points.length - 1].x, h);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.strokeStyle = 'rgba(124,110,247,0.7)';
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.stroke();
}

// ── MAIN BAR CHART ────────────────────────────
function drawMainChart() {
  const canvas = document.getElementById('main-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.parentElement.offsetWidth || 500;

  const days = 30;
  const labels = [], incomes = [], expenses = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    labels.push(i % 5 === 0 ? d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '');
    incomes.push(transactions.filter(t => t.type === 'income'  && t.date === ds).reduce((s, t) => s + t.amount, 0));
    expenses.push(transactions.filter(t => t.type === 'expense' && t.date === ds).reduce((s, t) => s + t.amount, 0));
  }

  const maxVal = Math.max(...incomes, ...expenses, 1);
  const w = canvas.width, h = canvas.height;
  const padL = 10, padR = 10, padT = 10, padB = 28;
  const chartH = h - padT - padB;
  const barW = (w - padL - padR) / days;

  ctx.clearRect(0, 0, w, h);

  // Grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padT + (i / 4) * chartH;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
  }

  incomes.forEach((inc, i) => {
    const exp = expenses[i];
    const x = padL + i * barW;
    const bw = barW * 0.38;

    if (inc > 0) {
      const bh = (inc / maxVal) * chartH;
      const gInc = ctx.createLinearGradient(0, padT + chartH - bh, 0, padT + chartH);
      gInc.addColorStop(0, 'rgba(34,211,165,0.9)');
      gInc.addColorStop(1, 'rgba(34,211,165,0.3)');
      ctx.fillStyle = gInc;
      ctx.beginPath();
      ctx.roundRect(x + barW * 0.05, padT + chartH - bh, bw, bh, [3, 3, 0, 0]);
      ctx.fill();
    }

    if (exp > 0) {
      const bh = (exp / maxVal) * chartH;
      const gExp = ctx.createLinearGradient(0, padT + chartH - bh, 0, padT + chartH);
      gExp.addColorStop(0, 'rgba(255,92,124,0.9)');
      gExp.addColorStop(1, 'rgba(255,92,124,0.3)');
      ctx.fillStyle = gExp;
      ctx.beginPath();
      ctx.roundRect(x + barW * 0.52, padT + chartH - bh, bw, bh, [3, 3, 0, 0]);
      ctx.fill();
    }

    if (labels[i]) {
      ctx.fillStyle = 'rgba(152,150,170,0.7)';
      ctx.font = '9px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], x + barW / 2, h - 6);
    }
  });
}

// ── RECENT LIST ───────────────────────────────
function renderRecentList() {
  const el = document.getElementById('recent-list');
  const recent = transactions.slice(0, 6);
  if (!recent.length) { el.innerHTML = '<div class="empty-mini">No transactions yet</div>'; return; }
  el.innerHTML = recent.map(t => {
    const c = catMeta(t.cat);
    return `<div class="tx-mini">
      <div class="tx-mini-icon ${t.type}">${c.label.split(' ')[0]}</div>
      <div class="tx-mini-info">
        <div class="tx-mini-name">${t.desc}</div>
        <div class="tx-mini-date">${dateStr(t.date)} · ${c.label.substring(c.label.indexOf(' ') + 1)}</div>
      </div>
      <div class="tx-mini-amt ${t.type}">${t.type === 'income' ? '+' : '-'}${fmt(t.amount)}</div>
    </div>`;
  }).join('');
}

// ── DONUT CHART ───────────────────────────────
function renderDonut() {
  const canvas = document.getElementById('donut-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const month = today().slice(0, 7);
  const expTx = transactions.filter(t => t.type === 'expense' && t.date.startsWith(month));
  const total = expTx.reduce((s, t) => s + t.amount, 0);

  const catTotals = {};
  expTx.forEach(t => { catTotals[t.cat] = (catTotals[t.cat] || 0) + t.amount; });
  const entries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]).slice(0, 6);

  document.getElementById('donut-total').textContent = fmtK(total);

  ctx.clearRect(0, 0, 200, 200);

  if (!entries.length) {
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 22;
    ctx.beginPath(); ctx.arc(100, 100, 72, 0, Math.PI * 2); ctx.stroke();
    document.getElementById('donut-legend').innerHTML = '<div style="font-size:0.75rem;color:var(--text2);">No expense data this month</div>';
    return;
  }

  let startAngle = -Math.PI / 2;
  const gap = 0.03;
  entries.forEach(([id, amt]) => {
    const c = catMeta(id);
    const slice = (amt / total) * (Math.PI * 2 - gap * entries.length);
    ctx.beginPath();
    ctx.arc(100, 100, 72, startAngle + gap / 2, startAngle + slice + gap / 2);
    ctx.arc(100, 100, 50, startAngle + slice + gap / 2, startAngle + gap / 2, true);
    ctx.closePath();
    ctx.fillStyle = c.color;
    ctx.fill();
    startAngle += slice + gap;
  });

  document.getElementById('donut-legend').innerHTML = entries.map(([id, amt]) => {
    const c = catMeta(id);
    return `<div class="donut-legend-item"><div class="donut-legend-dot" style="background:${c.color}"></div>${c.label.substring(c.label.indexOf(' ') + 1)} (${Math.round(amt / total * 100)}%)</div>`;
  }).join('');
}

// ── CATEGORY BARS ─────────────────────────────
function renderCategoryBars() {
  const el = document.getElementById('cat-bars');
  if (!el) return;
  const month = today().slice(0, 7);
  const expTx = transactions.filter(t => t.type === 'expense' && t.date.startsWith(month));
  const total = expTx.reduce((s, t) => s + t.amount, 0);
  const catMap = {};
  expTx.forEach(t => { catMap[t.cat] = (catMap[t.cat] || 0) + t.amount; });
  const entries = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (!entries.length) { el.innerHTML = '<div class="empty-mini">No expense data this month</div>'; return; }
  el.innerHTML = entries.map(([id, amt]) => {
    const c = catMeta(id);
    const pct = total ? (amt / total) * 100 : 0;
    return `<div class="cat-row">
      <div class="cat-icon">${c.label.split(' ')[0]}</div>
      <div class="cat-info">
        <div class="cat-name-row">
          <span class="cat-name-text">${c.label.substring(c.label.indexOf(' ') + 1)}</span>
          <span class="cat-name-pct">${pct.toFixed(0)}%</span>
        </div>
        <div class="cat-track"><div class="cat-fill" style="width:${pct}%;background:${c.color}"></div></div>
        <div class="cat-amt">${fmt(amt)}</div>
      </div>
    </div>`;
  }).join('');
}

// ── TRANSACTIONS LIST ─────────────────────────
function renderTransactions() {
  const q      = (document.getElementById('tx-search')?.value || '').toLowerCase();
  const type   = document.getElementById('filter-type')?.value || 'all';
  const cat    = document.getElementById('filter-cat')?.value  || 'all';
  const period = document.getElementById('filter-period')?.value || 'all';

  let filtered = [...transactions];
  if (type !== 'all')   filtered = filtered.filter(t => t.type === type);
  if (cat  !== 'all')   filtered = filtered.filter(t => t.cat  === cat);
  filtered = filterByPeriod(filtered, period);
  if (q) filtered = filtered.filter(t => t.desc.toLowerCase().includes(q) || (t.note || '').toLowerCase().includes(q) || (t.tags || []).some(tag => tag.toLowerCase().includes(q)));

  document.getElementById('tx-count').textContent = `${filtered.length} record${filtered.length !== 1 ? 's' : ''}`;

  const el = document.getElementById('tx-full-list');
  if (!filtered.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">◈</div><p>No transactions found.</p><span>Try adjusting your filters.</span></div>`;
    return;
  }

  // Group by date
  const byDate = {};
  filtered.forEach(t => { (byDate[t.date] = byDate[t.date] || []).push(t); });
  const sorted = Object.entries(byDate).sort((a, b) => b[0].localeCompare(a[0]));

  el.innerHTML = sorted.map(([date, txs]) => {
    const dayTotal = txs.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0);
    return `
      <div class="date-group-header">
        <span>${dateStr(date)}</span>
        <span style="font-family:'JetBrains Mono',monospace;font-size:0.75rem;color:${dayTotal >= 0 ? 'var(--income)' : 'var(--expense)'};">${dayTotal >= 0 ? '+' : ''}${fmt(dayTotal)}</span>
      </div>
      ${txs.map(t => {
        const c = catMeta(t.cat);
        const tags = (t.tags || []).map(tag => `<span class="tag-chip">${tag}</span>`).join('');
        return `<div class="tx-item">
          <div class="tx-icon-wrap ${t.type}">${c.label.split(' ')[0]}</div>
          <div class="tx-info">
            <div class="tx-name">${t.desc}</div>
            <div class="tx-meta-row">
              <span class="tx-meta-tag">${c.label.substring(c.label.indexOf(' ') + 1)}</span>
              ${t.method ? `<span class="tx-meta-tag">${t.method}</span>` : ''}
              ${t.note ? `<span class="tx-meta-tag">📝 ${t.note}</span>` : ''}
              ${tags}
            </div>
          </div>
          <div class="tx-amt-col">
            <div class="tx-amount-val ${t.type}">${t.type === 'income' ? '+' : '-'}${fmt(t.amount)}</div>
          </div>
          <button class="tx-delete-btn" onclick="deleteTransaction(${t.id})">✕</button>
        </div>`;
      }).join('')}`;
  }).join('');
}

// ── ANALYTICS ────────────────────────────────
function renderAnalytics() {
  const year = parseInt(document.getElementById('trend-year')?.value || new Date().getFullYear());
  drawTrendChart(year);
  drawCompareChart();
  drawDowChart();
  renderSummary();
}

function drawTrendChart(year) {
  const canvas = document.getElementById('trend-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.parentElement.offsetWidth || 400;

  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(year, i, 1);
    return d.toLocaleDateString('en-IN', { month: 'short' });
  });
  const incomes  = Array.from({ length: 12 }, (_, i) => transactions.filter(t => t.type === 'income'  && new Date(t.date).getFullYear() === year && new Date(t.date).getMonth() === i).reduce((s, t) => s + t.amount, 0));
  const expenses = Array.from({ length: 12 }, (_, i) => transactions.filter(t => t.type === 'expense' && new Date(t.date).getFullYear() === year && new Date(t.date).getMonth() === i).reduce((s, t) => s + t.amount, 0));

  const w = canvas.width, h = canvas.height;
  const padL = 48, padR = 16, padT = 12, padB = 24;
  const maxVal = Math.max(...incomes, ...expenses, 1);
  ctx.clearRect(0, 0, w, h);

  // Grid
  for (let i = 0; i <= 4; i++) {
    const y = padT + ((4 - i) / 4) * (h - padT - padB);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    ctx.fillStyle = 'rgba(152,150,170,0.5)';
    ctx.font = '9px JetBrains Mono, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(fmtK((i / 4) * maxVal), padL - 4, y + 3);
  }

  const drawLine = (data, color) => {
    if (data.every(d => d === 0)) return;
    const pts = data.map((v, i) => ({
      x: padL + (i / 11) * (w - padL - padR),
      y: padT + (1 - v / maxVal) * (h - padT - padB)
    }));
    // Area fill
    const grad = ctx.createLinearGradient(0, padT, 0, h - padB);
    grad.addColorStop(0, color.replace(')', ',0.25)').replace('rgb', 'rgba'));
    grad.addColorStop(1, color.replace(')', ',0)').replace('rgb', 'rgba'));
    ctx.beginPath();
    ctx.moveTo(pts[0].x, h - padB);
    pts.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(pts[pts.length - 1].x, h - padB);
    ctx.closePath();
    ctx.fillStyle = color.includes('rgba') ? color.replace(/[\d.]+\)$/, '0.15)') : color + '22';
    ctx.fill();
    // Line
    ctx.beginPath();
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.stroke();
    // Dots
    pts.forEach(p => {
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = color; ctx.fill();
    });
  };

  drawLine(incomes, '#22d3a5');
  drawLine(expenses, '#ff5c7c');

  // Labels
  months.forEach((m, i) => {
    const x = padL + (i / 11) * (w - padL - padR);
    ctx.fillStyle = 'rgba(152,150,170,0.6)';
    ctx.font = '9px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(m, x, h - 4);
  });
}

function drawCompareChart() {
  const canvas = document.getElementById('compare-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.parentElement.offsetWidth || 400;
  const w = canvas.width, h = canvas.height;
  const padL = 48, padR = 16, padT = 12, padB = 24;

  // Last 6 months
  const labels = [], incomes = [], expenses = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setMonth(d.getMonth() - i);
    const ym = d.toISOString().slice(0, 7);
    labels.push(d.toLocaleDateString('en-IN', { month: 'short' }));
    incomes.push(transactions.filter(t => t.type === 'income'  && t.date.startsWith(ym)).reduce((s, t) => s + t.amount, 0));
    expenses.push(transactions.filter(t => t.type === 'expense' && t.date.startsWith(ym)).reduce((s, t) => s + t.amount, 0));
  }

  const maxVal = Math.max(...incomes, ...expenses, 1);
  const barGroupW = (w - padL - padR) / 6;
  const barW = barGroupW * 0.35;

  ctx.clearRect(0, 0, w, h);

  for (let i = 0; i <= 4; i++) {
    const y = padT + ((4 - i) / 4) * (h - padT - padB);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    ctx.fillStyle = 'rgba(152,150,170,0.5)';
    ctx.font = '9px JetBrains Mono, monospace'; ctx.textAlign = 'right';
    ctx.fillText(fmtK((i / 4) * maxVal), padL - 4, y + 3);
  }

  labels.forEach((label, i) => {
    const cx = padL + (i + 0.5) * barGroupW;
    [[incomes[i], '#22d3a5', cx - barW - 1], [expenses[i], '#ff5c7c', cx + 1]].forEach(([val, color, x]) => {
      if (!val) return;
      const bh = (val / maxVal) * (h - padT - padB);
      const grad = ctx.createLinearGradient(0, padT + (h - padT - padB) - bh, 0, h - padB);
      grad.addColorStop(0, color); grad.addColorStop(1, color + '44');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x, padT + (h - padT - padB) - bh, barW, bh, [3, 3, 0, 0]);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(152,150,170,0.6)';
    ctx.font = '9px JetBrains Mono, monospace'; ctx.textAlign = 'center';
    ctx.fillText(label, cx, h - 4);
  });
}

function drawDowChart() {
  const canvas = document.getElementById('dow-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.parentElement.offsetWidth || 400;
  const w = canvas.width, h = canvas.height;
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const totals = Array(7).fill(0);
  transactions.filter(t => t.type === 'expense').forEach(t => {
    const dow = new Date(t.date + 'T00:00:00').getDay();
    totals[dow] += t.amount;
  });
  const maxVal = Math.max(...totals, 1);
  const padL = 10, padR = 10, padT = 10, padB = 24;
  const barW = (w - padL - padR) / 7 * 0.6;
  ctx.clearRect(0, 0, w, h);
  totals.forEach((v, i) => {
    const x = padL + (i + 0.2) * ((w - padL - padR) / 7);
    const bh = (v / maxVal) * (h - padT - padB);
    const grad = ctx.createLinearGradient(0, padT + (h - padT - padB) - bh, 0, h - padB);
    grad.addColorStop(0, '#a78bfa'); grad.addColorStop(1, '#a78bfa44');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, padT + (h - padT - padB) - bh, barW, bh, [4, 4, 0, 0]);
    ctx.fill();
    ctx.fillStyle = 'rgba(152,150,170,0.6)';
    ctx.font = '10px Syne, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(days[i], x + barW / 2, h - 6);
  });
}

function renderSummary() {
  const el = document.getElementById('summary-grid');
  if (!el) return;
  const totalInc = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExp = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const avgMonthlyExp = totalExp / Math.max(new Set(transactions.map(t => t.date.slice(0, 7))).size, 1);
  const biggestExp = transactions.filter(t => t.type === 'expense').sort((a, b) => b.amount - a.amount)[0];
  const biggestInc = transactions.filter(t => t.type === 'income').sort((a, b) => b.amount - a.amount)[0];
  const txCount = transactions.length;

  el.innerHTML = [
    ['Total Income',    fmt(totalInc),    txCount + ' total transactions'],
    ['Total Expenses',  fmt(totalExp),    transactions.filter(t => t.type === 'expense').length + ' expense records'],
    ['Net Worth',       fmt(totalInc - totalExp), totalInc > totalExp ? '💚 Positive' : '⚠️ Negative'],
    ['Avg Monthly Exp', fmt(avgMonthlyExp), 'per month'],
    ['Biggest Expense', biggestExp ? fmt(biggestExp.amount) : '—', biggestExp?.desc || 'N/A'],
    ['Biggest Income',  biggestInc ? fmt(biggestInc.amount) : '—', biggestInc?.desc || 'N/A'],
  ].map(([label, val, sub]) => `
    <div class="summary-item">
      <div class="summary-item-label">${label}</div>
      <div class="summary-item-value">${val}</div>
      <div class="summary-item-sub">${sub}</div>
    </div>`).join('');
}

// ── BUDGETS ───────────────────────────────────
function saveBudget() {
  const cat = document.getElementById('budget-cat').value;
  const amt = parseFloat(document.getElementById('budget-amount').value);
  if (!cat || !amt || amt <= 0) return shake('budget-amount');
  budgets[cat] = amt;
  save();
  document.getElementById('budget-amount').value = '';
  renderBudgets();
  toast(`Budget set for ${catMeta(cat).label}`, 'success');
}

function deleteBudget(cat) {
  delete budgets[cat];
  save();
  renderBudgets();
}

function renderBudgets() {
  const el = document.getElementById('budgets-grid');
  if (!el) return;
  const entries = Object.entries(budgets);
  if (!entries.length) {
    el.innerHTML = '<div class="empty-state"><div class="empty-icon">◉</div><p>No budgets set yet.</p><span>Set a budget above to track spending.</span></div>';
    return;
  }
  const month = today().slice(0, 7);
  el.innerHTML = entries.map(([cat, limit]) => {
    const c = catMeta(cat);
    const spent = transactions.filter(t => t.type === 'expense' && t.cat === cat && t.date.startsWith(month)).reduce((s, t) => s + t.amount, 0);
    const pct = Math.min((spent / limit) * 100, 100);
    const fillClass = pct >= 100 ? 'danger' : pct >= 80 ? 'warning' : 'safe';
    const remaining = limit - spent;
    return `<div class="budget-card">
      <div class="budget-header">
        <div class="budget-cat-name">${c.label}</div>
        <button class="budget-delete" onclick="deleteBudget('${cat}')">✕</button>
      </div>
      <div class="budget-amounts">
        <div class="budget-spent" style="color:${pct >= 100 ? 'var(--expense)' : pct >= 80 ? 'var(--gold)' : 'var(--income)'}">${fmt(spent)}</div>
        <div class="budget-limit">/ ${fmt(limit)}</div>
      </div>
      <div class="budget-track"><div class="budget-fill ${fillClass}" style="width:${pct}%"></div></div>
      <div class="budget-status ${pct >= 100 ? 'over' : ''}">
        ${pct >= 100 ? `⚠️ Over by ${fmt(spent - limit)}` : `${fmt(remaining)} remaining · ${pct.toFixed(0)}% used`}
      </div>
    </div>`;
  }).join('');
}

// ── RECURRING ─────────────────────────────────
function addRecurring() {
  const desc = document.getElementById('r-desc').value.trim();
  const amt  = parseFloat(document.getElementById('r-amount').value);
  const type = document.getElementById('r-type').value;
  const freq = document.getElementById('r-freq').value;
  const cat  = document.getElementById('r-category').value || 'other';
  const date = document.getElementById('r-date').value;
  if (!desc)         return shake('r-desc');
  if (!amt || amt <= 0) return shake('r-amount');
  if (!date)         return shake('r-date');
  recurring.push({ id: Date.now(), desc, amt, type, freq, cat, nextDate: date });
  save();
  renderRecurring();
  ['r-desc', 'r-amount', 'r-date'].forEach(id => document.getElementById(id).value = '');
  toast(`Recurring added: ${desc}`, 'success');
}

function deleteRecurring(id) {
  recurring = recurring.filter(r => r.id !== id);
  save();
  renderRecurring();
}

function applyDueRecurring() {
  const t = today();
  let count = 0;
  recurring.forEach(r => {
    if (r.nextDate <= t) {
      transactions.unshift({ id: Date.now() + Math.random(), type: r.type, desc: r.desc + ' (recurring)', amount: r.amt, date: t, cat: r.cat, method: '🔁 Auto', note: `${r.freq} recurring`, tags: ['recurring'] });
      // Advance next date
      const d = new Date(r.nextDate + 'T00:00:00');
      if (r.freq === 'daily')   d.setDate(d.getDate() + 1);
      if (r.freq === 'weekly')  d.setDate(d.getDate() + 7);
      if (r.freq === 'monthly') d.setMonth(d.getMonth() + 1);
      if (r.freq === 'yearly')  d.setFullYear(d.getFullYear() + 1);
      r.nextDate = d.toISOString().split('T')[0];
      count++;
    }
  });
  save();
  if (count > 0) { renderDashboard(); renderTransactions(); toast(`Applied ${count} recurring transaction${count > 1 ? 's' : ''}`, 'success'); }
  else toast('No recurring transactions due today');
  renderRecurring();
}

function renderRecurring() {
  const el = document.getElementById('recurring-list');
  if (!el) return;
  if (!recurring.length) {
    el.innerHTML = '<div class="empty-state"><div class="empty-icon">↻</div><p>No recurring transactions.</p><span>Add one above to automate regular transactions.</span></div>';
    return;
  }
  const t = today();
  el.innerHTML = recurring.map(r => {
    const c = catMeta(r.cat);
    const isDue = r.nextDate <= t;
    return `<div class="recurring-item">
      <div class="recurring-icon ${r.type}">${c.label.split(' ')[0]}</div>
      <div class="recurring-info">
        <div class="recurring-name">${r.desc}</div>
        <div class="recurring-meta">${r.freq.charAt(0).toUpperCase() + r.freq.slice(1)} · ${c.label.substring(c.label.indexOf(' ') + 1)}</div>
      </div>
      <div class="recurring-right">
        <div class="recurring-amt ${r.type}">${r.type === 'income' ? '+' : '-'}${fmt(r.amt)}</div>
        <div class="recurring-due ${isDue ? 'due-today' : ''}">Due ${dateStr(r.nextDate)}</div>
      </div>
      <button class="recurring-delete" onclick="deleteRecurring(${r.id})">✕</button>
    </div>`;
  }).join('');
}

// ── EXPORT CSV ────────────────────────────────
function exportData() {
  const headers = ['Date', 'Description', 'Type', 'Category', 'Amount', 'Method', 'Note', 'Tags'];
  const rows = transactions.map(t => [
    t.date, `"${t.desc.replace(/"/g, '""')}"`, t.type,
    catMeta(t.cat).label.replace(/[^a-zA-Z0-9 &]/g, '').trim(),
    t.amount, t.method || '', `"${(t.note || '').replace(/"/g, '""')}"`,
    (t.tags || []).join('; ')
  ]);
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  const a = document.createElement('a');
  a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
  a.download = `spendsmart_${today()}.csv`;
  a.click();
  toast('CSV exported successfully!', 'success');
}

// ── DATE GROUP HEADER CSS ─────────────────────
const style = document.createElement('style');
style.textContent = `
  .date-group-header {
    display: flex; justify-content: space-between; align-items: center;
    padding: 0.5rem 0.3rem; font-size: 0.7rem; font-weight: 700;
    text-transform: uppercase; letter-spacing: 1px; color: var(--text2);
    border-bottom: 1px solid var(--border); margin-bottom: 0.3rem; margin-top: 0.8rem;
  }
  .date-group-header:first-child { margin-top: 0; }
`;
document.head.appendChild(style);

// ── KEYBOARD SHORTCUTS ────────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeQuickAdd();
  if ((e.ctrlKey || e.metaKey) && e.key === 'n') { e.preventDefault(); openQuickAdd(); }
});

// ── MODAL CLOSE ON OUTSIDE CLICK ─────────────
document.getElementById('quick-modal').addEventListener('click', e => {
  if (e.target.id === 'quick-modal') closeQuickAdd();
});

// ── INIT ─────────────────────────────────────
document.getElementById('f-date').value = today();
document.getElementById('r-date').value = today();
populateSelects();
applyDueRecurring();
renderDashboard();

/* ══════════════════════════════════════════
   SpendSmart AI — app.js
   Enhanced: IndexedDB backend · Sample Data
   AI Predictions · Claude API Advisor Chat
   ══════════════════════════════════════════ */

// ── CANVAS roundRect POLYFILL ──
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

// ══════════════════════════════════════════
//  INDEXEDDB BACKEND
// ══════════════════════════════════════════
const DB_NAME    = 'SpendSmartDB';
const DB_VERSION = 1;
let db;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = e => {
      const d = e.target.result;
      if (!d.objectStoreNames.contains('transactions')) {
        const store = d.createObjectStore('transactions', { keyPath: 'id' });
        store.createIndex('date', 'date', { unique: false });
        store.createIndex('type', 'type', { unique: false });
        store.createIndex('cat',  'cat',  { unique: false });
      }
      if (!d.objectStoreNames.contains('meta')) {
        d.createObjectStore('meta', { keyPath: 'key' });
      }
    };
    req.onsuccess = e => { db = e.target.result; resolve(db); };
    req.onerror   = e => reject(e.target.error);
  });
}

function dbGet(store, key) {
  return new Promise((res, rej) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).get(key);
    req.onsuccess = () => res(req.result);
    req.onerror   = e => rej(e.target.error);
  });
}

function dbPut(store, value) {
  return new Promise((res, rej) => {
    const tx = db.transaction(store, 'readwrite');
    const req = tx.objectStore(store).put(value);
    req.onsuccess = () => res(req.result);
    req.onerror   = e => rej(e.target.error);
  });
}

function dbDelete(store, key) {
  return new Promise((res, rej) => {
    const tx = db.transaction(store, 'readwrite');
    const req = tx.objectStore(store).delete(key);
    req.onsuccess = () => res();
    req.onerror   = e => rej(e.target.error);
  });
}

function dbGetAll(store) {
  return new Promise((res, rej) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => res(req.result);
    req.onerror   = e => rej(e.target.error);
  });
}

async function getMeta(key, fallback) {
  const r = await dbGet('meta', key);
  return r ? r.value : fallback;
}
async function setMeta(key, value) {
  await dbPut('meta', { key, value });
}

// ── IN-MEMORY STATE ──
let transactions = [];
let budgets      = {};
let recurring    = [];

// Save helpers
async function save() {
  await setMeta('budgets', budgets);
  await setMeta('recurring', recurring);
  await setMeta('theme', isDark ? 'dark' : 'light');
}

async function saveTx(tx) {
  await dbPut('transactions', tx);
  const idx = transactions.findIndex(t => t.id === tx.id);
  if (idx >= 0) transactions[idx] = tx;
  else transactions.unshift(tx);
}

async function deleteTx(id) {
  await dbDelete('transactions', id);
  transactions = transactions.filter(t => t.id !== id);
}

// ══════════════════════════════════════════
//  SAMPLE DATA GENERATOR
// ══════════════════════════════════════════
function generateSampleData() {
  const today = new Date();
  const sampleTxs = [];

  // Helper: date string N days ago
  const daysAgo = n => {
    const d = new Date(today);
    d.setDate(d.getDate() - n);
    return d.toISOString().split('T')[0];
  };
  const monthsAgo = (m, day) => {
    const d = new Date(today);
    d.setMonth(d.getMonth() - m);
    d.setDate(day);
    return d.toISOString().split('T')[0];
  };

  // ── SALARY (last 4 months) ──
  [3, 2, 1, 0].forEach((m, i) => {
    sampleTxs.push({
      id: 1000 + i, type: 'income', desc: 'Monthly Salary',
      amount: 85000, date: monthsAgo(3 - i, 1),
      cat: 'salary', method: '🏦 Net Banking', note: 'TCS Ltd.', tags: ['work', 'regular']
    });
  });

  // ── FREELANCE ──
  sampleTxs.push({ id: 1010, type: 'income', desc: 'Freelance Web Project', amount: 18000, date: daysAgo(45), cat: 'freelance', method: '💳 Card', note: 'E-commerce site for client', tags: ['freelance'] });
  sampleTxs.push({ id: 1011, type: 'income', desc: 'UI Design Contract', amount: 12000, date: daysAgo(20), cat: 'freelance', method: '📱 UPI', note: 'Logo + branding', tags: ['design', 'freelance'] });

  // ── INVESTMENT RETURNS ──
  sampleTxs.push({ id: 1012, type: 'income', desc: 'Mutual Fund Returns', amount: 4200, date: monthsAgo(1, 15), cat: 'investment', method: '🏦 Net Banking', note: 'HDFC Nifty 50 Fund', tags: ['investment'] });
  sampleTxs.push({ id: 1013, type: 'income', desc: 'Fixed Deposit Maturity', amount: 25000, date: daysAgo(60), cat: 'investment', method: '🏦 Net Banking', note: 'SBI FD 6 months', tags: ['fd', 'investment'] });

  // ── FOOD & DINING ──
  const foodItems = [
    ['Zomato Order - Pizza', 650], ['Swiggy Biryani', 480], ['Grocery - BigBazaar', 3200],
    ['Restaurant dinner', 1800], ['Coffee & snacks', 320], ['Grocery - DMart', 2800],
    ['Sunday brunch', 1200], ['Office lunch', 280], ['Fruits & vegetables', 650],
    ['Zomato Order - Chinese', 780], ['Swiggy Breakfast', 350], ['Grocery - Reliance Fresh', 1900],
  ];
  foodItems.forEach(([desc, amount], i) => {
    sampleTxs.push({ id: 2000 + i, type: 'expense', desc, amount, date: daysAgo(i * 3 + 1), cat: 'food', method: i % 2 === 0 ? '📱 UPI' : '💳 Card', note: '', tags: ['food'] });
  });

  // ── HOUSING ──
  [0, 1, 2, 3].forEach(m => {
    sampleTxs.push({ id: 2100 + m, type: 'expense', desc: 'Monthly Rent', amount: 18000, date: monthsAgo(m, 2), cat: 'housing', method: '🏦 Net Banking', note: '2BHK Koramangala', tags: ['rent', 'regular'] });
  });
  sampleTxs.push({ id: 2104, type: 'expense', desc: 'Electricity Bill', amount: 1850, date: daysAgo(10), cat: 'utilities', method: '📱 UPI', note: 'BESCOM', tags: ['utilities'] });
  sampleTxs.push({ id: 2105, type: 'expense', desc: 'Water Bill', amount: 380, date: daysAgo(10), cat: 'utilities', method: '📱 UPI', note: '', tags: [] });
  sampleTxs.push({ id: 2106, type: 'expense', desc: 'Internet - Jio Fiber', amount: 999, date: daysAgo(5), cat: 'utilities', method: '💳 Card', note: '150 Mbps plan', tags: ['internet'] });

  // ── TRANSPORT ──
  const transportItems = [
    ['Ola Cab - Office commute', 320], ['Uber - Airport', 780], ['Metro Monthly Pass', 500],
    ['Petrol - Honda City', 2800], ['Ola Cab - Weekend', 180], ['Uber - Hospital visit', 450],
    ['Petrol refill', 2600],
  ];
  transportItems.forEach(([desc, amount], i) => {
    sampleTxs.push({ id: 2200 + i, type: 'expense', desc, amount, date: daysAgo(i * 4 + 2), cat: 'transport', method: '📱 UPI', note: '', tags: ['travel'] });
  });

  // ── SHOPPING ──
  sampleTxs.push({ id: 2300, type: 'expense', desc: 'Amazon - Headphones', amount: 4999, date: daysAgo(22), cat: 'shopping', method: '💳 Card', note: 'Sony WH-1000XM4', tags: ['electronics', 'amazon'] });
  sampleTxs.push({ id: 2301, type: 'expense', desc: 'Myntra - Casual wear', amount: 2400, date: daysAgo(38), cat: 'shopping', method: '💳 Card', note: 'T-shirts & jeans', tags: ['clothing'] });
  sampleTxs.push({ id: 2302, type: 'expense', desc: 'Flipkart - Smart Watch', amount: 8999, date: daysAgo(55), cat: 'shopping', method: '💳 Card', note: 'Amazfit GTR 4', tags: ['electronics', 'flipkart'] });
  sampleTxs.push({ id: 2303, type: 'expense', desc: 'Decathlon - Running shoes', amount: 3200, date: daysAgo(15), cat: 'shopping', method: '📱 UPI', note: 'Kiprun KD500', tags: ['fitness', 'shoes'] });

  // ── ENTERTAINMENT ──
  sampleTxs.push({ id: 2400, type: 'expense', desc: 'Netflix Subscription', amount: 649, date: daysAgo(8), cat: 'entertain', method: '💳 Card', note: '4K plan', tags: ['streaming'] });
  sampleTxs.push({ id: 2401, type: 'expense', desc: 'Spotify Premium', amount: 119, date: daysAgo(8), cat: 'subs', method: '💳 Card', note: '', tags: ['music'] });
  sampleTxs.push({ id: 2402, type: 'expense', desc: 'Movie tickets - PVR', amount: 780, date: daysAgo(12), cat: 'entertain', method: '📱 UPI', note: 'Weekend outing', tags: ['movies'] });
  sampleTxs.push({ id: 2403, type: 'expense', desc: 'Cricket match tickets', amount: 1200, date: daysAgo(30), cat: 'entertain', method: '💳 Card', note: 'IPL 2025', tags: ['sports', 'cricket'] });
  sampleTxs.push({ id: 2404, type: 'expense', desc: 'Amazon Prime Annual', amount: 1499, date: daysAgo(45), cat: 'subs', method: '💳 Card', note: 'Yearly renewal', tags: ['streaming'] });

  // ── HEALTHCARE ──
  sampleTxs.push({ id: 2500, type: 'expense', desc: 'Doctor consultation', amount: 800, date: daysAgo(18), cat: 'health', method: '💵 Cash', note: 'Apollo Clinic', tags: ['health'] });
  sampleTxs.push({ id: 2501, type: 'expense', desc: 'Pharmacy - Medicines', amount: 450, date: daysAgo(17), cat: 'health', method: '📱 UPI', note: 'Thyrocare', tags: ['medicine'] });
  sampleTxs.push({ id: 2502, type: 'expense', desc: 'Blood test & reports', amount: 1200, date: daysAgo(20), cat: 'health', method: '💳 Card', note: 'Annual health checkup', tags: ['health', 'checkup'] });
  sampleTxs.push({ id: 2503, type: 'expense', desc: 'Gym Membership', amount: 2500, date: monthsAgo(1, 3), cat: 'health', method: '💳 Card', note: 'Cult.fit 3 months', tags: ['fitness', 'gym'] });

  // ── EDUCATION ──
  sampleTxs.push({ id: 2600, type: 'expense', desc: 'Udemy - React Course', amount: 499, date: daysAgo(35), cat: 'education', method: '💳 Card', note: 'Full Stack Web Dev', tags: ['learning', 'tech'] });
  sampleTxs.push({ id: 2601, type: 'expense', desc: 'Books - Programming', amount: 890, date: daysAgo(50), cat: 'education', method: '📱 UPI', note: 'Amazon books', tags: ['books', 'learning'] });

  // ── TRAVEL ──
  sampleTxs.push({ id: 2700, type: 'expense', desc: 'Goa Trip - Flights', amount: 8400, date: daysAgo(62), cat: 'travel', method: '💳 Card', note: 'IndiGo return ticket', tags: ['travel', 'goa'] });
  sampleTxs.push({ id: 2701, type: 'expense', desc: 'Goa Hotel - 3 nights', amount: 6000, date: daysAgo(61), cat: 'travel', method: '💳 Card', note: 'Airbnb Baga Beach', tags: ['travel', 'goa'] });
  sampleTxs.push({ id: 2702, type: 'expense', desc: 'Goa - Food & activities', amount: 3500, date: daysAgo(60), cat: 'travel', method: '💵 Cash', note: 'Water sports + meals', tags: ['travel', 'goa'] });

  // ── REFUND ──
  sampleTxs.push({ id: 2800, type: 'income', desc: 'Amazon Refund', amount: 1299, date: daysAgo(25), cat: 'refund', method: '💳 Card', note: 'Returned defective charger', tags: ['refund', 'amazon'] });

  return sampleTxs;
}

// ══════════════════════════════════════════
//  CATEGORIES
// ══════════════════════════════════════════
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

// ── HELPERS ──
const fmt  = n => '₹' + (n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtK = n => n >= 100000 ? '₹' + (n/100000).toFixed(1) + 'L' : n >= 1000 ? '₹' + (n/1000).toFixed(1) + 'K' : fmt(n);
const today = () => new Date().toISOString().split('T')[0];
const catMeta = id => ALL_CATS.find(c => c.id === id) || { label: '📌 Other', color: '#94a3b8' };
const dateStr = d => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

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

// ── UI STATE ──
let currentType  = 'income';
let quickType    = 'income';
let currentView  = 'dashboard';
let editingId    = null;
let isDark       = true;

// ── CLOCK & GREETING ──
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

// ── THEME ──
function applyTheme() {
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  document.getElementById('theme-icon').textContent = isDark ? '☀' : '☾';
}
document.getElementById('theme-toggle').addEventListener('click', async () => {
  isDark = !isDark;
  await setMeta('theme', isDark ? 'dark' : 'light');
  applyTheme();
});

// ── MOBILE NAV ──
function toggleMobileNav() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ── VIEW SWITCHING ──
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
  if (view === 'ai')           renderAIView();
}

// ── POPULATE SELECTS ──
function populateSelects() {
  const allCatOpts = type => CATEGORIES[type].map(c => `<option value="${c.id}">${c.label}</option>`).join('');
  const combinedOpts = `<option value="">— Select —</option><optgroup label="Income">${allCatOpts('income')}</optgroup><optgroup label="Expense">${allCatOpts('expense')}</optgroup>`;

  ['f-category', 'r-category', 'budget-cat', 'q-category'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (id === 'budget-cat') {
      el.innerHTML = CATEGORIES.expense.map(c => `<option value="${c.id}">${c.label}</option>`).join('');
    } else {
      el.innerHTML = combinedOpts;
    }
  });

  const fc = document.getElementById('filter-cat');
  if (fc) fc.innerHTML = '<option value="all">All Categories</option>' + ALL_CATS.map(c => `<option value="${c.id}">${c.label}</option>`).join('');

  const years = [...new Set(transactions.map(t => t.date.slice(0, 4)))];
  if (!years.includes(new Date().getFullYear().toString())) years.push(new Date().getFullYear().toString());
  years.sort((a, b) => b - a);
  const ty = document.getElementById('trend-year');
  if (ty) ty.innerHTML = years.map(y => `<option value="${y}">${y}</option>`).join('');
}

// ── TYPE TOGGLE ──
function setType(type) {
  currentType = type;
  const ib = document.getElementById('btn-income'), eb = document.getElementById('btn-expense');
  [ib, eb].forEach(b => b.classList.remove('income-active', 'expense-active', 'active'));
  if (type === 'income')  { ib.classList.add('income-active', 'active'); }
  if (type === 'expense') { eb.classList.add('expense-active', 'active'); }
}

function setQuickType(type) {
  quickType = type;
  const ib = document.getElementById('q-btn-income'), eb = document.getElementById('q-btn-expense');
  [ib, eb].forEach(b => b.classList.remove('active', 'income-active', 'expense-active'));
  if (type === 'income')  ib.classList.add('active', 'income-active');
  if (type === 'expense') eb.classList.add('active', 'expense-active');
}

// ── ADD TRANSACTION ──
async function addTransaction() {
  const desc   = document.getElementById('f-desc').value.trim();
  const amount = parseFloat(document.getElementById('f-amount').value);
  const date   = document.getElementById('f-date').value;
  const cat    = document.getElementById('f-category').value || 'other';
  const method = document.getElementById('f-method').value;
  const note   = document.getElementById('f-note').value.trim();
  const tags   = document.getElementById('f-tags').value.split(',').map(t => t.trim()).filter(Boolean);

  if (!desc)                return shake('f-desc');
  if (!amount || amount <= 0) return shake('f-amount');
  if (!date)                return shake('f-date');

  const tx = { id: Date.now(), type: currentType, desc, amount, date, cat, method, note, tags };
  await saveTx(tx);
  clearForm();
  renderDashboard();
  renderTransactions();
  renderBudgets();
  toast(`Added: ${desc}`, 'success');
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
  else if (pct >= 80) toast(`🔔 ${Math.round(pct)}% of ${catMeta(cat).label} budget used`);
}

function clearForm() {
  ['f-desc', 'f-amount', 'f-note', 'f-tags'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const fd = document.getElementById('f-date'); if (fd) fd.value = today();
  const fc = document.getElementById('f-category'); if (fc) fc.value = '';
}

async function deleteTransaction(id) {
  const tx = transactions.find(t => t.id === id);
  await deleteTx(id);
  renderDashboard();
  renderTransactions();
  renderBudgets();
  if (tx) toast(`Deleted: ${tx.desc}`);
}

// ── QUICK ADD ──
function openQuickAdd() {
  document.getElementById('quick-modal').classList.add('active');
  setTimeout(() => document.getElementById('q-amount').focus(), 50);
}
function closeQuickAdd() {
  document.getElementById('quick-modal').classList.remove('active');
  ['q-desc', 'q-amount'].forEach(id => document.getElementById(id).value = '');
}

async function quickAdd() {
  const desc   = document.getElementById('q-desc').value.trim();
  const amount = parseFloat(document.getElementById('q-amount').value);
  const cat    = document.getElementById('q-category').value || 'other';
  if (!desc)               return shake('q-desc');
  if (!amount || amount <= 0) return shake('q-amount');
  const tx = { id: Date.now(), type: quickType, desc, amount, date: today(), cat, method: '💳 Card', note: '', tags: [] };
  await saveTx(tx);
  closeQuickAdd();
  renderDashboard();
  renderTransactions();
  toast(`Quick add: ${desc}`, 'success');
}

// ── CLEAR FILTERS ──
function clearAllFilters() {
  document.getElementById('tx-search').value = '';
  document.getElementById('filter-type').value = 'all';
  document.getElementById('filter-cat').value = 'all';
  document.getElementById('filter-period').value = 'all';
  renderTransactions();
}

// ── DATE FILTERING ──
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

// ── RENDER DASHBOARD ──
function renderDashboard() {
  const month = today().slice(0, 7);
  const monthTx = transactions.filter(t => t.date.startsWith(month));
  const income  = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;
  const savings = income > 0 ? ((income - expense) / income) * 100 : 0;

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

  const ringFill = document.getElementById('savings-ring-fill');
  const circumference = 150.8;
  const pct = Math.min(Math.max(savings, 0), 100) / 100;
  ringFill.style.strokeDashoffset = circumference - pct * circumference;
  ringFill.style.stroke = savings >= 20 ? 'var(--income)' : savings >= 10 ? 'var(--gold)' : 'var(--expense)';

  drawSparkline('sparkline-balance', transactions, 14);
  drawMainChart();
  renderRecentList();
  renderDonut();
  renderCategoryBars();
  updatePredictionStrip();
}

// ── PREDICTION STRIP (statistical ML-like) ──
function updatePredictionStrip() {
  const strip = document.getElementById('prediction-strip');
  if (!strip) return;

  const predictions = computePredictions();
  if (!predictions) { strip.style.display = 'none'; return; }

  strip.style.display = 'grid';
  document.getElementById('pred-next-expense').textContent = fmtK(predictions.nextMonthExpense);
  document.getElementById('pred-savings').textContent = fmtK(predictions.projectedSavings);
  document.getElementById('pred-risk-cat').textContent = predictions.riskCategory;
  document.getElementById('pred-goal-progress').textContent = predictions.savingsGoalPct + '%';
}

// ── COMPUTE AI PREDICTIONS (statistical) ──
function computePredictions() {
  const expenseTxs = transactions.filter(t => t.type === 'expense');
  if (expenseTxs.length < 3) return null;

  // Group by month
  const byMonth = {};
  expenseTxs.forEach(t => {
    const m = t.date.slice(0, 7);
    byMonth[m] = (byMonth[m] || 0) + t.amount;
  });

  const months = Object.keys(byMonth).sort();
  const values = months.map(m => byMonth[m]);

  // Simple weighted moving average (recent months weighted more)
  const n = values.length;
  let weightedSum = 0, weightTotal = 0;
  values.forEach((v, i) => {
    const w = i + 1;
    weightedSum += v * w;
    weightTotal += w;
  });
  const nextMonthExpense = Math.round(weightedSum / weightTotal);

  // Linear trend for projecting savings
  const incomeTxs = transactions.filter(t => t.type === 'income');
  const totalIncome = incomeTxs.reduce((s, t) => s + t.amount, 0);
  const monthCount = Math.max(months.length, 1);
  const avgMonthlyIncome = totalIncome / monthCount;
  const projectedSavings = Math.round(avgMonthlyIncome - nextMonthExpense);

  // Risk category: highest growing category
  const catGrowth = {};
  CATEGORIES.expense.forEach(c => {
    const recent = expenseTxs.filter(t => t.cat === c.id && t.date >= months[Math.max(0, months.length - 2)]);
    const older  = expenseTxs.filter(t => t.cat === c.id && t.date < months[Math.max(0, months.length - 2)]);
    const recentAmt = recent.reduce((s, t) => s + t.amount, 0);
    const olderAmt  = older.reduce((s, t) => s + t.amount, 0) / Math.max(months.length - 1, 1);
    catGrowth[c.id] = olderAmt > 0 ? (recentAmt - olderAmt) / olderAmt : 0;
  });
  const riskId = Object.entries(catGrowth).sort((a, b) => b[1] - a[1])[0]?.[0] || 'food';
  const riskCategory = catMeta(riskId).label;

  // Savings goal (benchmark: 20% of income)
  const currentMonthIncome = transactions.filter(t => t.type === 'income' && t.date.startsWith(today().slice(0, 7))).reduce((s, t) => s + t.amount, 0);
  const currentMonthExpense = transactions.filter(t => t.type === 'expense' && t.date.startsWith(today().slice(0, 7))).reduce((s, t) => s + t.amount, 0);
  const actualSavings = currentMonthIncome - currentMonthExpense;
  const goalSavings = currentMonthIncome * 0.2;
  const savingsGoalPct = goalSavings > 0 ? Math.min(Math.round((actualSavings / goalSavings) * 100), 999) : 0;

  return { nextMonthExpense, projectedSavings, riskCategory, savingsGoalPct };
}

// ── SPARKLINE ──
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

// ── MAIN BAR CHART ──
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
  const barW = (w - padL - padR) / (days * 2 + days - 1);

  ctx.clearRect(0, 0, w, h);

  // Grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padT + (chartH / 4) * i;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
  }

  const slotW = (w - padL - padR) / days;
  for (let i = 0; i < days; i++) {
    const x = padL + i * slotW;
    // Income bar
    const ih = (incomes[i] / maxVal) * chartH;
    ctx.fillStyle = 'rgba(34,211,165,0.7)';
    ctx.beginPath(); ctx.roundRect(x + 1, padT + chartH - ih, slotW * 0.45, ih, 2); ctx.fill();
    // Expense bar
    const eh = (expenses[i] / maxVal) * chartH;
    ctx.fillStyle = 'rgba(255,92,124,0.7)';
    ctx.beginPath(); ctx.roundRect(x + slotW * 0.5, padT + chartH - eh, slotW * 0.45, eh, 2); ctx.fill();
    // Label
    if (labels[i]) {
      ctx.fillStyle = 'rgba(152,150,170,0.7)';
      ctx.font = '9px Syne, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], x + slotW / 2, h - 6);
    }
  }
}

// ── RECENT LIST ──
function renderRecentList() {
  const el = document.getElementById('recent-list');
  if (!el) return;
  const recent = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8);
  if (!recent.length) { el.innerHTML = '<div class="empty-mini">No transactions yet</div>'; return; }
  el.innerHTML = recent.map(t => {
    const c = catMeta(t.cat);
    return `<div class="tx-mini-item">
      <div class="tx-mini-icon ${t.type}">${c.label.split(' ')[0]}</div>
      <div style="flex:1;min-width:0">
        <div class="tx-mini-desc">${t.desc}</div>
        <div class="tx-mini-meta">${dateStr(t.date)}</div>
      </div>
      <div class="tx-mini-amt ${t.type}">${t.type === 'income' ? '+' : '-'}${fmtK(t.amount)}</div>
    </div>`;
  }).join('');
}

// ── DONUT CHART ──
function renderDonut() {
  const canvas = document.getElementById('donut-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const month = today().slice(0, 7);
  const expTx = transactions.filter(t => t.type === 'expense' && t.date.startsWith(month));
  const catTotals = {};
  expTx.forEach(t => { catTotals[t.cat] = (catTotals[t.cat] || 0) + t.amount; });
  const entries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]).slice(0, 7);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  document.getElementById('donut-total').textContent = fmtK(total);

  const size = 200, cx = size / 2, cy = size / 2, r = 72, innerR = 48;
  ctx.clearRect(0, 0, size, size);
  if (!entries.length) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'var(--bg)';
    ctx.beginPath(); ctx.arc(cx, cy, innerR, 0, Math.PI * 2); ctx.fill();
    return;
  }

  let startAngle = -Math.PI / 2;
  entries.forEach(([id, val]) => {
    const angle = (val / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startAngle, startAngle + angle);
    ctx.closePath();
    ctx.fillStyle = catMeta(id).color;
    ctx.fill();
    startAngle += angle;
  });

  // Inner hole
  ctx.beginPath(); ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.fillStyle = isDark ? '#0f0f1a' : '#e8e5f5'; ctx.fill();

  const legend = document.getElementById('donut-legend');
  if (legend) {
    legend.innerHTML = entries.map(([id, val]) => {
      const c = catMeta(id);
      return `<div class="donut-legend-item"><span class="donut-legend-dot" style="background:${c.color}"></span>${c.label.split(' ').slice(1).join(' ')} · ${Math.round(val / total * 100)}%</div>`;
    }).join('');
  }
}

// ── CATEGORY BARS ──
function renderCategoryBars() {
  const el = document.getElementById('cat-bars');
  if (!el) return;
  const month = today().slice(0, 7);
  const expTx = transactions.filter(t => t.type === 'expense' && t.date.startsWith(month));
  const catTotals = {};
  expTx.forEach(t => { catTotals[t.cat] = (catTotals[t.cat] || 0) + t.amount; });
  const entries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (!entries.length) { el.innerHTML = '<div class="empty-mini">No expense data yet</div>'; return; }
  const maxVal = entries[0][1];
  el.innerHTML = entries.map(([id, val]) => {
    const c = catMeta(id);
    const pct = Math.round((val / maxVal) * 100);
    return `<div class="cat-bar-item">
      <div class="cat-bar-header">
        <div class="cat-bar-name">${c.label}</div>
        <div class="cat-bar-amt" style="color:${c.color}">${fmtK(val)}</div>
      </div>
      <div class="cat-bar-track"><div class="cat-bar-fill" style="width:${pct}%;background:${c.color}"></div></div>
    </div>`;
  }).join('');
}

// ── RENDER TRANSACTIONS ──
function renderTransactions() {
  const search  = (document.getElementById('tx-search')?.value || '').toLowerCase();
  const type    = document.getElementById('filter-type')?.value || 'all';
  const cat     = document.getElementById('filter-cat')?.value || 'all';
  const period  = document.getElementById('filter-period')?.value || 'all';
  const el      = document.getElementById('tx-full-list');
  const countEl = document.getElementById('tx-count');
  if (!el) return;

  let filtered = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date) || b.id - a.id);
  if (type !== 'all')    filtered = filtered.filter(t => t.type === type);
  if (cat !== 'all')     filtered = filtered.filter(t => t.cat === cat);
  filtered = filterByPeriod(filtered, period);
  if (search) filtered = filtered.filter(t =>
    t.desc.toLowerCase().includes(search) ||
    (t.note || '').toLowerCase().includes(search) ||
    (t.tags || []).some(tag => tag.toLowerCase().includes(search)) ||
    catMeta(t.cat).label.toLowerCase().includes(search)
  );

  if (countEl) countEl.textContent = filtered.length + ' records';
  if (!filtered.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">◈</div><p>No transactions found.</p><span>Try adjusting your filters.</span></div>`;
    return;
  }

  const groups = {};
  filtered.forEach(t => { (groups[t.date] = groups[t.date] || []).push(t); });

  el.innerHTML = Object.entries(groups).map(([date, txs]) => {
    const dayTotal = txs.reduce((s, t) => s + (t.type === 'expense' ? -t.amount : t.amount), 0);
    return `<div class="date-group-header">
      <span>${dateStr(date)}</span>
      <span style="color:${dayTotal >= 0 ? 'var(--income)' : 'var(--expense)'}">${dayTotal >= 0 ? '+' : ''}${fmtK(dayTotal)}</span>
    </div>` + txs.map(t => {
      const c = catMeta(t.cat);
      const tags = (t.tags || []).map(tag => `<span class="tag-chip">#${tag}</span>`).join('');
      return `<div class="tx-row">
        <div class="tx-icon-wrap ${t.type}">${c.label.split(' ')[0]}</div>
        <div class="tx-info">
          <div class="tx-name">${t.desc}</div>
          <div class="tx-meta-row">
            <span class="tx-meta-tag">${c.label.split(' ').slice(1).join(' ')}</span>
            ${t.method ? `<span class="tx-meta-tag">${t.method}</span>` : ''}
            ${t.note ? `<span class="tx-meta-tag" title="${t.note}">📝</span>` : ''}
            ${tags}
          </div>
        </div>
        <div class="tx-amt-col">
          <div class="tx-amount-val ${t.type}">${t.type === 'income' ? '+' : '-'}${fmt(t.amount)}</div>
          <div class="tx-method-tag">${t.method || ''}</div>
        </div>
        <button class="tx-delete-btn" onclick="deleteTransaction(${t.id})" title="Delete">✕</button>
      </div>`;
    }).join('');
  }).join('');
}

// ── RENDER ANALYTICS ──
function renderAnalytics() {
  const year = document.getElementById('trend-year')?.value || new Date().getFullYear().toString();
  drawTrendChart(year);
  drawCompareChart();
  drawDOWChart();
  renderSummary();
}

function drawTrendChart(year) {
  const canvas = document.getElementById('trend-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.parentElement.offsetWidth || 500;

  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`);
  const labels = months.map(m => new Date(m + '-01').toLocaleDateString('en-IN', { month: 'short' }));
  const incomes  = months.map(m => transactions.filter(t => t.type === 'income'  && t.date.startsWith(m)).reduce((s, t) => s + t.amount, 0));
  const expenses = months.map(m => transactions.filter(t => t.type === 'expense' && t.date.startsWith(m)).reduce((s, t) => s + t.amount, 0));

  const maxVal = Math.max(...incomes, ...expenses, 1);
  const w = canvas.width, h = canvas.height;
  const padL = 40, padR = 20, padT = 20, padB = 30;
  const chartW = w - padL - padR, chartH = h - padT - padB;

  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padT + (chartH / 4) * i;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    ctx.fillStyle = 'rgba(152,150,170,0.6)'; ctx.font = '9px JetBrains Mono,monospace';
    ctx.textAlign = 'right';
    ctx.fillText(fmtK(maxVal - (maxVal / 4) * i), padL - 4, y + 3);
  }

  const drawLine = (data, color) => {
    ctx.beginPath();
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    data.forEach((v, i) => {
      const x = padL + (i / 11) * chartW;
      const y = padT + chartH - (v / maxVal) * chartH;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();
    data.forEach((v, i) => {
      const x = padL + (i / 11) * chartW;
      const y = padT + chartH - (v / maxVal) * chartH;
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = color; ctx.fill();
    });
  };

  drawLine(incomes,  'rgba(34,211,165,0.85)');
  drawLine(expenses, 'rgba(255,92,124,0.85)');

  labels.forEach((label, i) => {
    const x = padL + (i / 11) * chartW;
    ctx.fillStyle = 'rgba(152,150,170,0.7)'; ctx.font = '9px Syne,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x, h - 8);
  });
}

function drawCompareChart() {
  const canvas = document.getElementById('compare-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.parentElement.offsetWidth || 500;

  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now); d.setMonth(d.getMonth() - (5 - i));
    return d.toISOString().slice(0, 7);
  });
  const labels   = months.map(m => new Date(m + '-01').toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }));
  const incomes  = months.map(m => transactions.filter(t => t.type === 'income'  && t.date.startsWith(m)).reduce((s, t) => s + t.amount, 0));
  const expenses = months.map(m => transactions.filter(t => t.type === 'expense' && t.date.startsWith(m)).reduce((s, t) => s + t.amount, 0));

  const maxVal = Math.max(...incomes, ...expenses, 1);
  const w = canvas.width, h = canvas.height;
  const padL = 40, padR = 20, padT = 20, padB = 30;
  const chartW = w - padL - padR, chartH = h - padT - padB;
  const slotW = chartW / months.length;

  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padT + (chartH / 4) * i;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    ctx.fillStyle = 'rgba(152,150,170,0.6)'; ctx.font = '9px JetBrains Mono,monospace'; ctx.textAlign = 'right';
    ctx.fillText(fmtK(maxVal - (maxVal / 4) * i), padL - 4, y + 3);
  }

  months.forEach((_, i) => {
    const x = padL + i * slotW;
    const bw = slotW * 0.38;
    const ih = (incomes[i] / maxVal) * chartH;
    const eh = (expenses[i] / maxVal) * chartH;
    ctx.fillStyle = 'rgba(34,211,165,0.75)';
    ctx.beginPath(); ctx.roundRect(x + 2, padT + chartH - ih, bw, ih, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,92,124,0.75)';
    ctx.beginPath(); ctx.roundRect(x + slotW * 0.5 - 1, padT + chartH - eh, bw, eh, 3); ctx.fill();
    ctx.fillStyle = 'rgba(152,150,170,0.7)'; ctx.font = '8px Syne,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(labels[i], x + slotW / 2, h - 8);
  });
}

function drawDOWChart() {
  const canvas = document.getElementById('dow-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.parentElement.offsetWidth || 500;

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const totals = Array(7).fill(0);
  transactions.filter(t => t.type === 'expense').forEach(t => {
    const d = new Date(t.date + 'T00:00:00').getDay();
    totals[d] += t.amount;
  });

  const maxVal = Math.max(...totals, 1);
  const w = canvas.width, h = canvas.height;
  const padL = 10, padR = 10, padT = 10, padB = 28;
  const chartH = h - padT - padB;
  const slotW = (w - padL - padR) / 7;

  ctx.clearRect(0, 0, w, h);
  totals.forEach((val, i) => {
    const x = padL + i * slotW;
    const bh = (val / maxVal) * chartH;
    const alpha = 0.4 + (val / maxVal) * 0.5;
    ctx.fillStyle = `rgba(167,139,250,${alpha})`;
    ctx.beginPath(); ctx.roundRect(x + 4, padT + chartH - bh, slotW - 8, bh, 3); ctx.fill();
    ctx.fillStyle = 'rgba(152,150,170,0.8)'; ctx.font = '10px Syne,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(days[i], x + slotW / 2, h - 8);
  });
}

function renderSummary() {
  const el = document.getElementById('summary-grid');
  if (!el) return;
  const totalInc = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExp = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const months = [...new Set(transactions.map(t => t.date.slice(0, 7)))].length || 1;
  const avgMonthlyExp = totalExp / months;
  const biggestExp = transactions.filter(t => t.type === 'expense').sort((a, b) => b.amount - a.amount)[0];
  const biggestInc = transactions.filter(t => t.type === 'income').sort((a, b) => b.amount - a.amount)[0];

  el.innerHTML = [
    ['Total Income',    fmt(totalInc),    transactions.filter(t => t.type === 'income').length + ' income records'],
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

// ── BUDGETS ──
async function saveBudget() {
  const cat = document.getElementById('budget-cat').value;
  const amt = parseFloat(document.getElementById('budget-amount').value);
  if (!cat || !amt || amt <= 0) return shake('budget-amount');
  budgets[cat] = amt;
  await save();
  document.getElementById('budget-amount').value = '';
  renderBudgets();
  toast(`Budget set for ${catMeta(cat).label}`, 'success');
}

async function deleteBudget(cat) {
  delete budgets[cat];
  await save();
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

// ── RECURRING ──
async function addRecurring() {
  const desc = document.getElementById('r-desc').value.trim();
  const amt  = parseFloat(document.getElementById('r-amount').value);
  const type = document.getElementById('r-type').value;
  const freq = document.getElementById('r-freq').value;
  const cat  = document.getElementById('r-category').value || 'other';
  const date = document.getElementById('r-date').value;
  if (!desc) return shake('r-desc');
  if (!amt || amt <= 0) return shake('r-amount');
  if (!date) return shake('r-date');
  recurring.push({ id: Date.now(), desc, amt, type, freq, cat, nextDate: date });
  await save();
  renderRecurring();
  ['r-desc', 'r-amount', 'r-date'].forEach(id => document.getElementById(id).value = '');
  toast(`Recurring added: ${desc}`, 'success');
}

async function deleteRecurring(id) {
  recurring = recurring.filter(r => r.id !== id);
  await save();
  renderRecurring();
}

async function applyDueRecurring() {
  const t = today();
  let count = 0;
  for (const r of recurring) {
    if (r.nextDate <= t) {
      const tx = { id: Date.now() + Math.random(), type: r.type, desc: r.desc + ' (recurring)', amount: r.amt, date: t, cat: r.cat, method: '🔁 Auto', note: `${r.freq} recurring`, tags: ['recurring'] };
      await saveTx(tx);
      const d = new Date(r.nextDate + 'T00:00:00');
      if (r.freq === 'daily')   d.setDate(d.getDate() + 1);
      if (r.freq === 'weekly')  d.setDate(d.getDate() + 7);
      if (r.freq === 'monthly') d.setMonth(d.getMonth() + 1);
      if (r.freq === 'yearly')  d.setFullYear(d.getFullYear() + 1);
      r.nextDate = d.toISOString().split('T')[0];
      count++;
    }
  }
  await save();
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

// ── EXPORT CSV ──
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

// ══════════════════════════════════════════
//  AI ADVISOR VIEW
// ══════════════════════════════════════════

function renderAIView() {
  runPredictions();
}

// Build a data summary string to pass to Claude as context
function buildFinancialContext() {
  const month = today().slice(0, 7);
  const monthTx = transactions.filter(t => t.date.startsWith(month));
  const monthIncome = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const monthExpense = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const catBreakdown = {};
  transactions.filter(t => t.type === 'expense' && t.date.startsWith(month)).forEach(t => {
    catBreakdown[catMeta(t.cat).label] = (catBreakdown[catMeta(t.cat).label] || 0) + t.amount;
  });

  const allTimeIncome  = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const allTimeExpense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const budgetStatus = Object.entries(budgets).map(([cat, limit]) => {
    const spent = transactions.filter(t => t.type === 'expense' && t.cat === cat && t.date.startsWith(month)).reduce((s, t) => s + t.amount, 0);
    return `${catMeta(cat).label}: spent ₹${spent.toFixed(0)} of ₹${limit} limit (${((spent/limit)*100).toFixed(0)}%)`;
  }).join('\n');

  const predictions = computePredictions();

  return `USER'S FINANCIAL DATA (Indian Rupees):
Current Month (${month}):
- Income: ₹${monthIncome.toFixed(0)}
- Expenses: ₹${monthExpense.toFixed(0)}
- Net Savings: ₹${(monthIncome - monthExpense).toFixed(0)}
- Savings Rate: ${monthIncome > 0 ? ((monthIncome - monthExpense) / monthIncome * 100).toFixed(1) : 0}%

This Month Category Breakdown:
${Object.entries(catBreakdown).map(([cat, amt]) => `- ${cat}: ₹${amt.toFixed(0)}`).join('\n')}

All-Time:
- Total Income: ₹${allTimeIncome.toFixed(0)}
- Total Expenses: ₹${allTimeExpense.toFixed(0)}
- Net Worth: ₹${(allTimeIncome - allTimeExpense).toFixed(0)}
- Total Transactions: ${transactions.length}

Budget Status This Month:
${budgetStatus || 'No budgets set'}

AI Predictions:
${predictions ? `- Predicted next month expense: ₹${predictions.nextMonthExpense}
- Projected savings: ₹${predictions.projectedSavings}
- At-risk category: ${predictions.riskCategory}
- Savings goal progress (vs 20% benchmark): ${predictions.savingsGoalPct}%` : 'Insufficient data for predictions'}

Recurring Payments: ${recurring.length} items totaling ₹${recurring.filter(r => r.type === 'expense').reduce((s, r) => s + r.amt, 0).toFixed(0)}/month in expenses`;
}

// ── STATISTICAL PREDICTIONS PANEL ──
function runPredictions() {
  const el = document.getElementById('predictions-grid');
  if (!el) return;

  const predictions = computePredictions();
  if (!predictions) {
    el.innerHTML = '<div class="pred-loading">Add more transactions to unlock AI predictions (minimum 3 required)</div>';
    return;
  }

  const month = today().slice(0, 7);
  const monthIncome = transactions.filter(t => t.type === 'income' && t.date.startsWith(month)).reduce((s, t) => s + t.amount, 0);
  const monthExpense = transactions.filter(t => t.type === 'expense' && t.date.startsWith(month)).reduce((s, t) => s + t.amount, 0);

  const totalExp = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const months = [...new Set(transactions.map(t => t.date.slice(0, 7)))].length || 1;
  const avgMonthly = totalExp / months;
  const variance = Math.sqrt(
    transactions.filter(t => t.type === 'expense')
      .reduce((s, t) => s + Math.pow(t.amount - avgMonthly, 2), 0) / Math.max(transactions.filter(t => t.type === 'expense').length, 1)
  );

  const items = [
    { label: '🔮 Predicted Next Month Expense', value: fmtK(predictions.nextMonthExpense), sub: 'Weighted moving average model' },
    { label: '📈 Projected Monthly Savings', value: fmtK(Math.max(0, predictions.projectedSavings)), sub: predictions.projectedSavings > 0 ? '✅ Positive outlook' : '⚠️ Review spending' },
    { label: '⚠️ Highest Risk Category', value: predictions.riskCategory, sub: 'Fastest growing spend category' },
    { label: '🎯 Savings Goal (20% target)', value: predictions.savingsGoalPct + '%', sub: predictions.savingsGoalPct >= 100 ? '🎉 Target achieved!' : 'Of ₹20K benchmark' },
    { label: '📊 Avg Monthly Spending', value: fmtK(avgMonthly), sub: `Based on ${months} month${months !== 1 ? 's' : ''} of data` },
    { label: '📉 Spending Volatility', value: fmtK(variance), sub: 'Lower is more consistent' },
  ];

  el.innerHTML = items.map(item => `
    <div class="pred-stat-card">
      <div class="pred-stat-label">${item.label}</div>
      <div class="pred-stat-value">${item.value}</div>
      <div class="pred-stat-sub">${item.sub}</div>
    </div>`).join('');
}

// ══════════════════════════════════════════
//  BUILT-IN AI ENGINE — No API needed!
//  100% offline, powered by your real data
// ══════════════════════════════════════════

// ── CORE DATA HELPERS FOR AI ──
function getMonthData(monthStr) {
  const m = monthStr || today().slice(0, 7);
  const txs = transactions.filter(t => t.date.startsWith(m));
  const income  = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const savings = income - expense;
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;
  return { txs, income, expense, savings, savingsRate };
}

function getCatSpend(monthStr) {
  const m = monthStr || today().slice(0, 7);
  const result = {};
  transactions.filter(t => t.type === 'expense' && t.date.startsWith(m)).forEach(t => {
    result[t.cat] = (result[t.cat] || 0) + t.amount;
  });
  return result;
}

function getTopCat(monthStr) {
  const cats = getCatSpend(monthStr);
  return Object.entries(cats).sort((a, b) => b[1] - a[1]);
}

function getAllMonths() {
  return [...new Set(transactions.map(t => t.date.slice(0, 7)))].sort();
}

function getAvgMonthlyExpense() {
  const months = getAllMonths();
  if (!months.length) return 0;
  const total = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return total / months.length;
}

function getDOWSpend() {
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const totals = Array(7).fill(0);
  const counts = Array(7).fill(0);
  transactions.filter(t => t.type === 'expense').forEach(t => {
    const d = new Date(t.date + 'T00:00:00').getDay();
    totals[d] += t.amount;
    counts[d]++;
  });
  return days.map((name, i) => ({ name, total: totals[i], avg: counts[i] ? totals[i] / counts[i] : 0 }));
}

// ── BUILT-IN AI RECOMMENDATIONS ──
function getAIRecommendations() {
  const el = document.getElementById('ai-recs-list');
  if (!el) return;
  el.innerHTML = '<div class="pred-loading">✦ Analyzing your spending patterns…</div>';

  setTimeout(() => {
    const recs = generateRecommendations();
    el.innerHTML = recs.map((r, i) => `
      <div class="ai-rec-item" style="animation-delay:${i * 0.08}s">
        <div class="ai-rec-icon">${r.icon}</div>
        <div style="flex:1">
          <div class="ai-rec-title">${r.title}</div>
          <div class="ai-rec-desc">${r.description}</div>
          <span class="ai-rec-impact">${r.impact}</span>
        </div>
      </div>`).join('');
  }, 600);
}

function generateRecommendations() {
  const month   = today().slice(0, 7);
  const md      = getMonthData(month);
  const catSpend = getCatSpend(month);
  const topCats  = getTopCat(month);
  const avgExp   = getAvgMonthlyExpense();
  const preds    = computePredictions();
  const recs     = [];

  // 1. Savings rate recommendation
  if (md.savingsRate < 10) {
    recs.push({
      icon: '🚨', title: 'Critical: Boost Your Savings Rate',
      description: `Your savings rate is only ${md.savingsRate.toFixed(1)}% this month — well below the recommended 20%. You saved ${fmt(md.savings)} from ${fmt(md.income)} income. Try the 50-30-20 rule: 50% needs, 30% wants, 20% savings. Start by cutting ${fmt(md.expense * 0.1)} from your top spending categories.`,
      impact: `Potential monthly saving: ${fmt(md.income * 0.2 - md.savings)}`
    });
  } else if (md.savingsRate < 20) {
    recs.push({
      icon: '💡', title: 'Improve Savings Rate to 20%',
      description: `Your savings rate is ${md.savingsRate.toFixed(1)}% — good progress but you can do better! You need to save ${fmt(md.income * 0.2)} to hit the 20% benchmark. Try automating a SIP of ${fmt(md.income * 0.05)} on salary day so you save before you spend.`,
      impact: `Gap to 20% target: ${fmt(md.income * 0.2 - md.savings)}`
    });
  } else {
    recs.push({
      icon: '🎉', title: 'Excellent Savings Rate — Invest the Surplus',
      description: `You're saving ${md.savingsRate.toFixed(1)}% this month — above the 20% benchmark! You have ${fmt(md.savings)} in surplus. Consider putting this in a Nifty 50 index fund SIP or increase your PPF contribution to maximize tax savings under 80C.`,
      impact: `Investable surplus: ${fmt(md.savings)}`
    });
  }

  // 2. Top spending category advice
  if (topCats.length > 0) {
    const [topCatId, topAmt] = topCats[0];
    const topLabel = catMeta(topCatId).label;
    const budget = budgets[topCatId];
    const budgetMsg = budget ? ` Your budget is ${fmt(budget)} and you've used ${Math.round(topAmt/budget*100)}%.` : ' Consider setting a budget for this category.';
    const tips = {
      food: `Try meal prepping on Sundays to cut Zomato/Swiggy orders by 50%. Cook at home 5 days a week and allow eating out only on weekends.`,
      shopping: `Use a 48-hour rule — wait 2 days before any purchase over ₹1,000. Unsubscribe from sale emails and delete saved card details from shopping apps.`,
      transport: `Combine trips and use metro/bus for daily commute. Carpooling or a monthly pass can cut fuel costs significantly.`,
      entertain: `Audit your subscriptions — you may be paying for services you rarely use. Share family plans where possible.`,
      health: `Preventive care is cheaper than treatment. Ensure you have health insurance to avoid large out-of-pocket expenses.`,
      utilities: `Check for appliances left on standby. Switch to LED bulbs and set AC to 24°C to reduce electricity bills by 20-30%.`,
    };
    recs.push({
      icon: '📊', title: `Reduce Top Spend: ${topLabel}`,
      description: `${topLabel} is your biggest expense at ${fmt(topAmt)} this month.${budgetMsg} ${tips[topCatId] || 'Track this category weekly and set a strict monthly cap.'}`,
      impact: `Potential saving: ${fmt(topAmt * 0.2)} if reduced by 20%`
    });
  }

  // 3. Budget alerts
  const overBudget = Object.entries(budgets).filter(([cat, limit]) => {
    const spent = catSpend[cat] || 0;
    return spent > limit * 0.8;
  });
  if (overBudget.length > 0) {
    const [cat, limit] = overBudget[0];
    const spent = catSpend[cat] || 0;
    recs.push({
      icon: '⚠️', title: `Budget Alert: ${catMeta(cat).label}`,
      description: `You've spent ${fmt(spent)} out of your ${fmt(limit)} budget for ${catMeta(cat).label} — that's ${Math.round(spent/limit*100)}% used${spent > limit ? ' (EXCEEDED!)' : ''}. Pause all non-essential spending in this category for the rest of the month.`,
      impact: `Overspend risk: ${fmt(Math.max(0, spent - limit))}`
    });
  }

  // 4. Investment recommendation
  const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const netWorth = totalIncome - totalExpense;
  const sipAmount = Math.round(md.income * 0.1 / 500) * 500;
  recs.push({
    icon: '📈', title: 'Start or Increase Your SIP',
    description: `Based on your monthly income of ${fmt(md.income)}, you can comfortably invest ${fmt(sipAmount)}/month in a Nifty 50 index fund SIP. At 12% annual returns, this grows to ${fmt(sipAmount * 12 * 10 * 1.12)} in 10 years. Use apps like Zerodha Coin or Groww to start in 5 minutes.`,
    impact: `Recommended SIP: ${fmt(sipAmount)}/month`
  });

  // 5. Recurring subscriptions audit
  const subSpend = catSpend['subs'] || 0;
  const recurringExpenses = recurring.filter(r => r.type === 'expense');
  if (subSpend > 500 || recurringExpenses.length > 2) {
    recs.push({
      icon: '📱', title: 'Audit Your Subscriptions',
      description: `You're spending ${fmt(subSpend)} on subscriptions this month with ${recurringExpenses.length} recurring payments. Review each one — cancel anything you haven't used in 30 days. Share Netflix/Spotify family plans to cut costs by 50-75%.`,
      impact: `Potential saving: ${fmt(subSpend * 0.4)}/month`
    });
  } else {
    // 5b. Emergency fund advice
    const months3Expense = avgExp * 3;
    recs.push({
      icon: '🏦', title: 'Build a 3-Month Emergency Fund',
      description: `Based on your average monthly expense of ${fmt(avgExp)}, you need ${fmt(months3Expense)} as an emergency fund. Keep this in a high-interest savings account or liquid mutual fund. This protects you from sudden job loss or medical emergencies.`,
      impact: `Target emergency fund: ${fmt(months3Expense)}`
    });
  }

  return recs.slice(0, 5);
}

// ── BUILT-IN AI CHAT ENGINE ──
function aiQuickAction(type) {
  const questions = {
    predict:  'predict my expenses for next month',
    save:     'how can I save more money this month?',
    budget:   'analyze my budget and suggest improvements',
    habits:   'what are my spending habits and patterns?',
    invest:   'what investment options should I consider?',
    risk:     'do a risk assessment of my finances'
  };
  const input = document.getElementById('ai-chat-input');
  if (input) input.value = questions[type];
  sendAIMessage(questions[type]);
}

const chatHistory = [];

function sendAIMessage(overrideMsg) {
  const inputEl  = document.getElementById('ai-chat-input');
  const sendBtn  = document.getElementById('ai-send-btn');
  const messages = document.getElementById('ai-chat-messages');
  const statusDot = document.getElementById('ai-status-dot');

  const userMsg = overrideMsg || (inputEl ? inputEl.value.trim() : '');
  if (!userMsg) return;

  if (!overrideMsg && inputEl) inputEl.value = '';
  appendChatMessage('user', userMsg);
  chatHistory.push({ role: 'user', content: userMsg });

  // Show typing indicator
  const typingId = 'typing-' + Date.now();
  messages.insertAdjacentHTML('beforeend', `
    <div class="ai-msg ai-msg-assistant" id="${typingId}">
      <div class="ai-msg-avatar">✦</div>
      <div class="ai-msg-bubble"><div class="ai-typing">
        <div class="ai-typing-dot"></div>
        <div class="ai-typing-dot"></div>
        <div class="ai-typing-dot"></div>
      </div></div>
    </div>`);
  messages.scrollTop = messages.scrollHeight;
  if (sendBtn)   sendBtn.disabled = true;
  if (statusDot) statusDot.classList.add('loading');

  // Simulate thinking delay then respond
  setTimeout(() => {
    document.getElementById(typingId)?.remove();
    const response = generateAIResponse(userMsg);
    chatHistory.push({ role: 'assistant', content: response });
    appendChatMessage('assistant', response);
    if (chatHistory.length > 40) chatHistory.splice(0, 2);
    if (sendBtn)   sendBtn.disabled = false;
    if (statusDot) statusDot.classList.remove('loading');
  }, 800);
}

// ── THE BRAIN: pattern matching + real data responses ──
function generateAIResponse(msg) {
  const q    = msg.toLowerCase();
  const month = today().slice(0, 7);
  const md   = getMonthData(month);
  const cats = getCatSpend(month);
  const top  = getTopCat(month);
  const preds = computePredictions();
  const allMonths = getAllMonths();

  // ── SPENDING QUERIES ──
  if (q.match(/how much.*(spend|spent).*(food|eat|dining|zomato|swiggy)/)) {
    const amt = cats['food'] || 0;
    return `🍔 You've spent **${fmt(amt)}** on Food & Dining this month. ${budgets['food'] ? `Your budget is **${fmt(budgets['food'])}** — you've used **${Math.round(amt/budgets['food']*100)}%**.` : 'You haven\'t set a food budget yet — I recommend **₹10,000–15,000/month**.'} ${amt > 8000 ? 'This is quite high — try cooking at home more and limiting Zomato/Swiggy to weekends.' : 'Good control on food spending!'}`;
  }

  if (q.match(/how much.*(spend|spent).*(transport|travel|cab|uber|ola|petrol)/)) {
    const amt = cats['transport'] || 0;
    return `🚗 You've spent **${fmt(amt)}** on Transport this month. ${amt > 3000 ? `Consider a metro monthly pass or carpooling to reduce this. Petrol costs can be cut by planning trips efficiently.` : 'Your transport spending looks reasonable!'}`;
  }

  if (q.match(/how much.*(spend|spent).*(shop|amazon|flipkart|myntra)/)) {
    const amt = cats['shopping'] || 0;
    return `🛍️ You've spent **${fmt(amt)}** on Shopping this month. ${amt > 5000 ? 'This is a significant amount — try the 48-hour rule before any purchase over ₹1,000 to avoid impulse buying.' : 'Shopping spend is under control!'}`;
  }

  if (q.match(/how much.*(spend|spent|expense|expenses).*(month|this month|total)/)) {
    return `📊 This month (**${month}**) your total expenses are **${fmt(md.expense)}** across ${transactions.filter(t=>t.type==='expense'&&t.date.startsWith(month)).length} transactions.\n\nTop categories:\n${top.slice(0,4).map(([id,amt])=>`- **${catMeta(id).label}**: ${fmt(amt)}`).join('\n')}\n\n${md.expense > md.income ? '⚠️ You are spending more than you earn this month!' : `You have **${fmt(md.savings)}** left after expenses.`}`;
  }

  if (q.match(/how much.*(earn|income|salary|made)/)) {
    const incTxs = transactions.filter(t=>t.type==='income'&&t.date.startsWith(month));
    return `💼 This month your total income is **${fmt(md.income)}** from ${incTxs.length} source${incTxs.length!==1?'s':''}:\n${incTxs.slice(0,5).map(t=>`- **${t.desc}**: ${fmt(t.amount)}`).join('\n')}\n\nYour savings rate is **${md.savingsRate.toFixed(1)}%** ${md.savingsRate>=20?'✅ — above the 20% benchmark!':'— try to reach 20%.'}`;
  }

  // ── SAVINGS QUERIES ──
  if (q.match(/saving|save more|savings rate|how much.*save/)) {
    const tips = generateRecommendations();
    return `💰 Your current savings this month: **${fmt(md.savings)}** (**${md.savingsRate.toFixed(1)}%** rate).\n\nHere are your top 3 ways to save more:\n- **${tips[0]?.title}**: ${tips[0]?.description.slice(0,100)}...\n- **${tips[1]?.title}**: ${tips[1]?.description.slice(0,100)}...\n- **${tips[2]?.title}**: ${tips[2]?.description.slice(0,100)}...\n\nClick **Generate** in AI Recommendations for the full detailed plan!`;
  }

  // ── PREDICTION QUERIES ──
  if (q.match(/predict|next month|forecast|future/)) {
    if (!preds) return '📊 I need at least 3 months of data to make predictions. Keep adding transactions and check back!';
    return `🔮 Based on your spending history across **${allMonths.length} months**:\n\n- **Predicted next month expense**: ${fmt(preds.nextMonthExpense)}\n- **Projected savings**: ${fmt(Math.max(0, preds.projectedSavings))}\n- **Highest risk category**: ${preds.riskCategory}\n- **Savings goal progress**: ${preds.savingsGoalPct}% of 20% target\n\n${preds.projectedSavings < 0 ? '⚠️ Your expenses are projected to exceed income next month. Cut back on ' + preds.riskCategory + ' now.' : '✅ You are projected to have a positive balance next month!'}`;
  }

  // ── BUDGET QUERIES ──
  if (q.match(/budget|budgets|over budget|budget analysis/)) {
    const budgetEntries = Object.entries(budgets);
    if (!budgetEntries.length) return `📊 You haven't set any budgets yet! Go to the **Budgets** tab and set limits for your top categories.\n\nBased on your spending, I suggest:\n${top.slice(0,4).map(([id,amt])=>`- **${catMeta(id).label}**: ${fmt(Math.round(amt*1.1/500)*500)}/month`).join('\n')}`;
    const over  = budgetEntries.filter(([c,l])=>(cats[c]||0)>l);
    const close = budgetEntries.filter(([c,l])=>(cats[c]||0)>l*0.8&&(cats[c]||0)<=l);
    const ok    = budgetEntries.filter(([c,l])=>(cats[c]||0)<=l*0.8);
    return `📊 **Budget Analysis for ${month}**:\n\n${over.length?'🔴 Over budget:\n'+over.map(([c,l])=>`- **${catMeta(c).label}**: spent ${fmt(cats[c]||0)} of ${fmt(l)} (${Math.round((cats[c]||0)/l*100)}%)`).join('\n'):''}${close.length?'\n\n🟡 Nearly at limit:\n'+close.map(([c,l])=>`- **${catMeta(c).label}**: ${Math.round((cats[c]||0)/l*100)}% used`).join('\n'):''}${ok.length?'\n\n✅ On track:\n'+ok.map(([c,l])=>`- **${catMeta(c).label}**: ${Math.round((cats[c]||0)/l*100)}% used`).join('\n'):''}`;
  }

  // ── HABIT / PATTERN QUERIES ──
  if (q.match(/habit|pattern|trend|day|week|when.*spend/)) {
    const dow = getDOWSpend();
    const maxDay = dow.reduce((a,b)=>a.total>b.total?a:b);
    const minDay = dow.filter(d=>d.total>0).reduce((a,b)=>a.total<b.total?a:b,dow[1]);
    return `🧠 **Your Spending Patterns**:\n\n- **Biggest spending day**: ${maxDay.name} (${fmt(maxDay.total)} total)\n- **Most controlled day**: ${minDay?.name} (${fmt(minDay?.total||0)} total)\n- **This month's top category**: ${top[0]?catMeta(top[0][0]).label+' at '+fmt(top[0][1]):'N/A'}\n- **Total transactions**: ${transactions.length}\n- **Average transaction**: ${fmt(transactions.reduce((s,t)=>s+t.amount,0)/Math.max(transactions.length,1))}\n\n💡 You tend to spend most on **${maxDay.name}s** — try to plan your week to avoid unnecessary purchases on this day.`;
  }

  // ── INVESTMENT QUERIES ──
  if (q.match(/invest|sip|mutual fund|ppf|fd|stock|nifty|elss|tax/)) {
    const sipAmt = Math.round(md.income * 0.1 / 500) * 500;
    const ppfAmt = Math.round(md.income * 0.05 / 500) * 500;
    return `📈 **Investment Recommendations** based on your income of **${fmt(md.income)}/month**:\n\n- **SIP in Nifty 50 Index Fund**: **${fmt(sipAmt)}/month** — low cost, market returns (~12% p.a.)\n- **PPF contribution**: **${fmt(ppfAmt)}/month** — tax-free, 7.1% guaranteed, 80C benefit\n- **Emergency Fund first**: Keep **${fmt(getAvgMonthlyExpense()*3)}** in a liquid fund before investing\n- **ELSS for tax saving**: Invest up to ₹1.5L/year in ELSS for 80C deduction\n\n🏦 Recommended apps: **Zerodha Coin**, **Groww**, or **Paytm Money** to start a SIP in under 5 minutes.`;
  }

  // ── RISK QUERIES ──
  if (q.match(/risk|danger|threat|financial health|assessment/)) {
    const risks = [];
    if (md.savingsRate < 10) risks.push('🔴 **Very low savings rate** (' + md.savingsRate.toFixed(1) + '%) — you are vulnerable to any unexpected expense');
    if (md.savingsRate < 20 && md.savingsRate >= 10) risks.push('🟡 **Below-target savings rate** (' + md.savingsRate.toFixed(1) + '%) — work towards 20%');
    if (!Object.keys(budgets).length) risks.push('🟡 **No budgets set** — without limits, overspending is easy');
    if (Object.entries(budgets).some(([c,l])=>(cats[c]||0)>l)) risks.push('🔴 **Over budget** in one or more categories this month');
    if (recurring.filter(r=>r.type==='expense').length > 4) risks.push('🟡 **High recurring commitments** — ' + recurring.filter(r=>r.type==='expense').length + ' fixed expenses every month');
    if (!risks.length) risks.push('✅ **No major risks detected** — your finances look healthy!');
    return `⚠️ **Financial Risk Assessment**:\n\n${risks.join('\n')}\n\n**Overall health**: ${md.savingsRate >= 20 ? '💚 Good' : md.savingsRate >= 10 ? '🟡 Moderate' : '🔴 Needs attention'}\n\nFocus on building a 3-month emergency fund of **${fmt(getAvgMonthlyExpense()*3)}** as your first priority.`;
  }

  // ── BALANCE / NET WORTH ──
  if (q.match(/balance|net worth|total|overall/)) {
    const totalInc = transactions.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
    const totalExp = transactions.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
    return `💳 **Overall Financial Summary**:\n\n- **Total Income** (all time): ${fmt(totalInc)}\n- **Total Expenses** (all time): ${fmt(totalExp)}\n- **Net Balance**: ${fmt(totalInc-totalExp)}\n- **This month income**: ${fmt(md.income)}\n- **This month expenses**: ${fmt(md.expense)}\n- **This month savings**: ${fmt(md.savings)} (${md.savingsRate.toFixed(1)}%)`;
  }

  // ── BIGGEST EXPENSE ──
  if (q.match(/biggest|largest|most expensive|highest/)) {
    const biggest = [...transactions].filter(t=>t.type==='expense').sort((a,b)=>b.amount-a.amount)[0];
    const biggestMonth = top[0];
    return `💸 **Your Biggest Expenses**:\n\n- **Single largest transaction**: ${biggest ? biggest.desc + ' — ' + fmt(biggest.amount) + ' on ' + dateStr(biggest.date) : 'N/A'}\n- **Biggest category this month**: ${biggestMonth ? catMeta(biggestMonth[0]).label + ' — ' + fmt(biggestMonth[1]) : 'N/A'}\n\n${biggest && biggest.amount > md.income * 0.2 ? '⚠️ This single expense is over 20% of your monthly income — large purchases should be planned carefully.' : ''}`;
  }

  // ── SUBSCRIPTIONS ──
  if (q.match(/subscription|netflix|spotify|ott|streaming/)) {
    const subAmt = cats['subs'] || 0;
    const recSubs = recurring.filter(r=>r.cat==='subs'||r.cat==='entertain');
    return `📱 **Subscription Analysis**:\n\n- **Spent on subscriptions this month**: ${fmt(subAmt)}\n- **Active recurring subscriptions**: ${recSubs.length}\n${recSubs.map(r=>`  - ${r.desc}: ${fmt(r.amt)}/month`).join('\n')}\n\n💡 Tips:\n- Share family plans (Netflix, Spotify, Amazon Prime)\n- Use annual plans instead of monthly (saves 15-20%)\n- Pause subscriptions you use less than 4 times/month`;
  }

  // ── GREETING / GENERAL ──
  if (q.match(/^(hi|hello|hey|namaste|hii|helo)/)) {
    return `👋 Hello! I'm your **SpendSmart AI Advisor** — powered entirely by your own data, no internet needed!\n\nHere's a quick snapshot:\n- 💰 This month savings: **${fmt(md.savings)}** (${md.savingsRate.toFixed(1)}%)\n- 📊 Top expense: **${top[0]?catMeta(top[0][0]).label+' '+fmt(top[0][1]):'N/A'}**\n- 🔮 Predicted next month: **${preds?fmt(preds.nextMonthExpense):'Need more data'}**\n\nAsk me anything about your finances!`;
  }

  if (q.match(/thank|thanks|great|awesome|good/)) {
    return `😊 You're welcome! Remember, small consistent habits lead to big financial wins. Keep tracking every expense — even the small ones add up!\n\n💡 **Tip of the day**: Set up a recurring SIP of just **${fmt(Math.round(md.income*0.05/500)*500)}/month** and forget about it — your future self will thank you!`;
  }

  if (q.match(/help|what can you|what do you|features/)) {
    return `✦ **I can help you with:**\n\n- 💸 "How much did I spend on food this month?"\n- 📊 "Analyze my budget"\n- 🔮 "Predict my expenses next month"\n- 💰 "How can I save more?"\n- 📈 "What should I invest in?"\n- ⚠️ "Do a risk assessment"\n- 🧠 "What are my spending habits?"\n- 💳 "What's my net worth?"\n- 📱 "Audit my subscriptions"\n- 💼 "How much did I earn this month?"\n\nJust type your question naturally!`;
  }

  // ── DEFAULT: smart fallback with context ──
  return `🤔 I didn't quite catch that, but here's your current financial snapshot:\n\n- **This month income**: ${fmt(md.income)}\n- **This month expenses**: ${fmt(md.expense)}\n- **Savings**: ${fmt(md.savings)} (${md.savingsRate.toFixed(1)}%)\n- **Top expense**: ${top[0]?catMeta(top[0][0]).label+' — '+fmt(top[0][1]):'N/A'}\n\nTry asking something like:\n- "How much did I spend on food?"\n- "How can I save more?"\n- "Predict next month expenses"\n- Type **help** to see everything I can do!`;
}

function appendChatMessage(role, text) {
  const messages = document.getElementById('ai-chat-messages');
  if (!messages) return;

  const formatted = (text || '')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/((<li>.*<\/li>\n?)+)/g, '<ul>$1</ul>')
    .replace(/\n{2,}/g, '<br><br>')
    .replace(/\n/g, '<br>');

  const isUser = role === 'user';
  messages.insertAdjacentHTML('beforeend', `
    <div class="ai-msg ${isUser ? 'ai-msg-user' : 'ai-msg-assistant'}">
      <div class="ai-msg-avatar">${isUser ? '👤' : '✦'}</div>
      <div class="ai-msg-bubble">${formatted}</div>
    </div>`);
  messages.scrollTop = messages.scrollHeight;
}

// ── DASHBOARD AI INSIGHT (built-in) ──
function fetchDashboardInsight() {
  const banner = document.getElementById('ai-insight-banner');
  const textEl = document.getElementById('ai-insight-text');
  if (!banner || !textEl || transactions.length < 5) return;

  const month = today().slice(0, 7);
  const md    = getMonthData(month);
  const top   = getTopCat(month);
  const preds = computePredictions();

  const insights = [];

  if (md.savingsRate >= 20)
    insights.push(`🎉 Great job! You're saving ${md.savingsRate.toFixed(1)}% of your income this month — above the 20% benchmark!`);
  else if (md.savingsRate < 5)
    insights.push(`⚠️ Your savings rate is only ${md.savingsRate.toFixed(1)}% — try cutting ${fmt(md.expense * 0.1)} from ${top[0]?catMeta(top[0][0]).label:'expenses'} to improve it.`);
  else
    insights.push(`💡 You've saved ${fmt(md.savings)} this month (${md.savingsRate.toFixed(1)}%). Cut ${catMeta(top[0]?.[0]||'food').label} by 20% to reach your savings goal.`);

  if (top[0] && top[0][1] > md.income * 0.3)
    insights.push(`📊 ${catMeta(top[0][0]).label} is ${Math.round(top[0][1]/md.income*100)}% of your income this month — consider reviewing this spend.`);

  if (preds && preds.nextMonthExpense > md.income)
    insights.push(`🔮 Heads up: next month expenses are predicted at ${fmt(preds.nextMonthExpense)} — plan accordingly.`);

  const insight = insights[Math.floor(Math.random() * insights.length)] || `✦ You have ${transactions.length} transactions tracked. Keep it up!`;

  banner.style.display = 'flex';
  textEl.textContent = insight;
}

// ══════════════════════════════════════════
//  KEYBOARD SHORTCUTS
// ══════════════════════════════════════════
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeQuickAdd();
  if ((e.ctrlKey || e.metaKey) && e.key === 'n') { e.preventDefault(); openQuickAdd(); }
});
document.getElementById('quick-modal').addEventListener('click', e => {
  if (e.target.id === 'quick-modal') closeQuickAdd();
});

// ══════════════════════════════════════════
//  INIT — Open IndexedDB, load data, seed
// ══════════════════════════════════════════
async function init() {
  await openDB();

  // Load transactions
  transactions = await dbGetAll('transactions');
  transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

  // Load meta
  budgets   = await getMeta('budgets',   {});
  recurring = await getMeta('recurring', []);
  const savedTheme = await getMeta('theme', 'dark');
  isDark = savedTheme !== 'light';
  applyTheme();

  // ── SEED SAMPLE DATA if empty ──
  if (transactions.length === 0) {
    toast('Loading sample data…');
    const sampleData = generateSampleData();
    for (const tx of sampleData) {
      await dbPut('transactions', tx);
    }
    transactions = sampleData;

    // Seed sample budgets
    budgets = {
      food: 15000, housing: 20000, transport: 5000,
      shopping: 8000, entertain: 3000, health: 5000
    };

    // Seed sample recurring
    recurring = [
      { id: 9001, desc: 'Netflix', amt: 649, type: 'expense', freq: 'monthly', cat: 'subs', nextDate: today() },
      { id: 9002, desc: 'Spotify Premium', amt: 119, type: 'expense', freq: 'monthly', cat: 'subs', nextDate: today() },
      { id: 9003, desc: 'Jio Fiber Internet', amt: 999, type: 'expense', freq: 'monthly', cat: 'utilities', nextDate: today() },
      { id: 9004, desc: 'Monthly Rent', amt: 18000, type: 'expense', freq: 'monthly', cat: 'housing', nextDate: today() },
      { id: 9005, desc: 'SIP - Mutual Fund', amt: 5000, type: 'expense', freq: 'monthly', cat: 'investment', nextDate: today() },
    ];

    await save();
    toast('Sample data loaded! Explore your dashboard.', 'success');
  }

  // Update DB status
  const dbStatus = document.getElementById('db-status');
  if (dbStatus) dbStatus.title = `IndexedDB · ${transactions.length} transactions`;

  // Init UI
  document.getElementById('f-date').value = today();
  document.getElementById('r-date').value = today();
  populateSelects();
  renderDashboard();

  // Fetch AI insight after slight delay
  setTimeout(fetchDashboardInsight, 1500);
}

init().catch(err => {
  console.error('SpendSmart init error:', err);
  toast('Database error — falling back to memory mode', 'error');
  // Fallback: seed in memory
  transactions = generateSampleData();
  budgets = { food: 15000, housing: 20000, transport: 5000 };
  recurring = [];
  document.getElementById('f-date').value = today();
  document.getElementById('r-date').value = today();
  populateSelects();
  renderDashboard();
});

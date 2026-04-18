# 💰 SpendSmart – Personal Finance Dashboard

> A full-featured personal finance tracker with transactions, budgets, analytics, and recurring payments — built entirely with vanilla HTML, CSS & JavaScript.

---

## 📁 Project Structure

```
SpendSmart/
├── index.html      # App shell — sidebar, all 5 views, modals, KPI cards
├── style.css       # Glassmorphism dark finance design system, light/dark tokens
└── app.js          # All data logic, chart rendering, localStorage persistence
```

---

## ✨ Features

### 🏠 Dashboard
- **KPI Cards** — Net Balance, Monthly Income, Monthly Expenses, Savings Rate with animated ring
- **30-Day Overview Chart** — Side-by-side bar chart of income vs expense (Canvas API)
- **Spending by Category** — Interactive donut chart with center total
- **Top Expense Categories** — Horizontal progress bars by category spend
- **Recent Transactions** — Quick-glance list of latest entries

### ⇄ Transactions
- **Add / Edit / Delete** — Full CRUD with description, amount, date, category, payment method, note, tags
- **Income & Expense Types** — Toggle between income and expense with distinct color coding
- **Search** — Live search across description, category, note, and tags
- **Filters** — Filter by type, category, and time period (today / week / month / year / all time)
- **Sort** — Grouped by date with day-level headers
- **CSV Export** — Download all transactions as a `.csv` file with one click

### 📊 Analytics
- **Monthly Trend Chart** — 12-month line chart filterable by year
- **Income vs Expense Chart** — Side-by-side comparison bar chart
- **Day of Week Spending** — Bar chart showing which days you spend most
- **Financial Summary** — Total income, total expenses, net worth, average monthly expense, biggest single income & expense

### ◉ Budgets
- **Set Monthly Budgets** — Per-category budget limits for any expense category
- **Budget Progress Cards** — Real-time progress bar (safe / warning / danger) with remaining amount and % used
- **Over-Budget Alerts** — Visual warning when a category exceeds its limit

### ↻ Recurring
- **Add Recurring Transactions** — Daily, weekly, monthly, or yearly frequency
- **Due Date Tracking** — Visual indicator when a recurring item is due
- **Apply Due Button** — One-click to post all overdue recurring items as real transactions and advance their next date

### General
- **Quick Add Modal** — Keyboard shortcut `Ctrl/Cmd + N` for fast entry
- **Dark / Light Mode** — Full theme toggle persisted in `localStorage`
- **Ambient Background** — Animated blob gradients for depth (CSS keyframes)
- **Time-Aware Greeting** — Morning / Afternoon / Evening / Night greeting with live clock
- **Mobile Navigation** — Sidebar slides in on mobile via hamburger toggle
- **Toast Notifications** — Success / error / default feedback on every action
- **Shake Validation** — Input fields shake on invalid submission
- **Canvas Polyfill** — `roundRect` polyfill for older browser support

---

## 🚀 Getting Started

### 1. Clone or Download

```bash
git clone https://github.com/your-username/spendsmart.git
cd spendsmart
```

### 2. Open in Browser

No API key, no build step, no dependencies. Just open `index.html`:

```bash
open index.html
# or double-click it in your file explorer
```

> Works entirely offline. All data is stored in your browser's `localStorage`.

---

## 💾 Local Storage Keys

| Key              | Contents                                         |
|------------------|--------------------------------------------------|
| `ss_tx`          | Array of all transaction objects                 |
| `ss_budgets`     | Object of `{ categoryId: limitAmount }`          |
| `ss_recurring`   | Array of recurring transaction objects           |
| `ss_theme`       | Theme preference (`"dark"` / `"light"`)          |

All data is stored locally — no backend, no login, no internet required.

---

## 📦 Transaction Object Schema

```json
{
  "id": 1718000000000,
  "type": "expense",
  "desc": "Monthly grocery run",
  "amount": 2400.00,
  "date": "2025-04-18",
  "cat": "food",
  "method": "💳 Card",
  "note": "Big Bazaar",
  "tags": ["family", "monthly"]
}
```

---

## 🎨 Design System

Glassmorphism dark finance aesthetic defined via CSS custom properties in `style.css`:

| Variable          | Dark Value                      | Light Value                    | Purpose                    |
|-------------------|---------------------------------|--------------------------------|----------------------------|
| `--bg`            | `#0a0a0f`                       | `#f2f0fa`                      | Page background            |
| `--glass`         | `rgba(255,255,255,0.04)`        | `rgba(255,255,255,0.70)`       | Card surface               |
| `--glass-border`  | `rgba(255,255,255,0.08)`        | `rgba(100,80,200,0.12)`        | Card border                |
| `--text`          | `#e8e6f0`                       | `#1a1830`                      | Primary text               |
| `--text2`         | `#9896aa`                       | `#6b6890`                      | Secondary/meta text        |
| `--income`        | `#22d3a5`                       | `#22d3a5`                      | Income green               |
| `--expense`       | `#ff5c7c`                       | `#ff5c7c`                      | Expense red                |
| `--savings`       | `#a78bfa`                       | `#a78bfa`                      | Savings purple             |
| `--accent`        | `#7c6ef7`                       | `#7c6ef7`                      | UI accent / buttons        |
| `--gold`          | `#f5c542`                       | `#f5c542`                      | Warnings / highlights      |

**Typography:**
- `Syne` — UI, headings, navigation (geometric sans-serif)
- `JetBrains Mono` — Numbers, amounts, currency values (monospaced)

---

## 📊 Charts

All charts are built with the native **Canvas API** — no external chart library required:

| Chart                    | Type         | View         |
|--------------------------|--------------|--------------|
| 30-Day Overview          | Bar          | Dashboard    |
| Spending by Category     | Donut        | Dashboard    |
| KPI Balance Sparkline    | Line         | Dashboard    |
| Monthly Trend            | Line         | Analytics    |
| Income vs Expense        | Bar          | Analytics    |
| Day of Week Spending     | Bar          | Analytics    |

---

## 🗂️ Categories

**Income:** Salary, Freelance, Business, Investment, Gift, Refund

**Expense:** Food & Dining, Housing & Rent, Transport, Shopping, Healthcare, Entertainment, Education, Utilities, Travel, Subscriptions, Other

---

## ⌨️ Keyboard Shortcuts

| Shortcut          | Action                  |
|-------------------|-------------------------|
| `Ctrl / Cmd + N`  | Open Quick Add modal    |
| `Escape`          | Close Quick Add modal   |

---

## 🛠️ Tech Stack

- **Vanilla HTML / CSS / JavaScript** — Zero frameworks, zero dependencies
- **Canvas API** — All charts rendered natively
- **CSS Custom Properties** — Full design token system with dark/light mode
- **LocalStorage** — All data persisted client-side
- **Google Fonts** — Syne, JetBrains Mono

---

## ⚠️ Known Limitations

- Data is stored in the browser only — clearing browser data will erase all transactions
- No cloud sync or multi-device support
- CSV export is client-side only
- Charts are custom Canvas implementations — not interactive/hoverable in this version

---

## ⚖️ License

MIT License — free to use, modify, and distribute.

---

*Built with ❤️ for mindful spending.*

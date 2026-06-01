# Auro Study — AI Study Planner

A beautiful, fully functional study planner built with React + Vite.
All data is saved to your browser's localStorage, so it persists across sessions.

---

## Features

- **Dashboard** — Overview of study hours, streak, productivity, and today's tasks
- **Planner** — Add tasks manually with priority, subject, and date
- **Academics** — Track subjects and topics with status (not started / in progress / completed / needs review)
- **Placement Prep** — Track DSA, System Design, SQL, OS, HR, and more problems by category
- **Pomodoro Timer** — Customizable focus + break timer with session counter
- **Habits** — Track daily habits with a 7-day grid and streak counter
- **Journal** — Daily journal with mood tracking
- **Analytics** — Study hours chart, academics progress, and key metrics

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18 or higher
- npm (comes with Node.js)

### Steps

```bash
# 1. Extract the zip and open the folder
cd auro-study

# 2. Install dependencies
npm install

# 3. Start the dev server
npm run dev
```

Then open **http://localhost:5173** in your browser.

### Build for production

```bash
npm run build
npm run preview
```

---

## Tech Stack

- React 18
- Vite 5
- Tabler Icons (via CDN)
- Outfit font (via Google Fonts)
- localStorage for persistence (no backend needed)

---

## Data persistence

All your data (tasks, habits, journal entries, study hours, etc.) is stored in your browser's `localStorage` under the key `auro_study_data`. It persists between sessions automatically.

To back up your data, open DevTools → Application → Local Storage → copy the value of `auro_study_data`.

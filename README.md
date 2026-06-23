# Student Activator (Dicle Üniversitesi)

A Google Apps Script web application that helps teachers activate non-responsive students through incentives, motivational strategies, feedback collection, and discovery logging. Built for Dicle University.

## What It Does

The app addresses a common classroom problem: **students who don't respond or engage**. The workflow is designed as a positive reinforcement loop:

1. **Teacher** creates incentives (point rewards) and motivational strategies targeting students based on their status (Inactive, Active, Activated)
2. **Students** sign in, browse incentives targeted at them, and "claim" them to earn points
3. **Students** give star-rated feedback on strategies, flagging what works and what needs improvement
4. **Students** log personal "discoveries" with a joy level slider — the goal is to make them enjoy learning and take ownership
5. **Teacher** reviews all feedback, discoveries, and aggregate analytics to refine their approach

The overarching goal: **make students discover new things and derive pleasure (haz/lezzet) from what they do.**

## How It Works

- **Backend**: Google Apps Script (`Code.gs`) — 20+ server functions handling CRUD across 5 sheet tabs
- **Database**: A single bound Google Sheet with tabs for Students, Strategies, Incentives, Feedback, and Discoveries
- **Frontend**: Single-page app with modern clean UI, Chart.js analytics, TR/EN language toggle, edge-to-edge responsive layout
- **Auth**: Students self-register with name + email; teacher accesses via `?rol=hg` URL parameter + PIN

## Screens

### Student (5-tab bottom navigation)
| Screen | What It Does |
|---|---|
| Home | Points, feedback count, discovery count, status badge, quick-access buttons, suggested incentives |
| Incentives | Browse active incentives, "Claim" to earn points (decrements stock), out-of-stock disabled |
| Strategies | Read motivational strategies filtered by student's current status |
| Feedback | Rate each strategy 1–5 stars with written comments |
| Discovery Log | Add a new discovery with joy level (1–5 emoji slider), view as timeline |
| Profile (click name) | Personal analytics: bar chart of feedback scores, line chart of joy levels |

### Teacher (URL: `?rol=hg`, PIN: `1234`)
| Screen | What It Does |
|---|---|
| Students | Table of all students with name, email, status (Inactive/Active/Activated), and total points |
| Add Strategy | Form to create strategies with type (Incentive/Discovery/Feedback/General) and target status; delete existing |
| Add Incentive | Form to create incentives with point value and stock quantity; delete existing |
| Feedback | Read-only stream of all student feedback with student name, strategy, rating, and comments |
| Discoveries | Read-only stream of all student discoveries with joy levels |
| Analytics | Doughnut chart of student status distribution + key stats (avg points, avg joy, totals) |

## Files

| File | Purpose |
|---|---|
| `Code.gs` | Server-side: `doGet()`, sheet setup, 20+ CRUD functions for student, teacher, and analytics |
| `Index.html` | Main HTML shell with 9 screen containers, bottom nav, teacher nav, modal, and language toggle |
| `Stylesheet.html` | Modern clean CSS: CSS variables, cards, stats grid, star rating, haz slider, timeline, charts, responsive |
| `JavaScript.html` | Client-side SPA logic: state management, ~100-key TR/EN translation system, Chart.js, google.script.run calls |
| `README.md` | Setup instructions and usage guide |

## Setup

1. Create a Google Sheet → Extensions → Apps Script
2. Paste all 4 files (`Code.gs`, `Index.html`, `Stylesheet.html`, `JavaScript.html`) into the editor
3. Run the `setup()` function to create the 5 sheet tabs and authorize permissions
4. Deploy → New deployment → Web app → Execute as **Me**, Access: **Anyone with link**
5. Share the student URL; append `?rol=hg` for the teacher panel (default PIN: `1234`)

## Tech Stack

- Google Apps Script (V8 runtime)
- Google Sheets (5-tab database)
- Chart.js 4.4.0 (CDN)
- Vanilla JavaScript (SPA)
- CSS custom properties, no framework

## License

Built for academic use at Dicle University.

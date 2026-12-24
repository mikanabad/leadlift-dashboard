# Leadlift Media Dashboard

White-and-charcoal hours dashboard with deep-teal accents matching the Leadlift logo for the **On-page Team**, **Citation Team** and **Google & Reputation Management**.
It's plain HTML, CSS and JavaScript, so there's nothing to install.

## Run it in VS Code

1. Open the `leadlift-dashboard` folder in VS Code (**File → Open Folder…**).
2. Install the **Live Server** extension (by Ritwick Dey).
3. Right-click `index.html` → **Open with Live Server**. It opens at `http://127.0.0.1:5500`.

Other ways to run it:
- Double-click `index.html` to open it straight in your browser.
- Or in the VS Code terminal: `npx serve .`

## Demo accounts

| Role | Email | Password | Department |
|------|-------|----------|------------|
| Owner | swen@leadlift.com | swen123 | — |
| Team Lead | tl-onpage@leadlift.com | tl123 | On-page Team |
| Team Lead | tl-citation@leadlift.com | tl123 | Citation Team |
| Team Lead | tl-grm@leadlift.com | tl123 | Google & Reputation Management |
| Employee | maria@leadlift.com | demo123 | On-page Team |
| Employee | john@leadlift.com | demo123 | On-page Team |
| Employee | sofia@leadlift.com | demo123 | On-page Team |
| Employee | angela@leadlift.com | demo123 | Citation Team |
| Employee | mark@leadlift.com | demo123 | Citation Team |
| Employee | paolo@leadlift.com | demo123 | Citation Team |
| Employee | carla@leadlift.com | demo123 | Google & Reputation Management |
| Employee | rafael@leadlift.com | demo123 | Google & Reputation Management |

**Team Lead accounts:** each department has **one** Team Lead account, shared by all of that department's team leads.
It sees only its own department (employees, reports, teams, Team board and key codes), whichever team the person leads.
To create one, sign up as **Team Lead**, pick the department and enter the access code `LEADLIFT-TL` (change it in
`js/data.js`). A department that already has its Team Lead account can't get a second one. Older saved data is upgraded
automatically: the old `admin@leadlift.com` account becomes the On-page Team Lead account.
Employees pick their department, company start date and employment type (**Full-time**, **Part-time** or **Trainee**)
when they sign up. The trainee phase lasts **2 weeks** from the start date (`traineeDays` in `js/data.js`); trainees also
choose what they become afterwards, and the account switches automatically on the day it ends. Trainees see a
"day X of 14" banner, and Team Lead/Owner employee lists show each person's type.

The Owner dashboard can add departments and teams, assign a team leader and members,
set points per key task and employee bonus settings, and compare weekly team performance.
Hover **Bonus** in the sidebar to see each department's bonus total for the week and jump to that
department's bonus page (clicking **Bonus** itself shows all employees). The Bonus page also has
department tabs, which work on phones.
New departments appear in employee signup. Team performance and bonuses use the selected
Sunday–Saturday week. Amounts are shown in dollars; every employee starts at **$3/hour**
(`defaultHourlyWage` in `js/data.js`), and wages the owner changes on the Bonus page are kept.
The demo has one staffed team per department (Team Santos, Team Cruz and Team Mendoza) and eight
employee accounts. Demo reports use realistic workloads, so performance lands around 70–100%.

Key-code rates and reference minutes come from the supplied production table. The employee
report form estimates standard task time from key-code quantities and highlights when that
estimate exceeds the hours entered. Owner performance compares reference task minutes per
logged hour with the employee's target (60 minutes per hour by default). The demo includes
an 8-hour report with 8 hours 10 minutes of estimated tasks to exercise this comparison.

Owner calculations: employee performance = (reference task minutes ÷ logged hours) ÷ target
task minutes per hour; own bonus = hours × hourly wage × bonus percentage. A team leader's total is their own
bonus plus (leader hours × leader hourly wage × leader bonus percentage × members'
hours-weighted average performance).

**Bonus protection:** performance used for bonuses is capped at 100% (`performanceCap` in
`js/data.js`), so typing extra task quantities can't raise pay. The raw figure is still shown
as "capped · raw …", and reports whose task time exceeds the logged hours are listed under
**Report workload checks** for the owner to review.

## Features

**Team Lead screen** (one shared account per department; everything below is limited to that department)
- Sidebar views for the department overview, its employees, its teams, the Team board, the department leaderboard and its key codes
- Can't see other departments' employees, reports, teams or codes, and can't add departments (the Owner does)
- The employee with the most hours in each department for the week (Sunday – Saturday)
- A leaderboard for each department, plus team totals and employee activity
- Always-visible overview charts: daily hours with an average line, department hours per member, employee ranking with a "Low hours" flag, and key-code usage with task names
- Click any employee to see their daily hours, task breakdown and report history; click a date or its **View report** button to see the key-task summary before the full report text
- **Teams** page: create teams in their department and set each team's leader and members
- Their department's key codes, grouped by category (On-page Team 49, Google & Reputation Management 28, Citation Team 1: ##live-links). Add or edit codes for their department with a category, optional reference time and proof. Codes set to "All departments" are shown read-only. Team Leads never set points
- A compact table of the department's reports, searchable by employee and key code, plus **Export CSV**; long report text is opened from the employee's dated report history
- Week navigation to look at past weeks

**Employee screen**
- Separate sidebar views for work overview, report submission, and report history
- Total hours this week, a daily chart and their rank in their team
- Report a **date range** (for example Dec 14–17) using the start and end calendars. Range hours are split evenly across the selected days.
- Type a key code in the summary table and click a suggested match to fill its task name, then enter its quantity; codes detected in an uploaded report can be added to the table
- Upload a text report or paste/type it directly into the report box; `##key-code` entries and quantities are detected, matched against the reference, and saved with the report
- **Automatic link counting:** put a key code on its own line and paste its links under it. Every unique link counts
  as 1 for that code until the next code, so 40 links under `##socials-add-update` = 40. The summary table fills in
  and locks that quantity. Duplicate links (same link with or without `https://`, `www.`, a trailing `/` or capitals)
  count once and are flagged; a typed `x40` that doesn't match the links shows a warning and the link count is used;
  links above the first code aren't counted and are listed so they can be moved. Codes without links work as before
  (`##gmb-map x3`). Team Leads, the Owner and the employee see the links grouped by code, as clickable proof, in each report.
- **Own tasks:** a code that isn't in the key-code reference, written with the employee's own time (`##update-client-sheet 1h 30m`; also `45m`, `1.5h`, `90 min`), is saved as an own task. Proof is still required. The Owner chooses on the Bonus page how own tasks count: their time is left out of performance (default) or 1 point per minute. Bonuses always use all hours.
- **Plain domains count as links** when they're alone on a line (`example.com`, `example.com/contact`, also after a `-` or `1.` list marker). A domain inside a sentence and file names like `report.txt` are not counted.
- **A number after a link** counts that link that many times: `https://g.page/r/abc - 10` (or `x10`, `: 10`) = 10. A space must come before the `-`, so a link ending in `-10` isn't read as a number. Every task needs proof: a number on the key-code line alone (`##code x10`) is not counted, and a code with no proof blocks the report. Proof can be a link, a plain domain or an email address (for tasks proven by an account email), each alone on its line. The Key-task summary is read-only and filled entirely from the report.
- **Team board** (can be turned off by the Owner): the team's weekly performance as bars from lowest to highest, with
  a dashed 100% target line and colours for below 90% / 90–99% / on target; the employee's own snapshot (rank,
  performance, hours vs minimum, change from last week, personal best); weekly hours progress against the minimum
  (`minWeeklyHours` in `js/data.js`: at least 40h full-time and 20h part-time; anyone can go over, extra hours show as
  "+Xh" and all hours count toward bonuses); and celebrations (most improved, 3 weeks on target
  in a row, top this week). Employees see **only their own team** (an employee not in a team sees a note to ask their team lead), and their
  Overview shows a **Team rank** by performance within that team. Wages and bonuses are
  never shown. The Owner can hide teammates' names (they appear as "Teammate A, B…") under Departments & teams.
- **Team board for Team Lead and Owner:** the same board for a team or a whole department (a Team Lead only for their own department) (pick it under **Show**), with
  names always shown and **Everyone's weekly snapshot** (rank, hours and extra hours, change from last week,
  performance %). Click a name to open that person's reports.
- Codes that aren't in the key-code reference are blocked, with a message saying which ones
- Each employee sees and can use only their own department's codes (plus any set to "All departments"); another department's code is flagged while typing and blocked on submit
- If the tasks add up to more standard time than the hours entered, the employee must confirm before submitting
- Existing reports with detected `##key-code` entries are backfilled on app startup so they appear in the Team Lead report table
- Reference their department's key codes, grouped by category, with Team-Lead-set times while preparing a report
- Browse report history by month; multi-day date ranges remain grouped as one report
- Edit or delete their own reports. The form blocks reports on a date they already reported, and future dates.

## Project structure

```
leadlift-dashboard/
├── index.html        ← page shell + login/sign-up markup
├── css/styles.css    ← all styling (colours are in :root at the top)
├── assets/           ← Leadlift Media logo
└── js/
    ├── data.js       ← departments, Team Lead access code, default task codes
    ├── utils.js      ← date helpers (Sun–Sat weeks) and formatting
    ├── store.js      ← data storage, editable task codes + demo data (localStorage)
    ├── ui.js         ← shared pieces: modal, toast, charts, report cards
    ├── auth.js       ← login / sign-up logic
    ├── admin.js      ← Team Lead screen (one per department)
    ├── employee.js   ← employee screen
    ├── owner.js      ← owner organization and bonus dashboard
    └── app.js        ← picks which screen to show
```

## Important: data storage

Right now the data is saved in **each browser's localStorage**. That works for a demo,
but employees on different computers won't see each other's data, and passwords are not truly secure.
Profile photos are resized and stored with each account in that browser's localStorage.

Bonus figures are also calculated in the browser, so anyone could change them with the browser's
developer tools. Before the team uses it for real, connect a backend such as Firebase, Supabase, or your own Node/Express API with a database.
Only `js/store.js` needs to change, because the rest of the app reads and writes data only through `Store`.

To restore the demo data, log in with a Team Lead account and click **Reset demo data**.

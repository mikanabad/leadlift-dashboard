/* =========================================================
   Employee screen
   - Weekly total hours + daily chart (Sun – Sat)
   - Submit a report for a date range (e.g. Dec 14–17)
   - Upload or paste a report in a text box
   - Edit / delete own reports
   ========================================================= */

const Employee = {
  user: null,
  week: null,
  page: 'overview',
  editingId: null,
  draft: null,
  historyMonth: '',
  referenceQuery: '',
  boardScope: 'team', // 'team' | 'department'

  mount(user) {
    this.user = user;
    this.week = U.weekStart(U.today());
    this.page = 'overview';
    this.editingId = null;
    this.historyMonth = this.historyMonth || U.toISO(U.today()).slice(0, 7);
    const el = document.getElementById('employee-view');
    el.hidden = false;
    if (!el.dataset.bound) { this.bind(el); el.dataset.bound = '1'; }
    this.render();
  },

  render() {
    const el = document.getElementById('employee-view');
    const u = this.user;
    const ws = this.week;
    const daily = Store.dailyHours(u.id, ws);
    const total = daily.reduce((a, b) => a + b, 0);
    const reps = Store.reportsInWeek(u.id, ws);
    const daysReported = reps.reduce((sum, r) => sum + Store.reportDays(r).length, 0);
    const todayISO = U.toISO(U.today());
    // Employees are ranked only within their own team, by performance % (fair for part-time and full-time).
    const myTeam = Store.teamFor(u.id);
    const peers = myTeam ? Store.users().filter((p) => p.role === 'employee'
      && (p.id === myTeam.leaderId || (myTeam.memberIds || []).includes(p.id)))
      .map((p) => { const st = Owner.statsFor(p, ws); return { id: p.id, h: st.hours, perf: st.hours > 0 ? st.rawPerformance : -1 }; })
      .sort((a, b) => b.perf - a.perf || b.h - a.h) : [];
    const rank = peers.findIndex((p) => p.id === u.id) + 1;

    el.innerHTML = `
      <div class="dashboard-shell">
      ${UI.sidebar(u, [
        { page: 'overview', href: '#employee-overview', icon: '⌂', label: 'Overview', short: 'Home' },
        { page: 'submit-report', href: '#report-card', icon: '＋', label: 'Submit report', short: 'Report' },
        { page: 'view-report', href: '#report-history', icon: '▤', label: 'View report', short: 'History' },
        ...(Store.settings().teamBoard ? [{ page: 'team-board', href: '#team-board', icon: '★', label: 'Team board', short: 'Team' }] : []),
      ], this.page)}
      <div class="dashboard-main">
      ${UI.topbar(u)}
      <main class="container">
        <section id="employee-overview" class="dashboard-section" ${this.page !== 'overview' ? 'hidden' : ''}>
        <div class="page-head">
          <div>
            <span class="eyebrow">${U.esc(u.dept)} · ${U.esc(Store.employment(u).label)}</span>
            <h1>Hi, ${U.esc(u.name.split(' ')[0])}</h1>
            <p class="muted">Report hours and paste or upload your report text.</p>
          </div>
          ${UI.weekPicker(ws)}
        </div>

        ${(() => {
          const e = Store.employment(u);
          if (!e.isTrainee) return '';
          return `<div class="trainee-banner"><strong>You're in your trainee phase: day ${e.day} of ${APP_CONFIG.traineeDays}.</strong>
            <span>On ${U.fmtDate(e.endsOn, { weekday: 'long', month: 'short', day: 'numeric' })} your account becomes ${U.esc(e.afterLabel)} automatically.</span>
            <div class="trainee-progress"><i style="width:${(e.day / APP_CONFIG.traineeDays) * 100}%"></i></div></div>`;
        })()}

        <div class="kpi-grid">
          ${UI.kpi('Total hours this week', U.fmtHours(total), `${U.fmtHours(total / 7)} daily average`)}
          ${UI.kpi('Reports submitted', reps.length, 'this week')}
          ${UI.kpi('Days reported', daysReported, 'in this week')}
          ${UI.kpi('Team rank', myTeam && total > 0 ? `#${rank}<small> of ${peers.length}</small>` : '—', myTeam ? `in ${U.esc(myTeam.name)}, by performance` : 'not in a team yet')}
        </div>

        <section class="card">
          <div class="card-head"><div><h2>Work this week</h2><p class="muted">${U.fmtWeek(ws)}</p></div></div>
          ${UI.dayChart(daily, { todayIndex: U.isCurrentWeek(ws) ? U.today().getDay() : -1 })}
        </section>
        </section>

        <section id="report-card" class="dashboard-section" ${this.page !== 'submit-report' ? 'hidden' : ''}>
          <div class="report-workspace">
          <section class="card">
            <div class="card-head">
              <div>
                <h2 id="form-title">${this.editingId ? 'Edit report' : 'Submit daily report'}</h2>
                <p class="muted">Enter the date range and hours, then paste or upload your report.</p>
              </div>
            </div>
            <form id="report-form" class="report-form" novalidate>
              <div class="form-row">
                <label class="field">
                  <span>Start date</span>
                  <input type="date" name="start" value="${todayISO}" max="${todayISO}" required>
                </label>
                <label class="field">
                  <span>End date</span>
                  <input type="date" name="end" value="${todayISO}" max="${todayISO}" required>
                </label>
                <label class="field">
                  <span>Hours worked</span>
                  <input type="number" name="hours" min="0.25" step="0.25" placeholder="e.g. 8" required>
                </label>
              </div>

              <section class="report-task-summary">
                <div class="report-task-heading">
                  <div><h3>Key-task summary</h3><p class="muted">Fills in from your report. Every task is counted from its proof: the links, domains or emails under each key code.</p></div>
                </div>
                <div class="table-wrap">
                  <table class="table report-task-table">
                    <thead><tr><th>Key code</th><th>Task</th><th class="num">Quantity</th></tr></thead>
                    <tbody id="report-task-rows"></tbody>
                  </table>
                </div>
                <p id="task-time-estimate" class="task-time-estimate muted" aria-live="polite"></p>
                ${Store.settings().showPointsToEmployees ? '<p id="task-points-total" class="task-points-total" aria-live="polite"></p>' : ''}
              </section>

              <div class="report-entry">
                <label class="field">
                  <span>Upload report file</span>
                  <input id="report-file" type="file" accept=".txt,text/plain">
                </label>
                <label class="field">
                  <span>Report</span>
                  <textarea id="report-text" name="notes" rows="10" placeholder="##socials-add-update&#10;https://www.facebook.com/your-client&#10;https://www.instagram.com/your-client&#10;&#10;##gmb-review-replied&#10;https://g.page/r/abc/review"></textarea>
                </label>
                <div class="detected-code-section">
                  <strong>Key codes found in report</strong>
                  <p class="muted">Put each key code on its own line and paste its links under it. Every link counts as 1 until the next code; to count one link more than once, add the number after it, like <code>https://g.page/r/abc - 10</code>. For a task that isn't in the reference, make your own code and add your time after it, like <code>##update-client-sheet 45m</code>. The summary table fills in automatically.</p>
                  <div id="detected-key-codes" class="detected-key-codes" aria-live="polite"></div>
                </div>
              </div>

              <p class="form-error" hidden></p>
              <div class="form-actions">
                <button type="button" class="btn btn-ghost" id="cancel-edit" ${this.editingId ? '' : 'hidden'}>Cancel edit</button>
                <button type="submit" class="btn btn-primary">${this.editingId ? 'Save changes' : 'Submit report'}</button>
              </div>
            </form>
          </section>

          <section class="card key-code-reference">
            <div class="card-head">
              <div><h2>Key-code reference</h2><p class="muted">${U.esc(this.user.dept)} codes for your report. Times are reference estimates.</p></div>
            </div>
            <input id="employee-code-filter" type="search" placeholder="Search key codes…" value="${U.esc(this.referenceQuery)}">
            <div id="employee-code-reference" class="employee-code-reference"></div>
          </section>
          </div>
        </section>

        ${this.page === 'team-board' && Store.settings().teamBoard ? this.teamBoard() : ''}

        <section class="card dashboard-section" id="report-history" ${this.page !== 'view-report' ? 'hidden' : ''}>
          <div class="card-head">
            <div><h2>View report history</h2><p class="muted">Choose a month, then open a report. Multi-day reports stay grouped as one date range.</p></div>
            <label class="field history-month"><span>Month</span><input id="history-month" type="month" value="${U.esc(this.historyMonth)}"></label>
          </div>
          <div id="history-report-list" class="history-report-list"></div>
        </section>
      </main>
      </div>
      </div>`;
    if (this.draft && !this.editingId) {
      const f = this.form();
      f.start.value = this.draft.start;
      f.end.value = this.draft.end;
      f.hours.value = this.draft.hours;
      f.notes.value = this.draft.notes;
    }
    this.syncFromReport(this.draft ? this.draft.notes || '' : '');
    this.renderDetectedKeyCodes(this.form().notes.value);
    this.syncSpan();
    this.renderReference();
    this.renderHistory();
  },

  /* ---------- Team board ---------- */
  /**
   * Team board. Employees see only their own team, with their snapshot.
   * Managers (Team Lead/Owner) pass { manager: true, team | dept, week, picker } to view any team,
   * with names always shown and a snapshot for every person.
   */
  teamBoard(opts = {}) {
    const manager = !!opts.manager;
    const u = manager ? { id: '__manager__', name: '', dept: opts.dept || (opts.team && opts.team.department) } : this.user;
    const ws = opts.week || this.week;
    const settings = manager ? { teamBoardNames: true } : Store.settings();
    const team = manager ? (opts.team || null) : Store.teamFor(u.id);
    // Employees only see their own team. Team Leads pick a team in their department; the Owner any team or department.
    const scope = manager ? (team ? 'team' : 'department') : 'team';
    if (!manager && !team) {
      return `<section id="team-board" class="dashboard-section">
        <div class="page-head"><div><span class="eyebrow">Team board</span><h1>You're not in a team yet</h1>
        <p class="muted">The Team board shows how your team is doing each week. Ask your team lead to add you to a team, and it will appear here.</p></div></div>
      </section>`;
    }
    const people = Store.users().filter((p) => p.role === 'employee' && (scope === 'team'
      ? p.id === team.leaderId || (team.memberIds || []).includes(p.id)
      : p.dept === u.dept));
    const weeks = [0, 1, 2, 3, 4, 5, 6].map((n) => U.addDays(ws, -7 * n));
    const close = APP_CONFIG.closeToTarget;
    const isCurrent = U.isCurrentWeek(ws);

    const rows = people.map((p) => {
      const history = weeks.map((w) => Owner.statsFor(p, w));
      const [now, prev] = history;
      const emp = Store.employment(p);
      return {
        user: p,
        me: p.id === u.id,
        perf: now.rawPerformance,
        hours: now.hours,
        points: now.points,
        prevPerf: prev.rawPerformance,
        prevHours: prev.hours,
        best: Math.max(0, ...history.slice(1).filter((h) => h.hours > 0).map((h) => h.rawPerformance)),
        hadHistory: history.slice(1).some((h) => h.hours > 0),
        consistent: history.slice(0, 3).every((h) => h.hours > 0 && h.rawPerformance >= 1),
        isTrainee: emp.isTrainee,
        traineeDay: emp.day,
        minHours: APP_CONFIG.minWeeklyHours[emp.type === 'part-time' ? 'part-time' : 'full-time'],
        isLeader: team && p.id === team.leaderId,
      };
    });
    const status = (r) => (r.hours <= 0 ? 'none' : r.perf >= 1 ? 'on' : r.perf >= close ? 'close' : 'below');
    const pct = (v) => `${Math.round(v * 100)}%`;

    // Names: real names, or "Teammate A, B…" when the Owner hides them (you always see yourself).
    const byPerf = rows.slice().sort((a, b) => a.perf - b.perf || a.hours - b.hours);
    let letter = 0;
    byPerf.forEach((r) => {
      r.label = r.me ? 'You' : settings.teamBoardNames ? r.user.name.split(' ')[0] : `Teammate ${String.fromCharCode(65 + letter++)}`;
      r.fullName = r.me ? `${u.name} (you)` : settings.teamBoardNames ? r.user.name : r.label;
    });

    const active = rows.filter((r) => r.hours > 0);
    const teamHours = active.reduce((s, r) => s + r.hours, 0);
    const teamPoints = active.reduce((s, r) => s + r.points, 0);
    const avgPerf = teamHours ? active.reduce((s, r) => s + r.perf * r.hours, 0) / teamHours : 0;
    const meeting = active.filter((r) => r.perf >= 1).length;
    const me = rows.find((r) => r.me);
    const ranked = rows.slice().sort((a, b) => b.perf - a.perf);
    const myRank = ranked.indexOf(me) + 1;
    const delta = me && me.prevHours > 0 && me.hours > 0 ? me.perf - me.prevPerf : null;
    const personalBest = me && me.hours > 0 && me.hadHistory && me.perf > me.best;
    const hoursLeft = me ? Math.max(0, me.minHours - me.hours) : 0;

    // Needs a visible gain: at least 1 percentage point after rounding.
    const improved = active.filter((r) => r.prevHours > 0 && Math.round(r.perf * 100) > Math.round(r.prevPerf * 100))
      .sort((a, b) => (b.perf - b.prevPerf) - (a.perf - a.prevPerf))[0];
    const consistent = rows.filter((r) => r.consistent);
    const scale = Math.max(1.2, ...rows.map((r) => r.perf)) * 1.08;
    const scopeName = scope === 'team' ? team.name : u.dept;

    return `
      <section id="${opts.id || 'team-board'}" class="dashboard-section">
        <div class="page-head">
          <div>
            <span class="eyebrow">Team board${manager && team ? ` · ${U.esc(team.department)}` : ''}</span>
            <h1>${U.esc(scopeName)}</h1>
            <p class="muted">${manager ? 'The same board employees see, for any team or department, with every person\u2019s weekly snapshot.' : `See how the ${scope === 'team' ? 'team' : 'department'} is doing this week, celebrate improvements and learn from each other. Wages and bonuses are never shown here.`}</p>
          </div>
          ${UI.weekPicker(ws)}
        </div>
        ${manager ? (opts.picker || '') : ''}

        <div class="kpi-grid board-kpis">
          ${UI.kpi(scope === 'team' ? 'Team members' : 'People', rows.length, `${active.length} reported this week`)}
          ${UI.kpi('Points earned', Math.round(teamPoints).toLocaleString('en-US'), 'together this week')}
          ${UI.kpi('Hours logged', U.fmtHours(teamHours), 'together this week')}
          ${UI.kpi('Average performance', pct(avgPerf), 'weighted by hours')}
          ${UI.kpi('Meeting target', `${meeting}/${rows.length}`, 'at 100% or more')}
        </div>

        <div class="board-grid">
          <section class="card">
            <div class="card-head">
              <div><h2>Performance, lowest to highest</h2><p class="muted">Points per hour compared with each person's target. The dashed line is the 100% target.</p></div>
              <div class="board-legend"><span class="lg lg-below">Below ${pct(close)}</span><span class="lg lg-close">${pct(close)}–99%</span><span class="lg lg-on">On target</span></div>
            </div>
            <div class="board-chart" style="--t:${(1 / scale).toFixed(4)}">
              <div class="board-target"><span><span class="tl-word">Target </span>100%</span></div>
              ${byPerf.map((r) => `
                <div class="board-col ${r.me ? 'is-me' : ''}">
                  <div class="board-track">
                    <div class="board-bar st-${status(r)}" style="height:${r.hours > 0 ? Math.max(2, (r.perf / scale) * 100) : 0}%"></div>
                    <span class="board-val" style="bottom:calc(${r.hours > 0 ? Math.max(2, (r.perf / scale) * 100) : 0}% + 6px)">${r.hours > 0 ? pct(r.perf) : '—'}</span>
                  </div>
                  <span class="board-name" title="${U.esc(r.fullName)}">${U.esc(r.label)}</span>
                  ${r.isTrainee ? '<span class="emp-tag emp-tag-trainee">Trainee</span>' : r.isLeader ? '<span class="emp-tag">Lead</span>' : '<span class="board-tag-space"></span>'}
                </div>`).join('')}
            </div>
          </section>

          ${manager ? `<section class="card board-snapshot">
            <div class="card-head"><div><h2>Everyone's weekly snapshot</h2><p class="muted">${U.fmtWeek(ws)} · click a name for their reports</p></div></div>
            <ul class="people-snap">
              ${ranked.map((r, i) => {
                const d = r.prevHours > 0 && r.hours > 0 ? r.perf - r.prevPerf : null;
                const st = status(r);
                return `<li>
                  <span class="ps-rank">${r.hours > 0 ? `#${i + 1}` : '—'}</span>
                  <div class="ps-main">
                    <button type="button" class="link" data-emp="${U.esc(r.user.id)}">${U.esc(r.user.name)}</button>
                    <span class="ps-sub">${U.fmtHours(r.hours)} / ${r.minHours}h${r.hours > r.minHours ? ` <b class="extra">+${U.fmtHours(r.hours - r.minHours)}</b>` : ''}${r.isTrainee ? ' · Trainee' : r.isLeader ? ' · Lead' : ''}</span>
                  </div>
                  <span class="ps-delta ${d == null ? '' : d >= 0 ? 'up' : 'down'}">${d == null ? '—' : `${d >= 0 ? '+' : '−'}${Math.abs(Math.round(d * 100))}%`}</span>
                  <span class="chip-st st-${st}">${r.hours > 0 ? pct(r.perf) : 'No reports'}</span>
                </li>`;
              }).join('')}
            </ul>
          </section>` : `<section class="card board-snapshot">
            <div class="card-head"><div><h2>My weekly snapshot</h2><p class="muted">${U.fmtWeek(ws)}</p></div></div>
            ${me ? `
            <div class="snap-grid">
              <div><span>Rank</span><b>${me.hours > 0 ? `#${myRank}` : '—'}<small> of ${rows.length}</small></b></div>
              <div><span>Performance</span><b>${me.hours > 0 ? pct(me.perf) : '—'}</b></div>
              <div><span>Hours (min. ${me.minHours}h)</span><b>${U.fmtHours(me.hours)}<small> / ${me.minHours}h</small></b></div>
              <div><span>vs last week</span><b class="${delta == null ? '' : delta >= 0 ? 'up' : 'down'}">${delta == null ? '—' : `${delta >= 0 ? '+' : '−'}${Math.abs(Math.round(delta * 100))} pts`}</b></div>
            </div>
            <div class="snap-chips">
              ${me.hours > 0 ? `<span class="chip-st st-${status(me)}">${status(me) === 'on' ? 'On target' : status(me) === 'close' ? 'Close to target' : 'Below target'}</span>` : '<span class="chip-st st-none">No reports yet this week</span>'}
              ${hoursLeft > 0 ? `<span class="chip-st st-warn">${isCurrent ? `${U.fmtHours(hoursLeft)} to go` : `${U.fmtHours(hoursLeft)} short`}</span>` : `<span class="chip-st st-on">Minimum met${me.hours > me.minHours ? ` · +${U.fmtHours(me.hours - me.minHours)} extra` : ''}</span>`}
              ${personalBest ? '<span class="chip-st st-best">New personal best</span>' : ''}
              ${me.isTrainee ? `<span class="chip-st st-warn">Trainee · day ${me.traineeDay} of ${APP_CONFIG.traineeDays}</span>` : ''}
            </div>` : '<p class="empty">You are not in this group.</p>'}
          </section>`}
        </div>

        <div class="board-grid">
          <section class="card">
            <div class="card-head"><div><h2>Weekly hours progress</h2><p class="muted">Minimum weekly hours: ${APP_CONFIG.minWeeklyHours['full-time']}h full-time, ${APP_CONFIG.minWeeklyHours['part-time']}h part-time. Going over is welcome, and every extra hour counts toward bonuses.</p></div></div>
            <ul class="hours-list">
              ${rows.slice().sort((a, b) => a.hours / a.minHours - b.hours / b.minHours).map((r) => `
                <li class="${r.me ? 'is-me' : ''}">
                  <span class="hl-name">${U.esc(r.label)}</span>
                  <div class="hl-track"><div class="${r.hours >= r.minHours ? 'met' : ''}" style="width:${Math.min(100, (r.hours / r.minHours) * 100)}%"></div></div>
                  <span class="hl-val">${U.fmtHours(r.hours)} / ${r.minHours}h${r.hours > r.minHours ? ` <b class="extra">+${U.fmtHours(r.hours - r.minHours)}</b>` : ''}</span>
                </li>`).join('')}
            </ul>
          </section>

          <section class="card">
            <div class="card-head"><div><h2>Celebrations</h2><p class="muted">Progress worth noticing this week.</p></div></div>
            <ul class="celebrations">
              <li><span class="cel-icon">↗</span><div><b>Most improved</b><span>${improved ? `${U.esc(improved.fullName)}: ${pct(improved.prevPerf)} → ${pct(improved.perf)}` : 'No week-on-week gains yet'}</span></div></li>
              <li><span class="cel-icon">★</span><div><b>Consistent performers</b><span>${consistent.length ? `${consistent.map((r) => U.esc(r.fullName)).join(', ')}: on target 3 weeks in a row` : 'No one has 3 weeks on target in a row yet'}</span></div></li>
              <li><span class="cel-icon">◎</span><div><b>Top this week</b><span>${ranked[0] && ranked[0].hours > 0 ? `${U.esc(ranked[0].fullName)}: ${pct(ranked[0].perf)}` : 'No reports yet'}</span></div></li>
            </ul>
          </section>
        </div>
      </section>`;
  },

  /* ---------- Form helpers ---------- */
  form() { return document.getElementById('report-form'); },

  readTaskRows() {
    const root = document.getElementById('report-task-rows');
    if (!root) return [];
    return [...root.querySelectorAll('[data-task-row]')].map((row) => ({
      code: row.querySelector('[name="taskCode"]').value,
      qty: row.querySelector('[name="taskQty"]').value,
      links: Number(row.dataset.links) || 0,
      noProof: row.dataset.noProof === '1',
      ...(row.dataset.customMinutes ? {
        custom: true, minutes: Number(row.dataset.customMinutes),
        label: U.codeWords(row.querySelector('[name="taskCode"]').value),
      } : {}),
    }));
  },

  /** Read-only rows: every quantity comes from the proof in the report text. */
  renderTaskRows(tasks) {
    const root = document.getElementById('report-task-rows');
    if (!root) return;
    const proofNote = (task) => {
      if (task.noProof) return '<span class="link-count-note text-warn">No proof yet: add the link, domain or email under this code</span>';
      const n = Number(task.links) || Number(task.qty);
      const word = `${n} ${task.hasEmail ? 'item' : 'link'}${n === 1 ? '' : 's'}`;
      return `<span class="link-count-note">${n === Number(task.qty) ? `Counted from ${word}` : `${U.esc(task.qty)} counted from ${word}`} in your report</span>`;
    };
    root.innerHTML = tasks.length ? tasks.map((task) => `
        <tr data-task-row data-links="${Number(task.links) || ''}" ${task.noProof ? 'data-no-proof="1"' : ''} ${task.custom ? `data-custom-minutes="${Number(task.minutes)}"` : ''}>
          <td><code class="task-code-text">${U.esc(task.code || '')}</code><input name="taskCode" type="hidden" value="${U.esc(task.code || '')}"></td>
          <td><span class="report-task-label" data-task-label></span>${proofNote(task)}</td>
          <td class="num"><input name="taskQty" type="number" min="0" step="1" value="${U.esc(task.qty ?? 0)}" readonly aria-label="Task quantity" title="Counted from the proof under this code in your report. Add or remove links, or change the number after a link, to change it."></td>
        </tr>`).join('') : '<tr><td colspan="3" class="empty">Key tasks appear here as you write your report.</td></tr>';
    root.querySelectorAll('[data-task-row]').forEach((row) => this.updateTaskLabel(row));
    this.renderTaskTimeEstimate();
  },

  /** A key code this employee may use: their department's, or one with no department. */
  canUseCode(code) {
    const task = TASK_CODE_MAP[code];
    return !!task && (!task.department || task.department === this.user.dept);
  },

  updateTaskLabel(row) {
    const code = row.querySelector('[name="taskCode"]').value.trim().toLowerCase();
    const task = TASK_CODE_MAP[code];
    const label = row.querySelector('[data-task-label]');
    if (!task && row.dataset.customMinutes) {
      label.textContent = `Own task · ${U.fmtMinutes(Number(row.dataset.customMinutes))} · ${U.codeWords(code)}`;
      label.title = 'Your own task with your own time. It is not in the key-code reference.';
      return;
    }
    label.textContent = task && !this.canUseCode(code) ? `${task.department} code, not your department's`
      : task ? task.label : code ? 'No matching task in reference' : 'Task name appears when a code matches';
    label.title = task ? task.label : '';
  },

  formatTaskMinutes(minutes) {
    const rounded = Math.round(minutes);
    const hours = Math.floor(rounded / 60);
    const remaining = rounded % 60;
    return hours ? `${hours}h ${remaining}m` : `${remaining}m`;
  },

  renderTaskTimeEstimate() {
    const root = document.getElementById('task-time-estimate');
    const form = this.form();
    if (!root || !form) return;
    const tasks = this.readTaskRows()
      .filter((task) => task.code.trim() && Number(task.qty) > 0)
      .map(({ links, noProof, ...task }) => ({ ...task, code: task.code.trim().toLowerCase(), qty: Number(task.qty) }));
    this.renderPointsTotal(tasks, Number(form.hours.value));
    if (!tasks.length) {
      root.className = 'task-time-estimate muted';
      root.textContent = 'Estimated task time will appear as you add key codes and quantities.';
      return;
    }
    const estimate = Store.estimateTaskMinutes(tasks);
    const loggedHours = Number(form.hours.value);
    const exceedsLoggedTime = loggedHours > 0 && estimate.minutes > loggedHours * 60;
    root.className = `task-time-estimate${exceedsLoggedTime ? ' is-over' : ''}`;
    root.innerHTML = `<strong>Estimated task time: ${this.formatTaskMinutes(estimate.minutes)}</strong>`
      + `${loggedHours > 0 ? ` · Reported time: ${this.formatTaskMinutes(loggedHours * 60)}` : ''}`
      + `${exceedsLoggedTime ? ` · Task estimate exceeds reported hours by ${this.formatTaskMinutes(estimate.minutes - loggedHours * 60)}.` : ''}`
      + `${estimate.missing ? ` · ${estimate.missing} task${estimate.missing === 1 ? '' : 's'} missing a time reference.` : ''}`;
  },

  /** Live points line on the report form (only when the Owner shows points to employees). */
  renderPointsTotal(tasks, hours) {
    const root = document.getElementById('task-points-total');
    if (!root) return;
    if (!tasks.length) { root.innerHTML = '<span class="muted">Your points will appear as you add key codes.</span>'; return; }
    const result = Store.reportPoints(tasks);
    const target = Number(this.user.targetPointsPerHour) || 60;
    const perfHours = Math.max(0, hours - result.excludedHours);
    const perHour = perfHours > 0 ? result.total / perfHours : 0;
    const ownNote = result.ownMinutes ? (result.mode === 'points'
      ? ` · own tasks: ${U.fmtMinutes(result.ownMinutes)} = ${Math.round(result.ownMinutes)} pts`
      : ` · own tasks: ${U.fmtMinutes(result.ownMinutes)}, left out of your %`) : '';
    root.innerHTML = `<strong>Points so far: ${Math.round(result.total).toLocaleString('en-US')}</strong>`
      + (hours > 0 ? ` · ${U.fmtHours(hours)} reported · about ${Math.round(perHour)} points per hour (${Math.round(perHour / target * 100)}% of your ${target} target)` : ' · enter your hours to see points per hour')
      + ownNote
      + (result.unset ? ` · <span class="text-warn">${result.unset} task${result.unset === 1 ? ' has' : 's have'} no points yet</span>` : '');
  },

  /** Points and performance for one saved report, for the history list. */
  reportScore(report) {
    const result = Store.reportPoints(report.tasks);
    const target = Number(this.user.targetPointsPerHour) || 60;
    const perfHours = Math.max(0, report.hours - result.excludedHours);
    const perf = perfHours > 0 ? result.total / perfHours / target : 0;
    return ` · <b class="history-points">${Math.round(result.total).toLocaleString('en-US')} pts</b> · ${Math.round(perf * 100)}%`;
  },

  renderTaskSuggestions(row, query) {
    const root = row.querySelector('.task-code-suggestions');
    const needle = query.trim().toLowerCase();
    if (!needle) {
      root.hidden = true;
      root.innerHTML = '';
      return;
    }
    const matches = Store.taskCodesFor(this.user)
      .filter((task) => `${task.code} ${task.label}`.toLowerCase().includes(needle))
      .slice(0, 8);
    root.innerHTML = matches.length ? matches.map((task) => `
      <button type="button" class="suggest-item" role="option" data-task-action="select-code" data-task-code="${U.esc(task.code)}">
        <code>${U.esc(task.code)}</code>
      </button>`).join('') : '<div class="suggest-empty">No matching key codes.</div>';
    root.hidden = false;
  },

  /**
   * A report section as a task. A code that isn't in the key-code reference but has a time after it
   * (like "##update-client-sheet 45m") is the employee's own task: { custom: true, minutes, label }.
   */
  taskFromSection(sec) {
    const task = { code: sec.code, qty: sec.qty };
    if (!TASK_CODE_MAP[sec.code] && sec.minutes > 0) {
      Object.assign(task, { custom: true, minutes: sec.minutes, label: U.codeWords(sec.code) });
    }
    return task;
  },

  /** Rebuilds the Key-task summary from the report text. */
  syncFromReport(text) {
    const parsed = U.parseReport(text);
    this.renderTaskRows(parsed.sections.map((sec) => ({
      ...this.taskFromSection(sec), links: sec.links.length, noProof: sec.noProof,
      hasEmail: sec.links.some((item) => U.isEmail(item)),
    })));
  },

  // Kept for older callers: same as syncing from the report.
  mergeDetectedKeyCodes(text) { this.syncFromReport(text); },

  collectTaskSummary() {
    const totals = new Map();
    for (const task of this.readTaskRows()) {
      if (!task.code) continue;
      const code = task.code.trim().toLowerCase();
      const qty = Number(task.qty);
      if (task.noProof || qty === 0) continue;
      if (!/^##[a-z0-9]+(?:-[a-z0-9]+)*$/.test(code) || !Number.isInteger(qty) || qty < 1) return null;
      const prev = totals.get(code);
      totals.set(code, prev ? { ...prev, qty: prev.qty + qty } : { ...task, code, qty });
    }
    return [...totals.values()].map(({ links, noProof, ...task }) => task);
  },

  renderDetectedKeyCodes(text) {
    const root = document.getElementById('detected-key-codes');
    if (!root) return;
    if (!text.trim()) {
      root.innerHTML = '<span class="muted">Upload or paste a report to detect key codes.</span>';
      return;
    }
    const parsed = U.parseReport(text);
    const unassignedNote = parsed.unassigned.length ? `
      <p class="link-warning">${parsed.unassigned.length} link${parsed.unassigned.length === 1 ? ' is' : 's are'} above the first key code, so ${parsed.unassigned.length === 1 ? 'it isn\u2019t' : 'they aren\u2019t'} counted. Move ${parsed.unassigned.length === 1 ? 'it' : 'them'} under a code: <span class="link-list">${parsed.unassigned.slice(0, 3).map((l) => U.esc(l)).join(' · ')}${parsed.unassigned.length > 3 ? ' …' : ''}</span></p>` : '';
    if (!parsed.sections.length) {
      root.innerHTML = `<span class="muted">No key codes found in this report.</span>${unassignedNote}`;
      return;
    }
    root.innerHTML = `${parsed.sections.map((sec) => {
      const info = TASK_CODE_MAP[sec.code];
      const notes = [];
      if (!info && sec.minutes > 0) notes.push(`<b>Own task · ${U.fmtMinutes(sec.minutes)}</b> (not in the key-code reference)`);
      else if (!info) notes.push(`<b class="text-warn">Not in the key-code reference.</b> If it's your own task, add your time after the code, like ${U.esc(sec.code)} 45m`);
      else if (!this.canUseCode(sec.code)) notes.push(`<b class="text-warn">${U.esc(info.department)} code, not your department's</b>`);
      else if (!Store.settings().showPointsToEmployees) notes.push(U.esc(info.label));
      else notes.push(`${U.esc(info.label)} · ${Number(info.points) > 0 ? `${Number(info.points)} pt${Number(info.points) === 1 ? '' : 's'} each` : 'Points not set yet'}`);
      if (sec.fromLinks) notes.push(`<b>${sec.linkTotal === sec.links.length ? `${U.proofWord(sec.links.length, sec.links)} counted` : `${sec.linkTotal} counted from ${U.proofWord(sec.links.length, sec.links)}`}</b>`);
      else notes.push(`<b class="text-warn">No proof: add the link, domain or email under this code${sec.typed ? `, then ${sec.typed} after it (like https://g.page/r/abc - ${sec.typed})` : ''}</b>`);
      if (sec.duplicates.length) notes.push(`<b class="text-warn">${sec.duplicates.length} duplicate${sec.duplicates.length === 1 ? '' : 's'} not counted</b>`);
      if (sec.mismatch) notes.push(`<b class="text-warn">${sec.typed} typed on the code line, ${sec.linkTotal} counted from the links: using ${sec.linkTotal}</b>`);
      return `
        <div class="detected-code-item">
          ${UI.codeChip({ code: sec.code, qty: sec.qty })}
          <span>${notes.join(' · ')}</span>
        </div>`;
    }).join('')}${unassignedNote}`;
  },

  captureDraft() {
    const form = this.form();
    if (!form) return;
    this.draft = {
      start: form.start.value,
      end: form.end.value,
      hours: form.hours.value,
      notes: form.notes.value,
      tasks: this.readTaskRows(),
    };
  },

  syncSpan() {
    const f = this.form();
    if (f.start.value && f.end.value && f.end.value < f.start.value) {
      f.end.value = f.start.value;
    }
  },

  renderReference() {
    const root = document.getElementById('employee-code-reference');
    if (!root) return;
    const query = this.referenceQuery.trim().toLowerCase();
    const mine = Store.taskCodesFor(this.user);
    if (!mine.length) {
      root.innerHTML = `<p class="empty">${U.esc(this.user.dept)} doesn't have key codes yet. Report your hours and work without codes for now; your team lead will add your department's codes.</p>`;
      return;
    }
    const codes = mine.filter((task) =>
      `${task.code} ${task.label} ${task.category}`.toLowerCase().includes(query));
    const categories = [...new Set(codes.map((task) => task.category || 'Other'))];
    root.innerHTML = codes.length ? categories.map((category) => `
      <div class="code-category">
        <h4>${U.esc(category)}</h4>
        ${codes.filter((task) => (task.category || 'Other') === category).map((task) => `
        <article class="employee-code-item">
          <code>${U.esc(task.code)}</code>
          <span>${U.esc(task.label)}${task.proof ? `<small>Proof: ${U.esc(task.proof)}</small>` : ''}</span>
          <strong>${task.referenceMinutes ? `${task.referenceMinutes} min · ${task.ratePerHour || (60 / task.referenceMinutes).toFixed(1)}/hr` : 'Time not set'}</strong>
        </article>`).join('')}
      </div>`).join('') : '<p class="empty">No key codes match your search.</p>';
  },

  renderHistory() {
    const root = document.getElementById('history-report-list');
    if (!root) return;
    const [year, month] = this.historyMonth.split('-').map(Number);
    if (!year || !month) {
      root.innerHTML = '<p class="empty">Choose a month to view reports.</p>';
      return;
    }
    const monthStart = `${this.historyMonth}-01`;
    const monthEnd = U.toISO(new Date(year, month, 0));
    const reports = Store.reports().filter((report) => report.userId === this.user.id
      && report.startDate <= monthEnd && (report.endDate || report.startDate) >= monthStart)
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
    const showPoints = Store.settings().showPointsToEmployees;
    root.innerHTML = reports.length ? reports.map((report) => `
      <article class="history-report">
        <div>
          <strong>${U.fmtReportDate(report)}</strong>
          <span>${Store.reportDays(report).length} day${Store.reportDays(report).length === 1 ? '' : 's'} · ${U.fmtHours(report.hours)}${showPoints ? this.reportScore(report) : ''}</span>
        </div>
        <div class="history-report-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-action="view-history-report" data-id="${U.esc(report.id)}">View report</button>
          <button type="button" class="icon-btn icon-btn-sm" data-action="edit-report" data-id="${U.esc(report.id)}" title="Edit report">✎</button>
          <button type="button" class="icon-btn icon-btn-sm" data-action="delete-report" data-id="${U.esc(report.id)}" title="Delete report">×</button>
        </div>
      </article>`).join('') : '<p class="empty">No reports for this month.</p>';
  },

  formError(msg) {
    const el = this.form().querySelector('.form-error');
    el.textContent = msg;
    el.hidden = !msg;
    return false;
  },

  submit() {
    const f = this.form();
    const start = f.start.value;
    const end = f.end.value;
    const todayISO = U.toISO(U.today());
    if (!start) return this.formError('Please choose a start date.');
    if (!end) return this.formError('Please choose an end date.');
    if (end < start) return this.formError('End date can’t be before the start date.');
    const days = U.daysInRange(start, end);
    const hours = parseFloat(f.hours.value);

    if (end > todayISO) return this.formError('You can’t report for a future date.');
    if (!(hours > 0)) return this.formError('Please enter the hours you worked.');
    if (hours > days.length * APP_CONFIG.maxHoursPerDay) return this.formError(`Hours can’t exceed ${days.length * APP_CONFIG.maxHoursPerDay} for ${days.length} day(s).`);
    const reportText = f.notes.value.trim();
    if (!reportText) return this.formError('Please paste or enter your report.');
    // Every quantity comes from proof (links, domains or emails) under each key code.
    const sections = U.parseReport(reportText).sections;
    const taskMap = new Map(sections.map((sec) => [sec.code, this.taskFromSection(sec)]));

    const unknown = [...taskMap.values()].filter((task) => !TASK_CODE_MAP[task.code] && !task.custom).map((task) => task.code);
    const otherDept = [...taskMap.keys()].filter((code) => TASK_CODE_MAP[code] && !this.canUseCode(code));
    if (otherDept.length) {
      return this.formError(`${otherDept.join(', ')} ${otherDept.length === 1 ? 'belongs' : 'belong'} to another department. Use your department's codes from the key-code reference, or ask your team lead if you did that task.`);
    }
    const noProof = sections.filter((sec) => sec.noProof && (TASK_CODE_MAP[sec.code] || taskMap.get(sec.code).custom)).map((sec) => sec.code);
    if (noProof.length) {
      return this.formError(`Add proof for ${noProof.join(', ')}: paste the link, domain or email under the code, then the number after it if you did it more than once, like https://g.page/r/abc - 20.`);
    }
    if (unknown.length) {
      return this.formError(`${unknown.join(', ')} ${unknown.length === 1 ? 'is' : 'are'} not in the key-code reference. Fix the spelling, or if it's your own task, add your time after the code, like ${unknown[0]} 45m.`);
    }

    const clash = Store.reports().find((r) => r.userId === this.user.id && r.id !== this.editingId
      && Store.reportDays(r).some((d) => days.includes(d)));
    if (clash) return this.formError(`You already reported for ${U.fmtReportDate(clash)}. Edit that report instead.`);

    const payload = {
      startDate: start,
      endDate: end,
      hours: Math.round(hours * 100) / 100,
      tasks: [...taskMap.values()],
      notes: reportText,
    };

    this.formError('');
    const estimate = Store.estimateTaskMinutes(payload.tasks).minutes;
    if (estimate > payload.hours * 60) {
      UI.confirm(`Your tasks add up to <b>${this.formatTaskMinutes(estimate)}</b> of standard time, but you logged <b>${this.formatTaskMinutes(payload.hours * 60)}</b>. Please check the quantities. If they're correct, you can still submit — the report will be flagged for owner review.`,
        () => this.saveReport(payload, start), 'Submit anyway');
      return;
    }
    this.saveReport(payload, start);
  },

  saveReport(payload, start) {
    if (this.editingId) {
      Store.updateReport(this.editingId, payload);
      UI.toast('Report updated.');
    } else {
      Store.addReport({ id: U.uid('r'), userId: this.user.id, createdAt: Date.now(), ...payload });
      UI.toast(`Report submitted: ${U.fmtHours(payload.hours)} on ${U.fmtReportDate(payload)}.`);
    }
    this.editingId = null;
    this.draft = null;
    this.week = U.weekStart(U.parse(start));
    this.historyMonth = start.slice(0, 7);
    this.render();
  },

  startEdit(id) {
    const r = Store.reports().find((x) => x.id === id);
    if (!r) return;
    this.editingId = id;
    this.draft = null;
    this.page = 'submit-report';
    this.render();
    const f = this.form();
    f.start.value = r.startDate;
    f.end.value = r.endDate || r.startDate;
    f.hours.value = r.hours;
    f.notes.value = r.notes || '';
    this.syncFromReport(r.notes || '');
    this.renderDetectedKeyCodes(f.notes.value);
    this.syncSpan();
    document.getElementById('report-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  },

  cancelEdit() {
    this.editingId = null;
    this.draft = null;
    this.render();
  },

  viewHistoryReport(id) {
    const report = Store.reports().find((item) => item.id === id && item.userId === this.user.id);
    if (!report) return;
    UI.modal('Past report', `
      <div class="history-detail">
        <div class="history-detail-meta">
          <strong>${U.fmtReportDate(report)}</strong>
          <span>${Store.reportDays(report).length} day${Store.reportDays(report).length === 1 ? '' : 's'} · ${U.fmtHours(report.hours)}</span>
        </div>
        <h4>Key task summary</h4>
        ${UI.reportTaskSummary(report.tasks, { points: Store.settings().showPointsToEmployees })}
        ${UI.reportLinks(report.notes)}
        <h4>Full report</h4>
        <p class="history-detail-text">${U.esc(report.notes || 'No report text was saved.')}</p>
      </div>`, { wide: true });
  },

  /* ---------- Events (delegated, bound once) ---------- */
  bind(el) {
    el.addEventListener('click', (e) => {
      const scopeBtn = e.target.closest('[data-board-scope]');
      if (scopeBtn) {
        e.preventDefault();
        this.boardScope = scopeBtn.dataset.boardScope;
        this.render();
        return;
      }
      const t = e.target.closest('[data-week],[data-action],[data-task-action],#cancel-edit,[data-nav]');
      if (!t) return;

      if (t.hasAttribute('data-nav')) {
        e.preventDefault();
        const page = t.dataset.page;
        if (page && page !== this.page) {
          if (this.page === 'submit-report' && !this.editingId) this.captureDraft();
          this.page = page;
          this.render();
        }
      } else if (t.dataset.week !== undefined) {
        const step = Number(t.dataset.week);
        this.week = step === 0 ? U.weekStart(U.today()) : U.addDays(this.week, step * 7);
        this.captureDraft();
        this.render();
      } else if (t.dataset.action === 'logout') {
        Auth.logout();
      } else if (t.dataset.action === 'edit-report') {
        this.startEdit(t.dataset.id);
      } else if (t.dataset.action === 'delete-report') {
        UI.confirm('Delete this report? This can’t be undone.', () => {
          Store.deleteReport(t.dataset.id);
          if (this.editingId === t.dataset.id) this.editingId = null;
          this.render();
          UI.toast('Report deleted.');
        }, 'Delete');
      } else if (t.dataset.action === 'view-history-report') {
        this.viewHistoryReport(t.dataset.id);
      } else if (t.dataset.taskAction === 'import-detected') {
        this.mergeDetectedKeyCodes(this.form().notes.value);
      } else if (t.id === 'cancel-edit') {
        this.cancelEdit();
      }
    });

    el.addEventListener('change', (e) => {
      if (e.target.name === 'start' || e.target.name === 'end') this.syncSpan();
      if (e.target.id === 'report-file') {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!file.type.startsWith('text/') && !file.name.toLowerCase().endsWith('.txt')) {
          this.formError('Please upload a text (.txt) file.');
          e.target.value = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          const text = String(reader.result || '');
          document.getElementById('report-text').value = text;
          this.syncFromReport(text);
          this.renderDetectedKeyCodes(text);
          this.formError('');
          UI.toast(`Loaded ${file.name}`);
        };
        reader.onerror = () => this.formError('The report file could not be read.');
        reader.readAsText(file);
      }
    });

    el.addEventListener('input', (e) => {
      // An old error message goes away as soon as the report is being fixed.
      if (e.target.closest && e.target.closest('#report-card form') && e.target.type !== 'file') this.formError('');
      if (e.target.id === 'report-text') {
        this.renderDetectedKeyCodes(e.target.value);
        clearTimeout(this.syncTimer);
        const text = e.target.value;
        this.syncTimer = setTimeout(() => this.syncFromReport(text), 350);
      }
      if (e.target.name === 'hours') this.renderTaskTimeEstimate();
      if (e.target.id === 'employee-code-filter') {
        this.referenceQuery = e.target.value;
        this.renderReference();
      }
    });

    el.addEventListener('change', (e) => {
      if (e.target.id === 'history-month') {
        this.historyMonth = e.target.value;
        this.renderHistory();
      }
    });

    el.addEventListener('submit', (e) => {
      if (e.target.id === 'report-form') {
        e.preventDefault();
        this.submit();
      }
    });
  },
};

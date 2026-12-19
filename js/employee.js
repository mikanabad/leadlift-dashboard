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
    const peers = Store.users().filter((p) => p.role === 'employee' && p.dept === u.dept)
      .map((p) => ({ id: p.id, h: Store.weeklyHours(p.id, ws) }))
      .sort((a, b) => b.h - a.h);
    const rank = peers.findIndex((p) => p.id === u.id) + 1;

    el.innerHTML = `
      <div class="dashboard-shell">
      ${UI.sidebar(u, [
        { page: 'overview', href: '#employee-overview', icon: '⌂', label: 'Overview' },
        { page: 'submit-report', href: '#report-card', icon: '＋', label: 'Submit report' },
        { page: 'view-report', href: '#report-history', icon: '▤', label: 'View report' },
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
          ${UI.kpi('Department rank', total > 0 ? `#${rank}<small> of ${peers.length}</small>` : '—', 'by hours this week')}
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
                  <div><h3>Key-task summary</h3><p class="muted">Fills in from your report. Codes with links are counted for you; for other tasks, type a code and its quantity.</p></div>
                  <button type="button" class="btn btn-ghost btn-sm" data-task-action="add">Add task</button>
                </div>
                <div class="table-wrap">
                  <table class="table report-task-table">
                    <thead><tr><th>Key code</th><th>Task</th><th class="num">Quantity</th><th aria-label="Actions"></th></tr></thead>
                    <tbody id="report-task-rows"></tbody>
                  </table>
                </div>
                <p id="task-time-estimate" class="task-time-estimate muted" aria-live="polite"></p>
              </section>

              <div class="report-entry">
                <label class="field">
                  <span>Upload report file</span>
                  <input id="report-file" type="file" accept=".txt,text/plain">
                </label>
                <label class="field">
                  <span>Report</span>
                  <textarea id="report-text" name="notes" rows="10" placeholder="##iformative&#10;https://www.yelp.com/biz/your-client&#10;https://www.manta.com/c/your-client&#10;&#10;##gmb-review-replied&#10;https://g.page/r/abc/review"></textarea>
                </label>
                <div class="detected-code-section">
                  <strong>Key codes found in report</strong>
                  <p class="muted">Put each key code on its own line and paste its links under it. Every link counts as 1 until the next code. The summary table fills in automatically.</p>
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
              <div><h2>Key-code reference</h2><p class="muted">Use these codes in your report. Times are reference estimates.</p></div>
            </div>
            <input id="employee-code-filter" type="search" placeholder="Search key codes…" value="${U.esc(this.referenceQuery)}">
            <div id="employee-code-reference" class="employee-code-reference"></div>
          </section>
          </div>
        </section>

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
    this.renderTaskRows(this.draft && Array.isArray(this.draft.tasks) ? this.draft.tasks : []);
    this.renderDetectedKeyCodes(this.form().notes.value);
    this.syncSpan();
    this.renderReference();
    this.renderHistory();
  },

  /* ---------- Form helpers ---------- */
  form() { return document.getElementById('report-form'); },

  readTaskRows() {
    const root = document.getElementById('report-task-rows');
    if (!root) return [];
    return [...root.querySelectorAll('[data-task-row]')].map((row) => ({
      code: row.querySelector('[name="taskCode"]').value,
      qty: row.querySelector('[name="taskQty"]').value,
      fromLinks: row.dataset.fromLinks === '1',
    }));
  },

  renderTaskRows(tasks) {
    const root = document.getElementById('report-task-rows');
    if (!root) return;
    root.innerHTML = tasks.length ? tasks.map((task, index) => {
      return `
        <tr data-task-row ${task.fromLinks ? 'data-from-links="1"' : ''}>
          <td>
            <div class="task-code-picker">
              <input name="taskCode" type="text" value="${U.esc(task.code || '')}" placeholder="e.g. ##business-hours" autocomplete="off" aria-label="Key code" aria-autocomplete="list">
              <div class="task-code-suggestions" role="listbox" hidden></div>
            </div>
          </td>
          <td><span class="report-task-label" data-task-label></span>${task.fromLinks ? `<span class="link-count-note">Counted from ${U.esc(task.qty)} link${Number(task.qty) === 1 ? '' : 's'} in your report</span>` : ''}</td>
          <td class="num"><input name="taskQty" type="number" min="1" step="1" value="${U.esc(task.qty ?? 1)}" aria-label="Task quantity" ${task.fromLinks ? 'readonly title="Counted from the links under this code in your report. Add or remove links to change it."' : ''}></td>
          <td><button type="button" class="icon-btn icon-btn-sm" data-task-action="remove" data-task-index="${index}" aria-label="Remove task">×</button></td>
        </tr>`;
    }).join('') : '<tr><td colspan="4" class="empty">No key tasks added. Select Add task to start.</td></tr>';
    root.querySelectorAll('[data-task-row]').forEach((row) => this.updateTaskLabel(row));
    this.renderTaskTimeEstimate();
  },

  updateTaskLabel(row) {
    const code = row.querySelector('[name="taskCode"]').value.trim().toLowerCase();
    const task = TASK_CODE_MAP[code];
    const label = row.querySelector('[data-task-label]');
    label.textContent = task ? task.label : code ? 'No matching task in reference' : 'Task name appears when a code matches';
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
      .map((task) => ({ code: task.code.trim().toLowerCase(), qty: Number(task.qty) }));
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

  renderTaskSuggestions(row, query) {
    const root = row.querySelector('.task-code-suggestions');
    const needle = query.trim().toLowerCase();
    if (!needle) {
      root.hidden = true;
      root.innerHTML = '';
      return;
    }
    const matches = Store.taskCodes()
      .filter((task) => task.code.toLowerCase().includes(needle))
      .slice(0, 8);
    root.innerHTML = matches.length ? matches.map((task) => `
      <button type="button" class="suggest-item" role="option" data-task-action="select-code" data-task-code="${U.esc(task.code)}">
        <code>${U.esc(task.code)}</code>
      </button>`).join('') : '<div class="suggest-empty">No matching key codes.</div>';
    root.hidden = false;
  },

  addTaskRow() {
    const tasks = this.readTaskRows();
    tasks.push({ code: '', qty: 1 });
    this.renderTaskRows(tasks);
    document.querySelector('#report-task-rows [data-task-row]:last-child [name="taskCode"]').focus();
  },

  /**
   * Keeps the Key-task summary in step with the report text:
   * codes with links get their quantity from the link count (locked);
   * codes without links are added once and stay editable.
   */
  syncFromReport(text) {
    const parsed = U.parseReport(text);
    const tasks = this.readTaskRows();
    const byCode = (code) => tasks.find((task) => task.code.trim().toLowerCase() === code);
    parsed.sections.forEach((sec) => {
      const row = byCode(sec.code);
      if (sec.fromLinks) {
        if (row) { row.qty = sec.qty; row.fromLinks = true; } else tasks.push({ code: sec.code, qty: sec.qty, fromLinks: true });
      } else if (!row) {
        tasks.push({ code: sec.code, qty: sec.qty, fromLinks: false });
      } else if (row.fromLinks) {
        row.fromLinks = false; // links were removed: the number is editable again
      }
    });
    // A code whose links were deleted from the report entirely goes back to editable.
    tasks.forEach((task) => {
      if (task.fromLinks && !parsed.sections.some((sec) => sec.fromLinks && sec.code === task.code.trim().toLowerCase())) task.fromLinks = false;
    });
    this.renderTaskRows(tasks);
  },

  // Kept for older callers: same as syncing from the report.
  mergeDetectedKeyCodes(text) { this.syncFromReport(text); },

  collectTaskSummary() {
    const totals = new Map();
    for (const task of this.readTaskRows()) {
      if (!task.code) continue;
      const code = task.code.trim().toLowerCase();
      const qty = Number(task.qty);
      if (!/^##[a-z0-9]+(?:-[a-z0-9]+)*$/.test(code) || !Number.isInteger(qty) || qty < 1) return null;
      totals.set(code, (totals.get(code) || 0) + qty);
    }
    return [...totals].map(([code, qty]) => ({ code, qty }));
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
      if (!info) notes.push('<b class="text-warn">Not in the key-code reference</b>');
      else notes.push(`${U.esc(info.label)} · ${info.referenceMinutes ? `${info.referenceMinutes} pt${Number(info.referenceMinutes) === 1 ? '' : 's'} each` : 'Points not set'}`);
      if (sec.fromLinks) notes.push(`<b>${sec.links.length} link${sec.links.length === 1 ? '' : 's'} counted</b>`);
      if (sec.duplicates.length) notes.push(`<b class="text-warn">${sec.duplicates.length} duplicate${sec.duplicates.length === 1 ? '' : 's'} not counted</b>`);
      if (sec.mismatch) notes.push(`<b class="text-warn">x${sec.typed} typed, ${sec.links.length} link${sec.links.length === 1 ? '' : 's'} found: using ${sec.links.length}</b>`);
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
    const codes = Store.taskCodes().filter((task) =>
      `${task.code} ${task.label} ${task.category}`.toLowerCase().includes(query));
    root.innerHTML = codes.length ? codes.map((task) => `
      <article class="employee-code-item">
        <code>${U.esc(task.code)}</code>
      <span>${U.esc(task.label)}<small>${U.esc(task.category)}${task.proof ? ` · Proof: ${U.esc(task.proof)}` : ''}</small></span>
      <strong>${task.referenceMinutes ? `${task.referenceMinutes} min · ${task.ratePerHour || (60 / task.referenceMinutes).toFixed(1)}/hr` : 'Time not set'}</strong>
      </article>`).join('') : '<p class="empty">No key codes match your search.</p>';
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
    root.innerHTML = reports.length ? reports.map((report) => `
      <article class="history-report">
        <div>
          <strong>${U.fmtReportDate(report)}</strong>
          <span>${Store.reportDays(report).length} day${Store.reportDays(report).length === 1 ? '' : 's'} · ${U.fmtHours(report.hours)}</span>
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
    const taskSummary = this.collectTaskSummary();
    if (!taskSummary) return this.formError('Enter a valid ##key-code and a whole quantity of 1 or more for each task.');
    const taskMap = new Map(taskSummary.map((task) => [task.code, task]));
    U.parseReport(reportText).sections.forEach((sec) => {
      // Links decide the quantity; codes without links keep the number in the summary table.
      if (sec.fromLinks || !taskMap.has(sec.code)) taskMap.set(sec.code, { code: sec.code, qty: sec.qty });
    });

    const unknown = [...taskMap.keys()].filter((code) => !TASK_CODE_MAP[code]);
    if (unknown.length) {
      return this.formError(`${unknown.join(', ')} ${unknown.length === 1 ? 'is' : 'are'} not in the key-code reference. Fix the spelling, remove ${unknown.length === 1 ? 'it' : 'them'} from the table and report text, or ask an admin to add ${unknown.length === 1 ? 'it' : 'them'}.`);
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
    this.renderTaskRows(r.tasks && r.tasks.length ? r.tasks.map((t) => ({ ...t })) : []);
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
        ${UI.reportTaskSummary(report.tasks)}
        ${UI.reportLinks(report.notes)}
        <h4>Full report</h4>
        <p class="history-detail-text">${U.esc(report.notes || 'No report text was saved.')}</p>
      </div>`, { wide: true });
  },

  /* ---------- Events (delegated, bound once) ---------- */
  bind(el) {
    el.addEventListener('click', (e) => {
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
      } else if (t.dataset.taskAction === 'add') {
        this.addTaskRow();
      } else if (t.dataset.taskAction === 'remove') {
        const tasks = this.readTaskRows();
        tasks.splice(Number(t.dataset.taskIndex), 1);
        this.renderTaskRows(tasks);
      } else if (t.dataset.taskAction === 'select-code') {
        const row = t.closest('[data-task-row]');
        const input = row.querySelector('[name="taskCode"]');
        input.value = t.dataset.taskCode;
        this.updateTaskLabel(row);
        this.renderTaskSuggestions(row, '');
        this.renderTaskTimeEstimate();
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
      if (e.target.id === 'report-text') {
        this.renderDetectedKeyCodes(e.target.value);
        clearTimeout(this.syncTimer);
        const text = e.target.value;
        this.syncTimer = setTimeout(() => this.syncFromReport(text), 350);
      }
      if (e.target.name === 'taskCode') {
        const row = e.target.closest('[data-task-row]');
        this.updateTaskLabel(row);
        this.renderTaskSuggestions(row, e.target.value);
        this.renderTaskTimeEstimate();
      }
      if (e.target.name === 'taskQty' || e.target.name === 'hours') this.renderTaskTimeEstimate();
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

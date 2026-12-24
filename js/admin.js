/* =========================================================
   Team Lead screen (role id 'admin')
   One shared account per department. A Team Lead sees only their own
   department: its employees, reports, teams, team board and key codes,
   whichever team they lead.
   - Top performer in the department for the selected week
   - Department leaderboard
   - Individual employee reports (click any employee)
   - All reports table with filters + CSV export
   ========================================================= */

const Admin = {
  user: null,
  week: null,
  page: 'overview',
  filters: { emp: 'all', q: '' },

  mount(user) {
    this.user = user;
    if (!this.week) this.week = U.weekStart(U.today());
    this.page = 'overview';
    this.filters = { emp: 'all', q: '' };
    const el = document.getElementById('admin-view');
    el.hidden = false;
    if (!el.dataset.bound) { this.bind(el); el.dataset.bound = '1'; }
    this.render();
  },

  /** The Team Lead's department. Everything on this screen is limited to it. */
  dept() {
    return (this.user && this.user.dept) || '';
  },

  /** Employees of the Team Lead's department only. */
  employees() {
    const dept = this.dept();
    return Store.users().filter((u) => u.role === 'employee' && u.dept === dept);
  },

  /** True when a person belongs to this Team Lead's department. */
  inDept(userId) {
    const u = Store.getUser(userId);
    return !!u && u.role === 'employee' && u.dept === this.dept();
  },

  /** Whoever is signed in now: the Owner may open anyone, a Team Lead only people in their department. */
  viewerMaySee(userId) {
    const viewer = Auth.current();
    if (!viewer || viewer.role === 'owner') return !!viewer;
    const person = Store.getUser(userId);
    return viewer.role === 'admin' && !!person && person.role === 'employee' && person.dept === viewer.dept;
  },

  /** Key codes this Team Lead sees: their department's, plus codes set to "All departments". */
  codes() {
    return Store.taskCodesFor(this.user);
  },

  render() {
    const el = document.getElementById('admin-view');
    const ws = this.week;
    const myDept = this.dept();
    const departments = myDept ? [myDept] : [];
    const departmentPages = departments.map((dept, index) => ({
      dept,
      page: `department-${index}`,
      section: `team-department-${index}`,
    }));
    const rows = this.employees().map((e) => ({
      user: e,
      hours: Store.weeklyHours(e.id, ws),
      reports: Store.reportsInWeek(e.id, ws),
    }));
    const directoryRows = rows.slice().sort((a, b) => U.compareEmploymentTenure(a.user, b.user));
    const weekReports = Store.reportsInWeek(null, ws).filter((r) => this.inDept(r.userId));
    const totalHours = rows.reduce((s, r) => s + r.hours, 0);
    const active = rows.filter((r) => r.reports.length).length;

    el.innerHTML = `
      <div class="dashboard-shell">
      ${UI.sidebar(this.user, [
        { page: 'overview', href: '#admin-overview', icon: '⌂', label: 'Overview', short: 'Home' },
        { page: 'employees', href: '#admin-employees', icon: '♙', label: 'Employees', short: 'People' },
        { page: 'organization', href: '#admin-organization', icon: '♧', label: 'Teams', short: 'Teams' },
        { page: 'team-board', href: '#admin-team-board', icon: '★', label: 'Team board', short: 'Board' },
        ...departmentPages.map((department) => ({
          page: department.page, href: `#${department.section}`, icon: '◫', label: department.dept,
        })),
        { page: 'key-codes', href: '#admin-key-codes', icon: '⌘', label: 'Key codes', short: 'Codes' },
      ], this.page)}
      <div class="dashboard-main">
      ${UI.topbar(this.user)}
      <main class="container">
        <section id="admin-overview" class="dashboard-section" ${this.page !== 'overview' ? 'hidden' : ''}>
        <div class="page-head">
          <div>
            <span class="eyebrow">Team Lead view · ${U.esc(myDept)}</span>
            <h1>${U.esc(myDept)} overview</h1>
            <p class="muted">Weekly hours, team activity and reports for your department only.</p>
          </div>
          ${UI.weekPicker(ws)}
        </div>

        <div class="kpi-grid">
          ${UI.kpi('Total team hours', U.fmtHours(totalHours), `${rows.length} employees`)}
          ${UI.kpi('Reports submitted', weekReports.length, 'this week')}
          ${UI.kpi('Active employees', `${active}/${rows.length}`, 'reported at least once')}
          ${UI.kpi('Key codes', this.codes().length, 'for your department')}
        </div>

        ${this.overviewVisualizations(rows, weekReports, ws, { departments, codeCount: this.codes().length })}

        <div class="team-overview-grid">
          ${departmentPages.map((department) => this.teamOverview(
            department.dept,
            rows.filter((r) => r.user.dept === department.dept),
            department,
          )).join('')}
        </div>

        <section class="card" id="admin-reports">
          <div class="card-head">
            <div>
              <h2>${U.esc(myDept)} reports this week</h2>
              <p class="muted">Select an employee to review their reports.</p>
            </div>
            <button class="btn btn-ghost btn-sm" data-action="export-csv">Export CSV</button>
          </div>
          <div class="filters">
            <select id="f-emp">
              <option value="all">All employees</option>
              ${this.employees().map((e) => `<option value="${e.id}" ${this.filters.emp === e.id ? 'selected' : ''}>${U.esc(e.name)}</option>`).join('')}
            </select>
            <input id="f-q" type="search" placeholder="Search employee or key code…" value="${U.esc(this.filters.q)}">
          </div>
          <div class="table-wrap">
            <table class="table admin-report-table">
              <colgroup>
                <col class="admin-report-employee-col">
                <col class="admin-report-department-col">
                <col class="admin-report-date-col">
                <col class="admin-report-hours-col">
                <col class="admin-report-codes-col">
              </colgroup>
              <thead><tr><th>Employee</th><th>Department</th><th>Date(s)</th><th class="num">Hours</th><th>Key codes</th></tr></thead>
              <tbody id="reports-tbody"></tbody>
            </table>
          </div>
        </section>

        </section>

        <section class="card dashboard-section" id="admin-employees" ${this.page !== 'employees' ? 'hidden' : ''}>
          <div class="card-head">
            <div><h2>${U.esc(myDept)} employees</h2><p class="muted">Everyone in your department, sorted by company start date, longest-serving first. Open an employee to review their reports.</p></div>
          </div>
          <div class="employee-directory">
            ${directoryRows.length ? directoryRows.map((row) => `
              <button class="employee-directory-item" data-emp="${row.user.id}">
                ${UI.avatar(row.user)}
                <span class="employee-directory-info">
                  <strong>${U.esc(row.user.name)} ${UI.employmentTag(row.user)}</strong>
                  <span>${U.esc(row.user.dept)} · ${U.esc(row.user.email)}</span>
                  <span class="employee-tenure">${U.esc(U.employmentSummary(row.user.startDate))}</span>
                </span>
                <span class="employee-directory-stats">${U.fmtHours(row.hours)} · ${row.reports.length} reports</span>
              </button>`).join('') : '<p class="empty">No employees yet.</p>'}
          </div>
        </section>

        ${this.page === 'organization' ? this.organizationPage() : ''}
        ${this.page === 'team-board' ? Owner.boardPage(departments, this.week, 'admin-team-board') : ''}

        ${departmentPages.map((department) => `
          <section class="dashboard-section" id="${department.section}" ${this.page !== department.page ? 'hidden' : ''}>
            ${this.deptPanel(department.dept, rows.filter((r) => r.user.dept === department.dept))}
          </section>`).join('')}

        <section class="card dashboard-section" id="admin-key-codes" ${this.page !== 'key-codes' ? 'hidden' : ''}>
          <div class="card-head">
            <div><h2>${U.esc(myDept)} key codes</h2><p class="muted">Your department's codes, which your employees use in their reports. You can add and edit codes for ${U.esc(myDept)}; codes set to "All departments" are shown for reference. Only the Owner sets points.</p></div>
            <button class="btn btn-primary btn-sm" data-action="add-task-code">Add key code</button>
          </div>
          <div class="code-filters code-filters-single">
            <input id="task-code-query" type="search" placeholder="Search key codes…">
          </div>
          <div id="admin-task-codes" class="admin-task-codes"></div>
        </section>
      </main>
      </div>
      </div>`;

    this.renderTable();
    this.renderTaskCodes();
  },

  /** Departments & teams: the same page and rules as the Owner's (see Owner.organizationSection). */
  organizationPage() {
    Owner.week = Owner.week || this.week;
    const dept = this.dept();
    const employees = this.employees();
    return Owner.organizationSection(dept ? [dept] : [], employees,
      Owner.allTeamStats().filter((st) => st.team.department === dept), {
        sectionId: 'admin-organization', hidden: false, showPerformance: false, canAddDepartment: false,
      });
  },

  teamOverview(dept, rows, department) {
    const hours = rows.reduce((sum, row) => sum + row.hours, 0);
    const active = rows.filter((row) => row.reports.length).length;
    const top = rows.slice().sort((a, b) => b.hours - a.hours)[0];
    return `
      <a class="team-overview-card" href="#${department.section}" data-open-page="${department.page}">
        <span class="eyebrow">${U.esc(dept)}</span>
        <strong class="team-overview-hours">${U.fmtHours(hours)}</strong>
        <span class="muted">${active} of ${rows.length} active employees</span>
        <span class="team-overview-leader">${top && top.hours ? `Leading: ${U.esc(top.user.name)} · ${U.fmtHours(top.hours)}` : 'No reports yet this week'}</span>
      </a>`;
  },

  /** Shared with the Owner. A Team Lead passes { departments: [their department], codeCount }. */
  overviewVisualizations(rows, weekReports, weekStart, { departments = Store.departments(), codeCount = Store.taskCodes().length } = {}) {
    const days = [...Array(7)].map((_, i) => U.toISO(U.addDays(weekStart, i)));
    const isCurrent = U.isCurrentWeek(weekStart);
    const todayIndex = isCurrent ? U.today().getDay() : -1;
    const dailyHours = Array(7).fill(0);
    rows.forEach(({ user }) => {
      Store.dailyHours(user.id, weekStart).forEach((hours, i) => { dailyHours[i] += hours; });
    });
    // A multi-day report counts on every day it covers.
    const dailyReports = days.map((day) => weekReports.filter((r) => Store.reportDays(r).includes(day)).length);
    const elapsedDays = isCurrent ? todayIndex + 1 : 7;
    const avgDaily = dailyHours.slice(0, elapsedDays).reduce((a, b) => a + b, 0) / elapsedDays;
    const busiest = dailyHours.indexOf(Math.max(...dailyHours));
    const maxDailyHours = Math.max(1, ...dailyHours);

    const teams = departments.map((dept) => {
      const members = rows.filter((row) => row.user.dept === dept);
      const hours = members.reduce((sum, row) => sum + row.hours, 0);
      const active = members.filter((row) => row.reports.length).length;
      const leader = members.slice().sort((a, b) => b.hours - a.hours)[0];
      return { dept, hours, active, count: members.length, leader, perMember: members.length ? hours / members.length : 0 };
    });
    const single = departments.length === 1;
    const maxTeamHours = Math.max(1, ...teams.map((team) => team.hours));
    const byPerMember = teams.filter((t) => t.count).sort((a, b) => b.perMember - a.perMember);
    const teamNote = byPerMember.length > 1 && byPerMember[0].perMember - byPerMember[byPerMember.length - 1].perMember >= 1
      ? `${U.esc(byPerMember[0].dept)} logs about <b>${U.fmtHours(byPerMember[0].perMember - byPerMember[byPerMember.length - 1].perMember)} more per member</b> than ${U.esc(byPerMember[byPerMember.length - 1].dept)}.`
      : '';

    const sortedEmployees = rows.slice().sort((a, b) => b.hours - a.hours);
    const maxEmployeeHours = Math.max(1, ...sortedEmployees.map((row) => row.hours));
    const sortedHours = sortedEmployees.map((r) => r.hours).sort((a, b) => a - b);
    const medianHours = sortedHours.length ? sortedHours[Math.floor(sortedHours.length / 2)] : 0;

    // Rank by standard time spent (quantity × reference minutes), so quick 1-minute tasks don't crowd out real work.
    const keyCodeTotals = Store.taskTotals(weekReports).map((task) => ({
      ...task, minutes: task.qty * (Number(TASK_CODE_MAP[task.code]?.referenceMinutes) || 0),
    })).sort((a, b) => b.minutes - a.minutes || b.qty - a.qty);
    const visibleKeyCodes = keyCodeTotals.slice(0, 6);
    const maxKeyCodeMinutes = Math.max(1, ...visibleKeyCodes.map((task) => task.minutes));

    return `
      <section class="overview-visualizations" aria-label="Weekly data visualizations">
        <article class="card overview-chart-card">
          <div class="overview-chart-head">
            <div><h2>Daily activity</h2><p class="muted">Team hours per day · dashed line = ${U.fmtHours(avgDaily)} daily average${dailyHours[busiest] ? ` · busiest ${U.DAY_LABELS[busiest]}` : ''}</p></div>
          </div>
          <div class="overview-day-chart">
            ${days.map((day, i) => {
              const future = isCurrent && i > todayIndex;
              return `
              <div class="overview-day ${i === todayIndex ? 'is-today' : ''} ${future ? 'is-future' : ''}">
                <div class="overview-day-values">
                  <strong>${future ? '&nbsp;' : U.fmtHours(dailyHours[i])}</strong>
                </div>
                <div class="overview-day-track" role="img" aria-label="${U.DAY_LABELS[i]}: ${U.fmtHours(dailyHours[i])}, ${dailyReports[i]} reports">
                  <div class="overview-day-bar" style="height:${(dailyHours[i] / maxDailyHours) * 100}%"></div>
                  ${avgDaily > 0 ? `<i class="overview-avg-mark" style="bottom:${(avgDaily / maxDailyHours) * 100}%"></i>` : ''}
                </div>
                <span class="overview-day-label">${U.DAY_LABELS[i]}${i === todayIndex ? ' · today' : ''}</span>
                <div class="overview-day-values"><span>${future ? '—' : `${dailyReports[i]} report${dailyReports[i] === 1 ? '' : 's'}`}</span></div>
              </div>`;
            }).join('')}
          </div>
        </article>

        <article class="card overview-chart-card">
          <div class="overview-chart-head">
            <div><h2>${single ? 'Department hours' : 'Hours by department'}</h2><p class="muted">${single ? 'Total, per member, and who is leading this week' : 'Team sizes differ, so compare hours per member'}</p></div>
          </div>
          <div class="overview-bar-list overview-department-list">
            ${teams.map((team) => `
              <div class="overview-bar-item">
                <div class="overview-bar-label">
                  <strong>${U.esc(team.dept)}</strong>
                  <span><b>${U.fmtHours(team.hours)}</b></span>
                </div>
                <div class="overview-bar-track" role="img" aria-label="${U.esc(team.dept)}: ${U.fmtHours(team.hours)}">
                  <div class="overview-bar-fill" style="width:${(team.hours / maxTeamHours) * 100}%"></div>
                </div>
                <div class="overview-dept-stats">
                  <div><span>Per member</span><b>${U.fmtHours(team.perMember)}</b></div>
                  <div><span>Active</span><b>${team.active}/${team.count}</b></div>
                  <div><span>Leading</span><b>${team.leader && team.leader.hours ? U.esc(team.leader.user.name) : '—'}</b></div>
                </div>
              </div>`).join('')}
            ${teamNote ? `<p class="overview-note">${teamNote}</p>` : ''}
          </div>
        </article>

        <article class="card overview-chart-card">
          <div class="overview-chart-head">
            <div><h2>Employee activity</h2><p class="muted">Weekly hours ${single ? 'in your department' : 'across all departments'} · median ${U.fmtHours(medianHours)}</p></div>
          </div>
          <div class="overview-bar-list overview-employee-list">
            ${sortedEmployees.length ? sortedEmployees.map((row, i) => {
              const low = medianHours > 0 && row.hours < medianHours / 2;
              return `
              <div class="overview-bar-item ${low ? 'is-low' : ''}">
                <div class="overview-bar-label">
                  <strong><span class="overview-rank">${i + 1}</span>${U.esc(row.user.name)}<span class="overview-dept-tag">${U.esc(String(row.user.dept || '').replace(/ Team$/, ''))}</span>${low ? '<span class="overview-flag">Low hours</span>' : ''}</strong>
                  <span><b>${U.fmtHours(row.hours)}</b> · ${row.reports.length} report${row.reports.length === 1 ? '' : 's'}</span>
                </div>
                <div class="overview-bar-track" role="img" aria-label="${U.esc(row.user.name)}: ${U.fmtHours(row.hours)}, ${row.reports.length} reports">
                  <div class="overview-bar-fill" style="width:${(row.hours / maxEmployeeHours) * 100}%"></div>
                </div>
              </div>`;
            }).join('') : '<p class="empty">No employees to display.</p>'}
          </div>
        </article>

        <article class="card overview-chart-card">
          <div class="overview-chart-head">
            <div>
              <h2>Key-code usage</h2>
              <p class="muted">Top ${visibleKeyCodes.length || 'six'} by standard time · ${keyCodeTotals.length} of ${codeCount} codes used this week</p>
            </div>
          </div>
          ${visibleKeyCodes.length ? `
            <div class="overview-bar-list overview-code-list">
              ${visibleKeyCodes.map((task) => `
                <div class="overview-bar-item">
                  <div class="overview-bar-label">
                    <strong><code>${U.esc(task.code)}</code><span class="overview-code-label">${U.esc(TASK_CODE_MAP[task.code]?.label || `Own task · ${U.codeWords(task.code)}`)}</span></strong>
                    <span><b>${U.fmtHours(task.minutes / 60)}</b> · ${task.qty} done</span>
                  </div>
                  <div class="overview-bar-track" role="img" aria-label="${U.esc(task.code)}: ${U.fmtHours(task.minutes / 60)}, ${task.qty} done">
                    <div class="overview-bar-fill" style="width:${(task.minutes / maxKeyCodeMinutes) * 100}%"></div>
                  </div>
                </div>`).join('')}
            </div>` : '<p class="empty">No key codes used this week.</p>'}
        </article>
      </section>`;
  },

  deptPanel(dept, rows) {
    rows.sort((a, b) => b.hours - a.hours);
    const total = rows.reduce((s, r) => s + r.hours, 0);
    const top = rows[0] && rows[0].hours > 0 ? rows[0] : null;
    const tied = top && rows.filter((r) => Math.abs(r.hours - top.hours) < 0.001).length > 1;
    const max = Math.max(1, ...rows.map((r) => r.hours));

    const hero = top ? `
      <button class="top-performer" data-emp="${top.user.id}">
        <div class="crown">★</div>
        ${UI.avatar(top.user, 'lg')}
        <div class="tp-info">
          <span class="eyebrow">${tied ? 'Tied for most hours' : 'Most hours this week'}</span>
          <strong>${U.esc(top.user.name)}</strong>
          <span class="muted">${top.reports.length} reports · ${Store.taskTotals(top.reports).reduce((s, t) => s + t.qty, 0)} tasks</span>
        </div>
        <div class="tp-hours">${U.fmtHours(top.hours)}</div>
      </button>` : '<div class="empty">No hours reported yet this week.</div>';

    return `
      <section class="card dept-card">
        <div class="card-head">
          <div>
            <h2>${dept}</h2>
            <p class="muted">${rows.length} members · ${U.fmtHours(total)} total</p>
          </div>
        </div>
        ${hero}
        <ol class="leaderboard">
          ${rows.length ? rows.map((r, i) => `
            <li>
              <button class="lb-row" data-emp="${r.user.id}">
                <span class="lb-rank">${i + 1}</span>
                ${UI.avatar(r.user)}
                <div class="lb-main">
                  <div class="lb-top"><strong>${U.esc(r.user.name)}</strong><span>${U.fmtHours(r.hours)}</span></div>
                  <div class="lb-bar"><div style="width:${(r.hours / max) * 100}%"></div></div>
                </div>
                <span class="lb-go">›</span>
              </button>
            </li>`).join('') : '<li class="empty">No employees in this department yet.</li>'}
        </ol>
      </section>`;
  },

  renderTaskCodes() {
    const root = document.getElementById('admin-task-codes');
    if (!root) return;
    const query = (document.getElementById('task-code-query')?.value || '').trim().toLowerCase();
    const dept = this.dept();
    const codes = this.codes().filter((task) =>
      `${task.code} ${task.label} ${task.category}`.toLowerCase().includes(query));
    root.innerHTML = Admin.codeGroups(codes, { departments: [dept], query, item: (task) => `
      <article class="admin-task-code">
        <div>
          <code>${U.esc(task.code)}</code>
          <strong>${U.esc(task.label)}</strong>
          <span>${task.referenceMinutes ? `${task.referenceMinutes} min · ${task.ratePerHour || (60 / task.referenceMinutes).toFixed(1)}/hr` : 'Reference time not set'}${task.proof ? ` · Proof: ${U.esc(task.proof)}` : ''}</span>
        </div>
        ${task.department === dept ? `<button type="button" class="btn btn-ghost btn-sm" data-edit-task-code="${U.esc(task.code)}">Edit</button>`
          : '<span class="code-readonly">All departments</span>'}
      </article>` });
  },

  /**
   * Key codes under a heading per department, then per category. Also used by the Owner's points table.
   * item(task) returns one code's HTML; wrap(html) wraps a category's items (for tables).
   */
  codeGroups(codes, { only = '', query = '', item, wrap = (html) => html, departments: list = Store.departments() }) {
    const departments = [...list, ''];
    const html = departments.filter((d) => !only || d === only).map((dept) => {
      const inDept = codes.filter((task) => (task.department || '') === dept);
      const title = dept || 'All departments';
      if (!inDept.length) {
        return dept && !query ? `<div class="code-dept"><h3>${U.esc(title)} <span>0 codes</span></h3>
          <p class="empty">No key codes for this department yet.</p></div>` : '';
      }
      const categories = [...new Set(inDept.map((task) => task.category || 'Other'))];
      return `<div class="code-dept">
        <h3>${U.esc(title)} <span>${inDept.length} code${inDept.length === 1 ? '' : 's'}</span></h3>
        ${categories.map((category) => `<div class="code-category"><h4>${U.esc(category)}</h4>
          ${wrap(inDept.filter((task) => (task.category || 'Other') === category).map(item).join(''))}</div>`).join('')}
      </div>`;
    }).join('');
    return html || '<p class="empty">No key codes match your search.</p>';
  },

  editTaskCode(originalCode = '') {
    const current = originalCode ? TASK_CODE_MAP[originalCode] : null;
    if (originalCode && !current) {
      UI.toast('That key code no longer exists.', 'error');
      return;
    }
    const dept = this.dept();
    if (current && current.department !== dept) {
      UI.toast(`Only ${current.department || 'the Owner'} can edit this key code.`, 'error');
      return;
    }
    const body = UI.modal(current ? 'Edit key code' : 'Add key code', `
      <form id="task-code-form" class="report-form" novalidate>
        <label class="field"><span>Key code</span><input name="code" value="${U.esc(current?.code || '##')}" placeholder="##task-code" required></label>
        <label class="field"><span>Task name</span><input name="label" value="${U.esc(current?.label || '')}" required></label>
        <label class="field"><span>Department</span><input value="${U.esc(dept)}" readonly>
          <input type="hidden" name="department" value="${U.esc(dept)}"></label>
        <label class="field"><span>Category</span><input name="category" value="${U.esc(current?.category || '')}" placeholder="e.g. GMB setup" required></label>
        <label class="field"><span>Reference time (minutes, optional)</span><input name="referenceMinutes" type="number" min="0.1" step="0.1" value="${current?.referenceMinutes || (current?.referenceHours ? current.referenceHours * 60 : '')}" placeholder="e.g. 5"></label>
        <label class="field"><span>Expected tasks per hour (optional)</span><input name="ratePerHour" type="number" min="0.1" step="0.1" value="${current?.ratePerHour || ''}" placeholder="e.g. 12"></label>
        <label class="field"><span>Proof to provide</span><input name="proof" value="${U.esc(current?.proof || '')}" placeholder="e.g. Live URL"></label>
        <p class="form-error" hidden></p>
        <div class="form-actions"><button class="btn btn-primary" type="submit">${current ? 'Save changes' : 'Add key code'}</button></div>
      </form>`);
    const form = body.querySelector('#task-code-form');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const code = form.elements.code.value.trim().toLowerCase();
      const label = form.elements.label.value.trim();
      const category = form.elements.category.value.trim();
      const department = dept; // a Team Lead adds and edits codes for their own department only
      const referenceMinutes = form.elements.referenceMinutes.value === '' ? null : Number(form.elements.referenceMinutes.value);
      const ratePerHour = form.elements.ratePerHour.value === '' ? null : Number(form.elements.ratePerHour.value);
      const proof = form.elements.proof.value.trim();
      const error = form.querySelector('.form-error');
      const setError = (message) => { error.textContent = message; error.hidden = false; };
      if (!/^##[a-z0-9]+(?:-[a-z0-9]+)*$/.test(code)) return setError('Use a code like ##site-launched (letters, numbers and hyphens).');
      if (!label || !category) return setError('Enter both a task name and category.');
      if (referenceMinutes != null && !(referenceMinutes > 0 && Number.isFinite(referenceMinutes))) return setError('Reference time must be greater than zero, or left empty.');
      if (ratePerHour != null && !(ratePerHour > 0 && Number.isFinite(ratePerHour))) return setError('Expected tasks per hour must be greater than zero, or left empty.');
      // Points are not touched here: only the Owner sets points (Bonus page). A new code starts with none.
      if (!Store.saveTaskCode({
        code,
        label,
        department,
        category,
        referenceMinutes,
        referenceHours: referenceMinutes == null ? null : referenceMinutes / 60,
        ratePerHour,
        proof,
        ...(current ? {} : { points: 0 }),
      }, originalCode)) {
        return setError('That key code already exists.');
      }
      UI.closeModal();
      this.render();
      UI.toast(current ? 'Key code updated.' : 'Key code added.');
    });
  },

  filteredReports() {
    const { emp, q } = this.filters;
    const needle = q.trim().toLowerCase();
    return Store.reportsInWeek(null, this.week).filter((r) => {
      const u = Store.getUser(r.userId);
      if (!u || !this.inDept(u.id)) return false;
      if (emp !== 'all' && u.id !== emp) return false;
      if (needle) {
        const hay = [u.name, ...r.tasks.map((t) => `${t.code} ${TASK_CODE_MAP[t.code]?.label || ''}`)].join(' ').toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  },

  renderTable() {
    const tbody = document.getElementById('reports-tbody');
    const list = this.filteredReports();
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty">No reports match these filters.</td></tr>';
      return;
    }
    tbody.innerHTML = list.map((r) => {
      const u = Store.getUser(r.userId);
      const shown = r.tasks.slice(0, 2).map(UI.codeChip).join('');
      const more = r.tasks.length > 2 ? `<span class="chip chip-more">+${r.tasks.length - 2}</span>` : '';
      return `
        <tr>
          <td><button class="link admin-report-employee" data-emp="${u.id}">${U.esc(u.name)}</button></td>
          <td><span class="dept-tag">${U.esc(u.dept)}</span></td>
          <td class="nowrap">${U.fmtReportDate(r)}</td>
          <td class="num"><b>${U.fmtHours(r.hours)}</b></td>
          <td><div class="chips">${shown}${more}</div></td>
        </tr>`;
    }).join('');
  },

  openEmployee(id) {
    const e = Store.getUser(id);
    if (!e) return;
    // A Team Lead opens only people in their own department (the Owner opens anyone).
    if (!Admin.viewerMaySee(id)) return;
    const ws = this.week;
    const daily = Store.dailyHours(id, ws);
    const total = daily.reduce((a, b) => a + b, 0);
    const weekReports = Store.reportsInWeek(id, ws);
    const allReports = Store.reports().filter((report) => report.userId === id)
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
    const totals = Store.taskTotals(weekReports);
    const todayIndex = U.isCurrentWeek(ws) ? U.today().getDay() : -1;

    const body = UI.modal(`${U.esc(e.name)}`, `
      <div class="emp-head">
        ${UI.avatar(e, 'lg')}
        <div>
          <strong>${U.esc(e.name)} ${UI.employmentTag(e)}</strong>
          <span class="muted">${U.esc(e.dept)} · ${U.esc(Store.employment(e).label)} · ${U.esc(e.email)}</span>
          <span class="faint">${U.fmtWeek(ws)}</span>
        </div>
      </div>
      <div class="kpi-grid kpi-grid-3">
        ${UI.kpi('Hours this week', U.fmtHours(total), '')}
        ${UI.kpi('Reports this week', weekReports.length)}
        ${UI.kpi('Tasks logged', totals.reduce((s, t) => s + t.qty, 0))}
      </div>
      <div class="modal-grid">
        <div class="card card-inner">
          <h4>Daily hours</h4>
          ${UI.dayChart(daily, { todayIndex })}
        </div>
        <div class="card card-inner">
          <h4>Task breakdown</h4>
          ${UI.taskSummary(totals)}
        </div>
      </div>
      <h4 class="section-title">Report history</h4>
      <div class="history-report-list">
        ${allReports.length ? allReports.map((r) => `
          <article class="history-report">
            <div>
              <button type="button" class="link history-report-date" data-view-employee-report="${U.esc(r.id)}">${U.fmtReportDate(r)}</button>
              <span>${Store.reportDays(r).length} day${Store.reportDays(r).length === 1 ? '' : 's'} · ${U.fmtHours(r.hours)}</span>
            </div>
            <div class="history-report-actions">
              <button type="button" class="btn btn-ghost btn-sm" data-view-employee-report="${U.esc(r.id)}">View report</button>
            </div>
          </article>`).join('') : '<p class="empty">No reports yet.</p>'}
      </div>`, { wide: true });

    body.addEventListener('click', (event) => {
      const button = event.target.closest('[data-view-employee-report]');
      if (button) this.viewEmployeeReport(id, button.dataset.viewEmployeeReport);
    });
  },

  viewEmployeeReport(userId, reportId) {
    const report = Store.reports().find((item) => item.id === reportId && item.userId === userId);
    if (!report) return;
    if (!Admin.viewerMaySee(userId)) return;
    UI.modal(`Report · ${U.fmtReportDate(report)}`, `
      <div class="history-detail">
        <div class="history-detail-meta">
          <strong>${U.fmtReportDate(report)}</strong>
          <span>${Store.reportDays(report).length} day${Store.reportDays(report).length === 1 ? '' : 's'} · ${U.fmtHours(report.hours)}</span>
        </div>
        <h4>Key task summary</h4>
        ${UI.reportTaskSummary(report.tasks, { points: true })}
        ${UI.reportLinks(report.notes)}
        <h4>Full report</h4>
        <p class="history-detail-text">${U.esc(report.notes || 'No report text was saved for this date.')}</p>
      </div>`, { wide: true });
  },

  exportCSV() {
    const list = this.filteredReports();
    const rows = [['Employee', 'Email', 'Department', 'Start date', 'End date', 'Hours', 'Key codes', 'Report']];
    list.forEach((r) => {
      const u = Store.getUser(r.userId);
      rows.push([u.name, u.email, u.dept, r.startDate, r.endDate || r.startDate, r.hours,
        r.tasks.map((t) => `${t.code} x${t.qty}`).join('; '), r.notes || '']);
    });
    const csv = rows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `leadlift-reports-${U.toISO(this.week)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  },

  bind(el) {
    el.addEventListener('click', (e) => {
      const t = e.target.closest('[data-week],[data-emp],[data-action],[data-nav],[data-edit-task-code],.team-overview-card');
      if (t && t.dataset.action === 'edit-team') {
        Owner.editingTeamId = t.dataset.teamId;
        this.page = 'organization';
        this.render();
        Owner.focusTeamForm();
        return;
      }
      if (t && t.dataset.action === 'cancel-team-edit') {
        Owner.editingTeamId = '';
        this.render();
        document.querySelector('#admin-organization .owner-team-directory')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (!t) return;
      if (t.hasAttribute('data-nav') || t.classList.contains('team-overview-card')) {
        e.preventDefault();
        const page = t.dataset.page || t.dataset.openPage;
        if (page && page !== this.page) {
          this.page = page;
          this.render();
        }
      } else if (t.dataset.week !== undefined) {
        const step = Number(t.dataset.week);
        this.week = step === 0 ? U.weekStart(U.today()) : U.addDays(this.week, step * 7);
        this.render();
      } else if (t.dataset.emp) {
        this.openEmployee(t.dataset.emp);
      } else if (t.dataset.action === 'logout') {
        Auth.logout();
      } else if (t.dataset.action === 'export-csv') {
        this.exportCSV();
      } else if (t.dataset.action === 'add-task-code') {
        this.editTaskCode();
      } else if (t.dataset.editTaskCode) {
        this.editTaskCode(t.dataset.editTaskCode);
      } else if (t.dataset.action === 'reset-demo') {
        UI.confirm('Reset all accounts and reports back to the demo data? Anything added will be erased.', () => {
          const me = this.user.id;
          Store.resetDemo();
          Store.setSession(Store.getUser(me) ? me : 'u_admin');
          this.user = Store.getUser(Store.getSession().userId);
          this.render();
          UI.toast('Demo data restored.');
        }, 'Reset');
      }
    });

    el.addEventListener('change', (e) => {
      if (e.target.id === 'owner-team-department') Owner.refreshTeamOptions();
      if (e.target.id === 'manager-board-select') { Owner.boardKey = e.target.value; this.render(); }
      if (e.target.id === 'owner-team-leader') Owner.refreshTeamName();
      if (e.target.id === 'f-emp') { this.filters.emp = e.target.value; this.renderTable(); }
    });
    el.addEventListener('submit', (e) => {
      if (e.target.id === 'owner-department-form') { e.preventDefault(); Owner.addDepartment(e.target, () => this.render()); }
      if (e.target.id === 'owner-team-form') { e.preventDefault(); Owner.saveTeam(e.target, () => this.render()); }
    });
    el.addEventListener('input', (e) => {
      if (e.target.id === 'f-q') { this.filters.q = e.target.value; this.renderTable(); }
      if (e.target.id === 'task-code-query') this.renderTaskCodes();
    });
  },
};

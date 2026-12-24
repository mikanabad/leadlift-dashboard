/* =========================================================
   Owner dashboard: organization, team performance and bonuses
   ========================================================= */

const Owner = {
  user: null,
  week: null,
  page: 'overview',
  selectedTeamId: '',
  editingTeamId: '',
  bonusDept: '', // '' = all employees, otherwise a department name

  mount(user) {
    this.user = user;
    this.week = this.week || U.weekStart(U.today());
    this.page = 'overview';
    const el = document.getElementById('owner-view');
    el.hidden = false;
    if (!el.dataset.bound) { this.bind(el); el.dataset.bound = '1'; }
    this.render();
  },

  employees() {
    return Store.users().filter((user) => user.role === 'employee');
  },

  /** Hours, points and performance for one employee in one Sunday–Saturday week (default: the selected week). */
  statsFor(user, week = this.week || U.weekStart(U.today())) {
    const weekStart = U.toISO(week);
    const weekEnd = U.toISO(U.addDays(week, 6));
    let hours = 0;       // all hours reported (used for pay and bonuses)
    let perfHours = 0;   // hours used for performance: own-task time is left out when the Owner chose that
    let ownMinutes = 0;
    let points = 0;
    Store.reports().filter((report) => report.userId === user.id).forEach((report) => {
      const days = Store.reportDays(report);
      const daysInWeek = days.filter((day) => day >= weekStart && day <= weekEnd).length;
      if (!daysInWeek || !days.length) return;
      const share = daysInWeek / days.length;
      const value = Store.reportPoints(report.tasks);
      const reportHours = Number(report.hours) || 0;
      hours += reportHours * share;
      perfHours += Math.max(0, reportHours - value.excludedHours) * share;
      ownMinutes += value.ownMinutes * share;
      points += value.total * share;
    });
    const target = Number(user.targetPointsPerHour) || 60;
    const hourlyWage = Number(user.hourlyWage) || 0;
    const bonusRate = Number(user.bonusRate) || 0;
    const pointsPerHour = perfHours > 0 ? points / perfHours : 0;
    const rawPerformance = target > 0 ? pointsPerHour / target : 0;
    const cap = Number(APP_CONFIG.performanceCap) || 1;
    return {
      user,
      hours,
      perfHours,
      ownMinutes,
      points,
      pointsPerHour,
      target,
      rawPerformance,
      // Bonuses use the capped value, so typing extra task quantities can't raise pay past the cap.
      performance: Math.min(rawPerformance, cap),
      capped: rawPerformance > cap,
      ownBonus: hours * hourlyWage * bonusRate / 100,
      hourlyWage,
      bonusRate,
    };
  },

  teamStats(team) {
    const employees = this.employees();
    const leaderUser = employees.find((user) => user.id === team.leaderId);
    const memberUsers = employees.filter((user) => (team.memberIds || []).includes(user.id) && user.id !== team.leaderId);
    const leader = leaderUser ? this.statsFor(leaderUser) : null;
    const members = memberUsers.map((user) => this.statsFor(user));
    const everyone = [...(leader ? [leader] : []), ...members];
    const totalHours = everyone.reduce((sum, item) => sum + item.hours, 0);
    const teamPerformance = totalHours
      ? everyone.reduce((sum, item) => sum + item.performance * item.hours, 0) / totalHours
      : 0;
    const memberHours = members.reduce((sum, item) => sum + item.hours, 0);
    const memberPerformance = memberHours
      ? members.reduce((sum, item) => sum + item.performance * item.hours, 0) / memberHours
      : 0;
    const leaderBonus = leader
      ? leader.ownBonus + leader.hours * leader.hourlyWage * leader.bonusRate / 100 * memberPerformance
      : 0;
    return {
      team,
      leader,
      members,
      everyone,
      totalHours,
      totalPoints: everyone.reduce((sum, item) => sum + item.points, 0),
      teamPerformance,
      memberPerformance,
      leaderBonus,
    };
  },

  allTeamStats() {
    return Store.teams().map((team) => this.teamStats(team));
  },

  /** Bonus totals for one department ('' = everyone): own bonuses + the team-leader extra. */
  bonusSummary(dept, stats) {
    const people = this.employees().filter((user) => !dept || user.dept === dept).map((user) => this.statsFor(user));
    const hours = people.reduce((sum, p) => sum + p.hours, 0);
    const points = people.reduce((sum, p) => sum + p.points, 0);
    const own = people.reduce((sum, p) => sum + p.ownBonus, 0);
    const leaderExtra = this.staffedTeams(stats).filter((st) => !dept || st.team.department === dept)
      .reduce((sum, st) => sum + (st.leader ? st.leaderBonus - st.leader.ownBonus : 0), 0);
    return {
      count: people.length,
      hours,
      points,
      performance: hours ? people.reduce((sum, p) => sum + p.performance * p.hours, 0) / hours : 0,
      own,
      leaderExtra,
      total: own + leaderExtra,
    };
  },

  formatMoney(value) {
    return `${APP_CONFIG.currencySymbol || ''}${(Number(value) || 0).toFixed(2)}`;
  },

  formatPercent(value) {
    return `${(value * 100).toFixed(1)}%`;
  },

  render() {
    const el = document.getElementById('owner-view');
    const employees = this.employees();
    const departments = Store.departments();
    const teams = Store.teams();
    const stats = this.allTeamStats();
    const weekStart = this.week;
    const weekReports = Store.reportsInWeek(null, weekStart);
    const employeeRows = employees.map((user) => ({
      user,
      hours: Store.weeklyHours(user.id, weekStart),
      reports: Store.reportsInWeek(user.id, weekStart),
    }));
    const directoryRows = employeeRows.slice()
      .sort((a, b) => U.compareEmploymentTenure(a.user, b.user));
    const totalHours = employees.reduce((sum, user) => sum + this.statsFor(user).hours, 0);
    const totalPoints = employees.reduce((sum, user) => sum + this.statsFor(user).points, 0);
    if (this.bonusDept && !departments.includes(this.bonusDept)) this.bonusDept = '';
    const bonusDept = this.bonusDept;
    const bonusEmployees = bonusDept ? employees.filter((e) => e.dept === bonusDept) : employees;
    const bonusReports = bonusDept ? weekReports.filter((r) => Store.getUser(r.userId)?.dept === bonusDept) : weekReports;
    const bonusStats = bonusDept ? stats.filter((st) => st.team.department === bonusDept) : stats;
    const bonusScope = this.bonusSummary(bonusDept, stats);
    const bonusMenu = [
      { label: 'All employees', dept: '', meta: this.formatMoney(this.bonusSummary('', stats).total) },
      ...departments.map((d) => ({ label: d, dept: d, meta: this.formatMoney(this.bonusSummary(d, stats).total) })),
    ];
    const selectedTeam = teams.find((team) => team.id === this.selectedTeamId) || teams[0];
    if (selectedTeam) this.selectedTeamId = selectedTeam.id;

    el.innerHTML = `
      <div class="dashboard-shell">
      ${UI.sidebar(this.user, [
        { page: 'overview', href: '#owner-overview', icon: '⌂', label: 'Overview', short: 'Home' },
        { page: 'employees', href: '#owner-employees', icon: '♙', label: 'All employees', short: 'People' },
        { page: 'organization', href: '#owner-organization', icon: '♧', label: 'Departments & teams', short: 'Teams' },
        { page: 'team-performance', href: '#owner-team-performance', icon: '◫', label: 'Team performance', short: 'Results' },
        { page: 'team-board', href: '#owner-team-board', icon: '★', label: 'Team board', short: 'Board' },
        { page: 'bonus', href: '#owner-bonus', icon: '％', label: 'Bonus',
          subTitle: 'Bonus by department · this week',
          children: bonusMenu.map((m) => ({
            label: m.label, meta: m.meta, active: this.page === 'bonus' && bonusDept === m.dept,
            attrs: `data-bonus-dept="${U.esc(m.dept)}"`,
          })) },
      ], this.page)}
      <div class="dashboard-main">
      ${UI.topbar(this.user)}
      <main class="container">
        <section id="owner-overview" class="dashboard-section" ${this.page !== 'overview' ? 'hidden' : ''}>
          <div class="page-head">
            <div>
              <span class="eyebrow">Owner dashboard</span>
              <h1>Company overview</h1>
              <p class="muted">Performance and reporting across all departments.</p>
            </div>
            ${UI.weekPicker(weekStart)}
          </div>
          <div class="kpi-grid">
            ${UI.kpi('Team hours', U.fmtHours(totalHours), 'selected week')}
            ${UI.kpi('Estimated task time', U.fmtHours(totalPoints / 60), 'selected week')}
            ${UI.kpi('Reports submitted', weekReports.length, 'selected week')}
            ${UI.kpi('Departments & teams', `${departments.length} / ${this.staffedTeams(stats).length}`, 'organization')}
          </div>
          ${Admin.overviewVisualizations(employeeRows, weekReports, weekStart)}
          <section class="card">
            <div class="card-head">
              <div><h2>Team performance</h2><p class="muted">Ranked by hours-weighted estimated task time against logged hours.</p></div>
              <button type="button" class="btn btn-ghost btn-sm" data-nav="team-performance">View all teams</button>
            </div>
            ${this.renderTeamRankings(stats)}
          </section>
          <section class="card">
            <div class="card-head"><div><h2>Department overview</h2><p class="muted">Weekly employee activity by department.</p></div></div>
            <div class="owner-department-grid">
              ${departments.map((department) => {
                const people = employees.filter((employee) => employee.dept === department);
                const hours = people.reduce((sum, person) => sum + this.statsFor(person).hours, 0);
                const active = people.filter((person) => this.statsFor(person).hours > 0).length;
                return `<article class="owner-department-card">
                  <span class="eyebrow">${U.esc(department)}</span>
                  <strong>${U.fmtHours(hours)}</strong>
                  <span class="muted">${active} of ${people.length} employees active</span>
                </article>`;
              }).join('')}
            </div>
          </section>
        </section>

        <section id="owner-employees" class="card dashboard-section" ${this.page !== 'employees' ? 'hidden' : ''}>
          <div class="card-head">
            <div><h2>All employees</h2><p class="muted">Sorted by company start date, longest-serving first. Open an employee to review their weekly activity and report history.</p></div>
          </div>
          <div class="employee-directory">
            ${directoryRows.length ? directoryRows.map((row) => `
              <button class="employee-directory-item" data-emp="${U.esc(row.user.id)}">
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

        ${this.organizationSection(departments, employees, stats, { sectionId: 'owner-organization', hidden: this.page !== 'organization', showPerformance: true, showBoardSettings: true })}

        ${this.page === 'team-board' ? this.boardPage(departments) : ''}

        <section id="owner-team-performance" class="dashboard-section" ${this.page !== 'team-performance' ? 'hidden' : ''}>
          <div class="page-head">
            <div><span class="eyebrow">Team performance</span><h1>Team overview</h1><p class="muted">Compare each employee's reference task time with their reported hours.</p></div>
            ${UI.weekPicker(weekStart)}
          </div>
          <section class="card">
            <div class="card-head owner-team-select-head">
              <div><h2>Select a team</h2><p class="muted">${selectedTeam ? U.esc(selectedTeam.department) : 'Create a team to see its performance.'}</p></div>
              ${teams.length ? `<select class="owner-team-select" id="owner-team-select" aria-label="Select team">
                ${teams.map((team) => `<option value="${U.esc(team.id)}" ${selectedTeam && team.id === selectedTeam.id ? 'selected' : ''}>${U.esc(team.department)} · ${U.esc(team.name)}</option>`).join('')}
              </select>` : '<button type="button" class="btn btn-primary btn-sm" data-nav="organization">Create a team</button>'}
            </div>
            ${selectedTeam ? this.renderSelectedTeam(this.teamStats(selectedTeam)) : '<p class="empty">No teams have been created yet.</p>'}
          </section>
          <section class="card">
            <div class="card-head"><div><h2>Department rankings</h2><p class="muted">Teams ranked by weighted performance for the selected week.</p></div></div>
            ${this.renderTeamRankings(stats)}
          </section>
        </section>

        <section id="owner-bonus" class="dashboard-section" ${this.page !== 'bonus' ? 'hidden' : ''}>
          <div class="page-head">
            <div><span class="eyebrow">Bonus</span><h1>${bonusDept ? U.esc(bonusDept) : 'All employees'}</h1><p class="muted">Points, performance and bonuses ${bonusDept ? 'for this department' : 'for every department'}. Set points per key task, targets, wages and bonus percentages.</p></div>
            ${UI.weekPicker(weekStart)}
          </div>
          <div class="bonus-tabs" role="tablist" aria-label="Bonus by department">
            ${bonusMenu.map((m) => `<a class="bonus-tab ${bonusDept === m.dept ? 'active' : ''}" role="tab" aria-selected="${bonusDept === m.dept}" href="#owner-bonus" data-nav data-page="bonus" data-bonus-dept="${U.esc(m.dept)}">${U.esc(m.label)} <b>${m.meta}</b></a>`).join('')}
          </div>
          <div class="kpi-grid">
            ${UI.kpi('Employees', bonusScope.count, bonusDept ? 'in this department' : 'all departments')}
            ${UI.kpi('Points earned', Math.round(bonusScope.points).toLocaleString('en-US'), `${U.fmtHours(bonusScope.hours)} logged`)}
            ${UI.kpi('Average performance', this.formatPercent(bonusScope.performance), 'weighted by hours')}
            ${UI.kpi('Total bonuses', this.formatMoney(bonusScope.total), `${this.formatMoney(bonusScope.own)} own + ${this.formatMoney(bonusScope.leaderExtra)} leader`)}
          </div>
          <section class="card owner-formula-note">
            <strong>Calculation</strong>
            <p>Performance = points per hour divided by that person’s target. Own bonus = hours × hourly wage × the bonus percentage. A team lead earns their own bonus plus a bonus on the hours-weighted average performance of their members, so the amount does not grow just because the team is bigger.</p>
          </section>
          <section class="card">
            <div class="card-head"><div><h2>Report workload checks</h2><p class="muted">Reports where key-code reference time exceeds entered work hours.</p></div></div>
            ${this.renderWorkloadChecks(bonusReports)}
          </section>
          <section class="card">
            <div class="card-head"><div><h2>Points per key task</h2><p class="muted">Grouped by department. Employees earn these points for every task they report. 1 point = 1 standard minute of work, so a task worth 5 points takes about 5 minutes. Changing a value here updates every employee's performance % and bonus.</p></div></div>
            <form id="owner-points-visibility" class="board-settings">
              <label class="check"><input type="checkbox" name="showPointsToEmployees" ${Store.settings().showPointsToEmployees ? 'checked' : ''}> <span><b>Show points to employees</b><small>Employees see points per report while writing it, in View report and in each report's key-task summary. Turn this on once points are set for every key code.</small></span></label>
              <label class="field own-task-mode"><span><b>Employees' own tasks</b> (a code not in the reference, with their own time, like <code>##update-client-sheet 45m</code>)</span>
                <select name="customTaskMode">
                  <option value="exclude" ${Store.settings().customTaskMode !== 'points' ? 'selected' : ''}>Don't lower performance: their time is left out of performance</option>
                  <option value="points" ${Store.settings().customTaskMode === 'points' ? 'selected' : ''}>Count as points: 1 point per minute</option>
                </select>
              </label>
            </form>
            ${this.renderTaskPoints(bonusDept)}
          </section>
          <section class="card">
            <div class="card-head"><div><h2>Employee targets & rates</h2><p class="muted">Target is the points an employee should earn per logged hour (default 60 = 100%). Points and performance below are for the selected week. Bonus percentage is 0–100. New employees start at ${this.formatMoney(APP_CONFIG.defaultHourlyWage)}/hour; changes here are kept.</p></div></div>
            ${this.renderEmployeeSettings(bonusEmployees)}
          </section>
          <section class="card">
            <div class="card-head"><div><h2>Team bonus ranking</h2><p class="muted">Lead bonus includes their own bonus and the team performance component.</p></div></div>
            ${this.renderBonusRankings(bonusStats)}
          </section>
        </section>
      </main>
      </div>
      </div>`;
  },

  boardKey: '',

  /** Team board for managers: pick any team or department. Shared by the Owner and Team Lead screens. */
  boardPage(departments, week = this.week, id = 'owner-team-board') {
    // A Team Lead passes only their own department, so only its teams are offered.
    const teams = this.staffedTeams(this.allTeamStats()).map((st) => st.team)
      .filter((t) => departments.includes(t.department));
    const options = [
      ...teams.map((t) => ({ key: `team:${t.id}`, label: `${t.department} · ${t.name}` })),
      ...departments.map((d) => ({ key: `dept:${d}`, label: `${d} · whole department` })),
    ];
    if (!options.some((o) => o.key === this.boardKey)) this.boardKey = options[0] ? options[0].key : '';
    const [kind, ...rest] = this.boardKey.split(':');
    const value = rest.join(':');
    const team = kind === 'team' ? teams.find((t) => t.id === value) : null;
    const picker = `<label class="field board-picker"><span>Show</span><select id="manager-board-select">
      ${options.map((o) => `<option value="${U.esc(o.key)}" ${o.key === this.boardKey ? 'selected' : ''}>${U.esc(o.label)}</option>`).join('')}
    </select></label>`;
    return Employee.teamBoard({ manager: true, team, dept: kind === 'dept' ? value : null, week, picker, id });
  },

  /** Departments & teams page. Shared by the Owner and Team Lead screens (a Team Lead gets only their department). */
  organizationSection(departments, employees, stats, { sectionId, hidden, showPerformance, showBoardSettings = false, canAddDepartment = true }) {
    const editingName = this.editingTeamId ? (Store.teams().find((t) => t.id === this.editingTeamId)?.name || 'team') : '';
    return `
        <section id="${sectionId}" class="dashboard-section org-section" ${hidden ? 'hidden' : ''}>
          <div class="page-head">
            <div><span class="eyebrow">Organization</span><h1>${canAddDepartment ? 'Departments & teams' : `${U.esc(departments[0] || '')} teams`}</h1><p class="muted">${canAddDepartment ? 'Create departments, then assign each team\'s leader and members.' : 'Create and edit the teams in your department, and set each team\'s leader and members.'}</p></div>
          </div>
          <div class="owner-management-grid ${canAddDepartment ? '' : 'is-single'}">
            ${canAddDepartment ? `<section class="card">
              <div class="card-head"><div><h2>Add department</h2><p class="muted">New departments are shared with employee signup, Team Lead sign-up and the Owner's views.</p></div></div>
              <form id="owner-department-form" novalidate>
                <label class="field"><span>Department name</span><input name="department" maxlength="60" placeholder="Review Management" required></label>
                <p class="form-error" hidden></p>
                <div class="form-actions"><button class="btn btn-primary" type="submit">Add department</button></div>
              </form>
            </section>` : ''}
            <section class="card">
              <div class="card-head"><div><h2>${editingName ? `Edit ${U.esc(editingName)}` : 'Create team'}</h2><p class="muted">${editingName ? 'Change the leader or members, then select Save team.' : 'Each team needs one leader and at least one member.'}</p></div></div>
              ${this.renderTeamForm(departments, employees)}
            </section>
          </div>
          ${showBoardSettings ? (() => {
            const st = Store.settings();
            return `<section class="card">
            <div class="card-head"><div><h2>Employee team board</h2><p class="muted">A page where employees compare weekly performance and hours with their team. Wages and bonuses are never shown there.</p></div></div>
            <form id="owner-board-settings" class="board-settings">
              <label class="check"><input type="checkbox" name="teamBoard" ${st.teamBoard ? 'checked' : ''}> <span><b>Show the Team board to employees</b><small>Adds "Team board" to every employee's sidebar.</small></span></label>
              <label class="check"><input type="checkbox" name="teamBoardNames" ${st.teamBoardNames ? 'checked' : ''} ${st.teamBoard ? '' : 'disabled'}> <span><b>Show teammates' names</b><small>When off, others appear as "Teammate A, B…". Everyone still sees themselves.</small></span></label>
            </form>
          </section>`;
          })() : ''}
          <section class="card">
            <div class="card-head"><div><h2>Current teams</h2><p class="muted">Teams are grouped by department. New departments appear here when added.</p></div></div>
            ${this.renderTeamDirectory(stats, showPerformance, departments)}
          </section>
        </section>`;
  },

  /** After the edit button: scroll to the team form and highlight it. */
  focusTeamForm() {
    const formCard = document.getElementById('owner-team-form')?.closest('.card');
    if (!formCard) return;
    formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    formCard.classList.add('is-editing');
    setTimeout(() => formCard.classList.remove('is-editing'), 1600);
    document.getElementById('owner-team-leader')?.focus({ preventScroll: true });
  },

  /** Teams with no leader and no members have nothing to rank. */
  staffedTeams(teamStats) {
    return teamStats.filter((stat) => stat.everyone.length > 0);
  },

  renderTeamRankings(allStats) {
    const teamStats = this.staffedTeams(allStats);
    if (!teamStats.length) return '<p class="empty">Create a team to compare performance.</p>';
    const groups = Store.departments().map((department) => ({
      department,
      teams: teamStats.filter((stat) => stat.team.department === department)
        .sort((a, b) => b.teamPerformance - a.teamPerformance),
    })).filter((group) => group.teams.length);
    return groups.map((group) => `<section class="owner-ranking-group">
      <h3>${U.esc(group.department)}</h3>
      ${group.teams.some((stat) => stat.everyone.some((person) => person.target > 0 && person.hours > 0 && person.points > 0))
        ? '' : '<p class="muted small">Set employee targets and reference task times to enable meaningful performance rankings.</p>'}
      <div class="table-wrap"><table class="table owner-table owner-team-ranking">
        <colgroup><col><col><col><col><col><col></colgroup>
        <thead><tr><th>Rank</th><th>Team</th><th>Leader</th><th class="num">Logged hours</th><th class="num">Estimated task time</th><th class="num">Performance</th></tr></thead>
        <tbody>${group.teams.map((stat, index) => `
          <tr>
            <td>${index === 0 && group.teams.some((team) => team.everyone.some((person) => person.target > 0 && person.hours > 0 && person.points > 0))
              ? '<span class="badge">Top team</span>' : index + 1}</td>
            <td><button class="link owner-team-name" type="button" data-action="view-team" data-team-id="${U.esc(stat.team.id)}">${U.esc(stat.team.name)}</button></td>
            <td>${stat.leader ? U.esc(stat.leader.user.name) : '<span class="muted">Unassigned</span>'}</td>
            <td class="num">${U.fmtHours(stat.totalHours)}</td>
            <td class="num">${U.fmtHours(stat.totalPoints / 60)}</td>
            <td><div class="owner-performance-meter"><strong>${this.formatPercent(stat.teamPerformance)}</strong><span><i style="width:${Math.min(100, Math.max(0, stat.teamPerformance * 100))}%"></i></span></div></td>
          </tr>`).join('')}</tbody>
      </table></div>
      <p class="table-scroll-hint">Swipe the table sideways to see all columns →</p>
    </section>`).join('');
  },

  renderTeamForm(departments, employees) {
    const team = Store.teams().find((item) => item.id === this.editingTeamId);
    const department = team ? team.department : (departments[0] || '');
    const eligible = employees.filter((employee) => employee.dept === department);
    return `<form id="owner-team-form" data-team-id="${team ? U.esc(team.id) : ''}" novalidate>
      <div class="owner-team-form-grid">
        <label class="field"><span>Department</span><select name="department" id="owner-team-department" required>
          ${departments.map((item) => `<option value="${U.esc(item)}" ${item === department ? 'selected' : ''}>${U.esc(item)}</option>`).join('')}
        </select></label>
        <label class="field"><span>Team name (from leader surname)</span><input name="name" value="${team ? U.esc(team.name) : ''}" placeholder="Select a leader" readonly required></label>
        <label class="field"><span>Team leader</span><select name="leaderId" id="owner-team-leader" required>
          ${this.employeeOptions(eligible, team && team.leaderId, 'Select a leader')}
        </select></label>
        <label class="field owner-members-field"><span>Members (select one or more)</span>
          <select name="memberIds" id="owner-team-members" multiple size="4">
              ${eligible.map((employee) => `<option value="${U.esc(employee.id)}" ${team && (team.memberIds || []).includes(employee.id) ? 'selected' : ''}>${U.esc(employee.name)}</option>`).join('')}
          </select>
        </label>
      </div>
      <p class="muted small">Team names follow the leader's surname. Use Ctrl (Windows) or Command (Mac) to select multiple team members.</p>
      <p class="form-error" hidden></p>
      <div class="form-actions">
        ${team ? '<button class="btn btn-ghost" type="button" data-action="cancel-team-edit">Cancel</button>' : ''}
        <button class="btn btn-primary" type="submit">${team ? 'Save team' : 'Create team'}</button>
      </div>
    </form>`;
  },

  employeeOptions(employees, selectedId, placeholder) {
    return `<option value="">${placeholder}</option>${employees.map((employee) => `
      <option value="${U.esc(employee.id)}" ${employee.id === selectedId ? 'selected' : ''}>${U.esc(employee.name)}</option>`).join('')}`;
  },

  renderTeamDirectory(teamStats, showPerformance = true, departments = Store.departments()) {
    if (!departments.length) return '<p class="empty">No departments yet. Add a department to organize teams.</p>';
    return departments.map((department) => {
      const teams = teamStats.filter((stat) => stat.team.department === department);
      return `<section class="owner-team-group">
        <div class="owner-team-group-head">
          <h3>${U.esc(department)}</h3>
          <span class="muted">${teams.length} ${teams.length === 1 ? 'team' : 'teams'}</span>
        </div>
        ${teams.length ? `<div class="owner-team-directory">${teams.map((stat) => `
          <article class="owner-team-card ${stat.team.id === this.editingTeamId ? 'is-being-edited' : ''}">
            <h3>${U.esc(stat.team.name)}${stat.team.id === this.editingTeamId ? ' <span class="badge badge-soft">Editing</span>' : ''}</h3>
            <p><strong>Leader:</strong> ${stat.leader ? U.esc(stat.leader.user.name) : '<span class="muted">Not assigned</span>'}</p>
            <p><strong>Members:</strong> ${stat.members.length ? stat.members.map((member) => U.esc(member.user.name)).join(', ') : '<span class="muted">None assigned</span>'}</p>
            <div class="owner-team-card-actions">
              <button type="button" class="btn btn-ghost btn-sm" data-action="edit-team" data-team-id="${U.esc(stat.team.id)}" title="Change this team's leader or members">Edit leader & members</button>
              ${showPerformance ? `<button type="button" class="btn btn-ghost btn-sm" data-action="view-team" data-team-id="${U.esc(stat.team.id)}" title="Open this team's weekly performance">View performance</button>` : ''}
            </div>
          </article>`).join('')}</div>` : '<p class="empty">No teams yet. Add employees to this department, then create its teams.</p>'}
      </section>`;
    }).join('');
  },

  renderSelectedTeam(stat) {
    const people = stat.everyone.slice().sort((a, b) => b.performance - a.performance);
    return `<div class="owner-team-people">
      <div><span>Team leader</span><strong>${stat.leader ? U.esc(stat.leader.user.name) : 'Not assigned'}</strong></div>
      <div><span>Team members</span><strong>${stat.members.length ? stat.members.map((member) => U.esc(member.user.name)).join(', ') : 'None assigned'}</strong></div>
    </div>
    <div class="owner-team-summary">
      <div class="owner-performance-highlight">
        <span class="eyebrow">Team performance</span><strong>${this.formatPercent(stat.teamPerformance)}</strong>
        <span class="muted">hours-weighted performance vs. individual targets</span>
      </div>
      <div class="owner-performance-highlight">
        <span class="eyebrow">Estimated task time</span><strong>${U.fmtHours(stat.totalPoints / 60)}</strong>
        <span class="muted">${U.fmtHours(stat.totalHours)} selected week</span>
      </div>
    </div>
    ${people.length ? `<div class="table-wrap"><table class="table owner-table">
      <thead><tr><th>Employee</th><th>Role</th><th class="num">Logged hours</th><th class="num">Points</th><th class="num">Points/hour</th><th class="num">Target points/hour</th><th class="num">Performance</th></tr></thead>
      <tbody>${people.map((person) => `
        <tr><td><strong>${U.esc(person.user.name)}</strong></td>
          <td>${person.user.id === stat.team.leaderId ? '<span class="badge">Team leader</span>' : 'Member'}</td>
          <td class="num">${U.fmtHours(person.hours)}</td><td class="num">${Math.round(person.points)}</td>
          <td class="num">${person.pointsPerHour.toFixed(2)}</td><td class="num">${person.target.toFixed(2)}</td>
          <td class="num owner-percent">${this.formatPercent(person.performance)}${person.capped ? `<span class="capped-note">capped · raw ${this.formatPercent(person.rawPerformance)}</span>` : ''}</td></tr>`).join('')}</tbody>
    </table></div>` : '<p class="empty">Assign a leader and members to this team to see their performance.</p>'}`;
  },

  renderWorkloadChecks(reports) {
    const weekStart = U.toISO(this.week);
    const weekEnd = U.toISO(U.addDays(this.week, 6));
    const checks = reports.map((report) => {
      const days = Store.reportDays(report);
      const weekDayCount = days.filter((day) => day >= weekStart && day <= weekEnd).length;
      if (!weekDayCount || !days.length) return null;
      const share = weekDayCount / days.length;
      const hours = (Number(report.hours) || 0) * share;
      const estimatedMinutes = Store.estimateTaskMinutes(report.tasks).minutes * share;
      const user = Store.getUser(report.userId);
      if (!user || hours <= 0 || estimatedMinutes <= hours * 60) return null;
      const target = Number(user.targetPointsPerHour) || 60;
      const performance = (estimatedMinutes / hours) / target; // raw, uncapped — this list is for review
      const reportBonus = hours * (Number(user.hourlyWage) || 0) * (Number(user.bonusRate) || 0) / 100;
      return { report, user, hours, estimatedMinutes, performance, reportBonus };
    }).filter(Boolean).sort((a, b) => b.performance - a.performance);
    if (!checks.length) return '<p class="empty">No reports exceed their logged hours this week.</p>';
    return `<div class="table-wrap"><table class="table owner-table">
      <thead><tr><th>Date</th><th>Employee</th><th class="num">Logged hours</th><th class="num">Estimated task time</th><th class="num">Performance</th><th class="num">Report bonus</th></tr></thead>
      <tbody>${checks.slice(0, 8).map((check) => `
        <tr><td>${U.fmtReportDate(check.report)}</td><td>${U.esc(check.user.name)}</td>
          <td class="num">${U.fmtHours(check.hours)}</td><td class="num">${U.fmtHours(check.estimatedMinutes / 60)}</td>
          <td class="num owner-percent">${this.formatPercent(check.performance)}</td><td class="num owner-money">${this.formatMoney(check.reportBonus)}</td></tr>`).join('')}</tbody>
      </table></div>`;
  },

  /** Points table grouped by department, then category. With a department, only that department's codes. */
  renderTaskPoints(dept = '') {
    const tasks = Store.taskCodes();
    const departments = [...Store.departments(), ''].filter((d) => !dept || d === dept || d === '');
    const groups = departments.map((d) => {
      const inDept = tasks.filter((task) => (task.department || '') === d);
      if (!inDept.length) {
        return d ? `<tr class="code-group-row"><th colspan="3">${U.esc(d)} <span>No key codes yet</span></th></tr>` : '';
      }
      const categories = [...new Set(inDept.map((task) => task.category || 'Other'))];
      return `<tr class="code-group-row"><th colspan="3">${U.esc(d || 'All departments')} <span>${inDept.length} code${inDept.length === 1 ? '' : 's'}</span></th></tr>
        ${categories.map((category) => `<tr class="code-category-row"><td colspan="3">${U.esc(category)}</td></tr>
        ${inDept.filter((task) => (task.category || 'Other') === category).map((task) => `<tr><td><code>${U.esc(task.code)}</code></td><td>${U.esc(task.label)}</td>
          <td class="num"><input class="owner-points-input" type="number" min="0" step="0.1" name="points" data-task-code="${U.esc(task.code)}" value="${Number(task.points) || 0}" aria-label="Points for ${U.esc(task.code)}"></td></tr>`).join('')}`).join('')}`;
    }).join('');
    return `<form id="owner-task-points-form" novalidate>
      <div class="table-wrap"><table class="table owner-table owner-points-table">
        <thead><tr><th>Key code</th><th>Task</th><th class="num">Points per task</th></tr></thead>
        <tbody>${groups}</tbody>
      </table></div>
      <p class="muted points-hint">0 means points aren't set yet, so the task adds nothing to performance.</p>
      <p class="form-error" hidden></p>
      <div class="form-actions"><button class="btn btn-primary" type="submit">Save points</button></div>
    </form>`;
  },

  renderEmployeeSettings(employees) {
    if (!employees.length) return '<p class="empty">No employees available.</p>';
    // One cell per column so every value sits under its heading. The inputs live in their own cells
    // and join the row's form through the `form` attribute.
    return `<div class="table-wrap"><table class="table owner-table owner-settings-table">
      <colgroup><col class="c-emp"><col class="c-dept"><col class="c-num"><col class="c-num"><col class="c-num"><col class="c-save"></colgroup>
      <thead><tr><th>Employee</th><th>Department</th><th class="num">Target points/hour</th><th class="num">Hourly wage (${APP_CONFIG.currencySymbol || ''})</th><th class="num">Bonus %</th><th><span class="sr-only">Save</span></th></tr></thead>
      <tbody>${employees.map((employee) => {
        const st = this.statsFor(employee);
        const formId = `emp-settings-${U.esc(employee.id)}`;
        return `<tr>
        <td><strong>${U.esc(employee.name)}</strong><span class="owner-own-bonus">${Math.round(st.points)} pts · ${this.formatPercent(st.performance)} performance · Own bonus: ${this.formatMoney(st.ownBonus)}</span></td>
        <td>${U.esc(employee.dept)}</td>
        <td class="num"><input form="${formId}" type="number" name="target" min="0.01" step="0.01" value="${Number(employee.targetPointsPerHour) || 60}" aria-label="Target points per hour for ${U.esc(employee.name)}"></td>
        <td class="num"><input form="${formId}" type="number" name="wage" min="0" step="0.01" value="${Number(employee.hourlyWage) || 0}" aria-label="Hourly wage for ${U.esc(employee.name)}"></td>
        <td class="num"><input form="${formId}" type="number" name="rate" min="0" max="100" step="0.1" value="${Number(employee.bonusRate) || 0}" aria-label="Bonus percentage for ${U.esc(employee.name)}"></td>
        <td><form id="${formId}" class="owner-employee-settings" data-user-id="${U.esc(employee.id)}" novalidate>
          <button class="btn btn-ghost btn-sm" type="submit">Save</button>
          <p class="form-error" hidden></p>
        </form></td>
      </tr>`;
      }).join('')}</tbody>
    </table></div>`;
  },

  renderBonusRankings(allStats) {
    const teamStats = this.staffedTeams(allStats);
    if (!teamStats.length) return '<p class="empty">Create teams to see team bonus rankings.</p>';
    const groups = Store.departments().map((department) => ({
      department,
      teams: teamStats.filter((stat) => stat.team.department === department)
        .sort((a, b) => b.teamPerformance - a.teamPerformance),
    })).filter((group) => group.teams.length);
    return groups.map((group) => `<section class="owner-ranking-group">
      <h3>${U.esc(group.department)}</h3>
      <div class="table-wrap"><table class="table owner-table owner-bonus-ranking">
        <colgroup><col><col><col><col><col><col></colgroup>
        <thead><tr><th>Rank</th><th>Team</th><th>Leader</th><th class="num">Team performance</th><th class="num">Member performance</th><th class="num">Leader bonus</th></tr></thead>
        <tbody>${group.teams.map((stat, index) => `
          <tr><td>${index === 0 && group.teams.some((team) => team.everyone.some((person) => person.target > 0 && person.hours > 0 && person.points > 0))
            ? '<span class="badge">Top team</span>' : index + 1}</td>
            <td><button class="link owner-team-name" type="button" data-action="view-team" data-team-id="${U.esc(stat.team.id)}">${U.esc(stat.team.name)}</button></td>
            <td>${stat.leader ? U.esc(stat.leader.user.name) : '<span class="muted">Unassigned</span>'}</td>
            <td class="num owner-percent">${this.formatPercent(stat.teamPerformance)}</td>
            <td class="num owner-percent">${this.formatPercent(stat.memberPerformance)}</td>
            <td class="num owner-money">${this.formatMoney(stat.leaderBonus)}</td></tr>`).join('')}</tbody>
      </table></div>
      <p class="table-scroll-hint">Swipe the table sideways to see all columns →</p>
    </section>`).join('');
  },

  bind(el) {
    el.addEventListener('click', (event) => {
      const employee = event.target.closest('[data-emp]');
      if (employee) {
        Admin.week = this.week;
        Admin.openEmployee(employee.dataset.emp);
        return;
      }
      const nav = event.target.closest('[data-nav]');
      if (nav) {
        event.preventDefault();
        this.page = nav.dataset.nav || nav.dataset.page;
        if (this.page === 'bonus') {
          this.bonusDept = nav.dataset.bonusDept || '';
          this.render();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        this.render();
        if (this.page === 'team-performance') {
          const section = document.getElementById('owner-team-performance');
          if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }
      const action = event.target.closest('[data-action]');
      if (!action) return;
      const teamId = action.dataset.teamId;
      if (action.dataset.action === 'logout') {
        Auth.logout();
      } else if (action.dataset.action === 'edit-team') {
        this.editingTeamId = teamId;
        this.page = 'organization';
        this.render();
        this.focusTeamForm();
      } else if (action.dataset.action === 'cancel-team-edit') {
        this.editingTeamId = '';
        this.render();
        document.querySelector('#owner-organization .owner-team-directory')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (action.dataset.action === 'view-team') {
        this.selectedTeamId = teamId;
        this.page = 'team-performance';
        this.render();
        const section = document.getElementById('owner-team-performance');
        if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    el.addEventListener('change', (event) => {
      if (event.target.id === 'owner-team-department') this.refreshTeamOptions();
      if (event.target.id === 'owner-team-leader') this.refreshTeamName();
      if (event.target.id === 'manager-board-select') { this.boardKey = event.target.value; this.render(); }
      if (event.target.name === 'customTaskMode') {
        Store.saveSettings({ customTaskMode: event.target.value });
        this.render();
        UI.toast(event.target.value === 'points' ? 'Own tasks now count 1 point per minute.' : 'Own-task time is now left out of performance.');
        return;
      }
      if (event.target.closest('#owner-points-visibility')) {
        const on = event.target.checked;
        Store.saveSettings({ showPointsToEmployees: on });
        this.render();
        UI.toast(on ? 'Employees can now see their points.' : 'Points hidden from employees.');
      }
      if (event.target.closest('#owner-board-settings')) {
        const form = event.target.closest('#owner-board-settings');
        Store.saveSettings({ teamBoard: form.teamBoard.checked, teamBoardNames: form.teamBoardNames.checked });
        this.render();
        UI.toast(form.teamBoard.checked ? 'Team board settings saved.' : 'Team board hidden from employees.');
      }
      if (event.target.id === 'owner-team-select') {
        this.selectedTeamId = event.target.value;
        this.render();
      }
    });
    el.addEventListener('click', (event) => {
      const week = event.target.closest('[data-week]');
      if (!week || week.disabled) return;
      const amount = Number(week.dataset.week);
      this.week = amount === 0 ? U.weekStart(U.today()) : U.addDays(this.week, amount * 7);
      this.render();
    });
    el.addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.target;
      if (form.id === 'owner-department-form') this.addDepartment(form);
      else if (form.id === 'owner-team-form') this.saveTeam(form);
      else if (form.id === 'owner-task-points-form') this.saveTaskPoints(form);
      else if (form.matches('.owner-employee-settings')) this.saveEmployeeSettings(form);
    });
  },

  addDepartment(form, rerender = () => this.render()) {
    const name = new FormData(form).get('department').trim();
    if (!name) return this.showFormError(form, 'Enter a department name.');
    if (!Store.addDepartment(name)) return this.showFormError(form, 'That department already exists.');
    rerender();
    UI.toast(`${name} department added.`);
  },

  saveTeam(form, rerender = () => this.render()) {
    const data = new FormData(form);
    const memberSelect = form.querySelector('[name="memberIds"]');
    const memberIds = [...memberSelect.selectedOptions].map((option) => option.value);
    const saved = Store.saveTeam({
      id: form.dataset.teamId,
      name: data.get('name'),
      department: data.get('department'),
      leaderId: data.get('leaderId'),
      memberIds,
    });
    if (!saved) return this.showFormError(form, 'Choose a team leader and at least one member from the selected department.');
    this.editingTeamId = '';
    this.selectedTeamId = saved.id;
    rerender();
    UI.toast('Team saved.');
  },

  saveTaskPoints(form) {
    const inputs = [...form.querySelectorAll('[data-task-code]')];
    const invalid = inputs.find((input) => !Number.isFinite(Number(input.value)) || Number(input.value) < 0);
    if (invalid) return this.showFormError(form, 'Points must be zero or a positive number.');
    inputs.forEach((input) => Store.saveTaskPoints(input.dataset.taskCode, Number(input.value)));
    this.render();
    UI.toast('Points saved. Performance and bonuses are updated.');
  },

  saveEmployeeSettings(form) {
    const data = new FormData(form);
    const target = Number(data.get('target'));
    const wage = Number(data.get('wage'));
    const rate = Number(data.get('rate'));
    if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(wage) || wage < 0
      || !Number.isFinite(rate) || rate < 0 || rate > 100) {
      // Shown as a message so the table rows keep their height.
      UI.toast('Not saved: target must be above 0, wage 0 or more, and bonus % between 0 and 100.', 'error');
      return;
    }
    if (!Store.updateEmployeeBonusSettings(form.dataset.userId, {
      targetPointsPerHour: target,
      hourlyWage: wage,
      bonusRate: rate,
    })) { UI.toast('Could not save settings for this employee.', 'error'); return; }
    this.render();
    UI.toast('Employee bonus settings saved.');
  },

  refreshTeamOptions() {
    const form = document.getElementById('owner-team-form');
    if (!form) return;
    const department = form.querySelector('[name="department"]').value;
    const employees = this.employees().filter((employee) => employee.dept === department);
    const leaderSelect = form.querySelector('[name="leaderId"]');
    const memberSelect = form.querySelector('[name="memberIds"]');
    const leaderId = leaderSelect.value;
    const memberIds = [...memberSelect.selectedOptions].map((option) => option.value);
    leaderSelect.innerHTML = this.employeeOptions(employees, leaderId, 'Select a leader');
    memberSelect.innerHTML = employees.map((employee) => `
      <option value="${U.esc(employee.id)}" ${memberIds.includes(employee.id) ? 'selected' : ''}>${U.esc(employee.name)}</option>`).join('');
    this.refreshTeamName();
  },

  refreshTeamName() {
    const form = document.getElementById('owner-team-form');
    if (!form) return;
    const department = form.querySelector('[name="department"]').value;
    const leaderId = form.querySelector('[name="leaderId"]').value;
    form.querySelector('[name="name"]').value = Store.teamNameForLeader(leaderId, department, form.dataset.teamId);
  },

  showFormError(form, message) {
    const error = form.querySelector('.form-error');
    if (error) {
      error.textContent = message;
      error.hidden = false;
    }
  },
};

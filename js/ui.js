/* =========================================================
   Shared UI building blocks (toasts, modals, charts, cards)
   ========================================================= */

const UI = {
  toast(message, type = 'success') {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => el.classList.add('out'), 2800);
    setTimeout(() => el.remove(), 3200);
  },

  modal(title, bodyHTML, { wide = false } = {}) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" data-close>
        <div class="modal ${wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true">
          <div class="modal-head">
            <h3>${title}</h3>
            <button class="icon-btn" data-close aria-label="Close">✕</button>
          </div>
          <div class="modal-body">${bodyHTML}</div>
        </div>
      </div>`;
    root.querySelector('.modal-backdrop').addEventListener('click', (e) => {
      if (e.target.closest('[data-close]') === e.target || e.target.hasAttribute('data-close')) UI.closeModal();
    });
    document.addEventListener('keydown', UI._onEsc);
    return root.querySelector('.modal-body');
  },

  closeModal() {
    document.getElementById('modal-root').innerHTML = '';
    document.removeEventListener('keydown', UI._onEsc);
  },

  _onEsc(e) { if (e.key === 'Escape') UI.closeModal(); },

  confirm(message, onYes, yesLabel = 'Confirm') {
    const body = UI.modal('Please confirm', `
      <p>${message}</p>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-close>Cancel</button>
        <button class="btn btn-danger" id="confirm-yes">${yesLabel}</button>
      </div>`);
    body.querySelector('#confirm-yes').onclick = () => { UI.closeModal(); onYes(); };
  },

  avatarContent(user) {
    const photo = user.profilePhoto;
    if (typeof photo === 'string' && photo.length <= 600000
      && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo)) {
      return `<img class="avatar-photo" src="${U.esc(photo)}" alt="">`;
    }
    return U.esc(U.initials(user.name));
  },

  /** "Full-time", "Part-time" or a highlighted "Trainee · day 5 of 14" tag. */
  employmentTag(user) {
    if (!user || user.role !== 'employee') return '';
    const e = Store.employment(user);
    if (!e.isTrainee) return `<span class="emp-tag">${e.label}</span>`;
    return `<span class="emp-tag emp-tag-trainee" title="Becomes ${e.afterLabel} on ${U.fmtDate(e.endsOn, { month: 'short', day: 'numeric', year: 'numeric' })}">Trainee · day ${e.day} of ${APP_CONFIG.traineeDays}</span>`;
  },

  avatar(user, size = 'sm') {
    return `<span class="avatar avatar-${size}" data-user-avatar="${U.esc(user.id)}">${this.avatarContent(user)}</span>`;
  },

  topbar(user) {
    const roleLabel = user.role === 'owner' ? 'Owner' : user.role === 'admin' ? `Team Lead · ${user.dept || ''}` : user.dept;
    return `
      <header class="topbar">
        <div class="brand"><img class="brand-logo" src="assets/leadlift-logo.png" alt="Leadlift Media"></div>
        <div class="topbar-right">
          ${user.role === 'admin' ? '<button class="btn btn-ghost btn-sm" data-action="reset-demo">Reset demo data</button>' : ''}
          <div class="user-pill">
            <button type="button" class="avatar avatar-sm profile-photo-trigger" data-action="profile-photo" data-user-avatar="${U.esc(user.id)}" aria-label="Upload or change profile photo" title="Upload or change profile photo">
              ${this.avatarContent(user)}<span class="profile-photo-edit" aria-hidden="true">+</span>
            </button>
            <div class="user-pill-info"><strong>${U.esc(user.name)}</strong><span>${U.esc(roleLabel)}</span></div>
          </div>
          <input class="profile-photo-input" data-profile-photo-input type="file" accept="image/*" hidden>
          <button class="btn btn-ghost btn-sm" data-action="logout">Log out</button>
        </div>
      </header>`;
  },

  /** Short label for the phone tab bar, e.g. "Citation Team" → "Citation". */
  shortNavLabel(label) {
    const text = String(label).replace(/\s+Team$/i, '').trim();
    if (text.length <= 10) return text;
    // Initials, keeping an "&": "Google & Reputation Management" → "G&RM".
    return text.split(/\s+/).map((w) => (w === '&' ? '&' : /^[A-Za-z]/.test(w) ? w[0].toUpperCase() : '')).join('');
  },

  sidebar(user, items, activePage = 'overview') {
    const roleLabel = user.role === 'owner' ? 'Owner' : user.role === 'admin' ? 'Team Lead' : user.dept;
    return `
      <aside class="sidebar">
        <div class="sidebar-brand">
          <img class="sidebar-logo" src="assets/leadlift-logo.png" alt="Leadlift Media">
          <span>${U.esc(roleLabel)}</span>
        </div>
        <nav class="sidebar-nav" aria-label="Dashboard navigation">
          ${items.map((item) => {
            const link = `
            <a class="sidebar-link ${item.page === activePage ? 'active' : ''}" href="${item.href}" data-nav data-page="${item.page}" ${item.page === activePage ? 'aria-current="page"' : ''}>
              <span class="sidebar-icon" aria-hidden="true">${item.icon}</span>
              <span class="sidebar-label">${item.label}</span>
              <span class="sidebar-short" aria-hidden="true">${U.esc(item.short || UI.shortNavLabel(item.label))}</span>
              ${item.children ? '<span class="sidebar-caret" aria-hidden="true">›</span>' : ''}
            </a>`;
            if (!item.children) return link;
            // Hover (or keyboard focus) opens a fly-out with one link per child.
            return `
            <div class="sidebar-group">
              ${link}
              <div class="sidebar-sub" role="menu" aria-label="${U.esc(item.subTitle || item.label)}">
                ${item.subTitle ? `<span class="sidebar-sub-title">${U.esc(item.subTitle)}</span>` : ''}
                ${item.children.map((child) => `
                  <a class="sidebar-sub-link ${child.active ? 'active' : ''}" role="menuitem" href="${item.href}" data-nav data-page="${item.page}" ${child.attrs || ''}>
                    <span>${U.esc(child.label)}</span>${child.meta ? `<b>${U.esc(child.meta)}</b>` : ''}
                  </a>`).join('')}
              </div>
            </div>`;
          }).join('')}
        </nav>
      </aside>`;
  },

  weekPicker(ws) {
    const current = U.isCurrentWeek(ws);
    return `
      <div class="week-picker">
        <button class="icon-btn" data-week="-1" aria-label="Previous week">‹</button>
        <div class="week-label">
          <span class="eyebrow">Week · Sun – Sat</span>
          <strong>${U.fmtWeek(ws)}</strong>
        </div>
        <button class="icon-btn" data-week="1" ${current ? 'disabled' : ''} aria-label="Next week">›</button>
        ${current ? '<span class="badge">This week</span>' : '<button class="btn btn-ghost btn-sm" data-week="0">Jump to this week</button>'}
      </div>`;
  },

  /** All KPI cards share one style — the label and number carry the meaning, not colour. */
  kpi(label, value, sub = '') {
    return `
      <div class="kpi">
        <span class="kpi-label">${label}</span>
        <span class="kpi-value">${value}</span>
        ${sub ? `<span class="kpi-sub">${sub}</span>` : ''}
      </div>`;
  },

  /** Vertical Sun–Sat bar chart. */
  dayChart(values, { todayIndex = -1 } = {}) {
    const max = Math.max(8, ...values);
    return `
      <div class="day-chart">
        ${values.map((v, i) => `
          <div class="day-col ${i === todayIndex ? 'is-today' : ''}">
            <span class="day-val">${v ? U.fmtHours(v) : '–'}</span>
            <div class="day-track"><div class="day-bar" style="height:${(v / max) * 100}%"></div></div>
            <span class="day-label">${U.DAY_LABELS[i]}</span>
          </div>`).join('')}
      </div>`;
  },

  codeChip(t) {
    const info = TASK_CODE_MAP[t.code];
    return `<span class="chip" title="${U.esc(info ? info.label : 'Unknown code')}"><code>${U.esc(t.code)}</code>${t.qty > 1 ? `<b>×${t.qty}</b>` : ''}</span>`;
  },

  reportCard(r, { showUser = false, actions = false } = {}) {
    const user = showUser ? Store.getUser(r.userId) : null;
    const isRange = r.endDate && r.endDate !== r.startDate;
    return `
      <article class="report-card">
        <div class="report-head">
          <div>
            ${user ? `<strong>${U.esc(user.name)}</strong> · ` : ''}
            <span class="report-date">${U.fmtReportDate(r)}</span>
            ${isRange ? '<span class="badge badge-soft">Date range</span>' : ''}
          </div>
          <div class="report-head-right">
            <span class="report-hours">${U.fmtHours(r.hours)}</span>
            ${actions ? `
              <button class="icon-btn icon-btn-sm" data-action="edit-report" data-id="${r.id}" title="Edit">✎</button>
              <button class="icon-btn icon-btn-sm" data-action="delete-report" data-id="${r.id}" title="Delete">🗑</button>` : ''}
          </div>
        </div>
        <div class="chips">${r.tasks.map(UI.codeChip).join('')}</div>
        ${r.notes ? `<p class="report-notes">${U.esc(r.notes)}</p>` : ''}
      </article>`;
  },

  taskSummary(totals) {
    if (!totals.length) return '<p class="empty">No tasks logged this week.</p>';
    const max = totals[0].qty;
    return `
      <ul class="task-summary">
        ${totals.map((t) => `
          <li>
            <div class="ts-text">
              <code>${U.esc(t.code)}</code>
              <span>${U.esc(TASK_CODE_MAP[t.code]?.label || 'Unknown code')}</span>
            </div>
            <div class="ts-bar"><div style="width:${(t.qty / max) * 100}%"></div></div>
            <b>${t.qty}</b>
          </li>`).join('')}
      </ul>`;
  },

  /** Links found under each key code in a report, as clickable proof. */
  reportLinks(notes) {
    const sections = U.parseReport(notes || '').sections.filter((sec) => sec.links.length);
    if (!sections.length) return '';
    return `
      <h4>Proof submitted</h4>
      <div class="report-links">
        ${sections.map((sec) => `
          <details class="report-link-group" ${sections.length === 1 ? 'open' : ''}>
            <summary><code>${U.esc(sec.code)}</code> <b>${U.proofWord(sec.links.length, sec.links)}${sec.linkTotal !== sec.links.length ? ` · ${sec.linkTotal} counted` : ''}</b>${sec.duplicates.length ? ` <span class="muted">· ${sec.duplicates.length} duplicate${sec.duplicates.length === 1 ? '' : 's'} not counted</span>` : ''}</summary>
            <ol>${sec.links.map((link, i) => {
              const href = U.linkHref(link);
              const times = sec.counts[i] > 1 ? ` <b class="link-times">× ${sec.counts[i]}</b>` : '';
              return `<li>${href ? `<a href="${U.esc(href)}" target="_blank" rel="noopener noreferrer">${U.esc(link)}</a>` : U.esc(link)}${times}</li>`;
            }).join('')}</ol>
          </details>`).join('')}
      </div>`;
  },

  /** Key tasks of a report. With { points: true }, adds points each, points per line and a total row. */
  reportTaskSummary(tasks, { points = false } = {}) {
    if (!Array.isArray(tasks) || !tasks.length) {
      return '<p class="empty">No key tasks were added to this report.</p>';
    }
    const result = points ? Store.reportPoints(tasks) : null;
    const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString('en-US');
    return `
      <div class="table-wrap">
        <table class="table report-summary-table${points ? ' with-points' : ''}">
          <thead><tr><th>Key code</th><th>Task</th><th class="num">Quantity</th>${points ? '<th class="num">Points each</th><th class="num">Points</th>' : ''}</tr></thead>
          <tbody>
            ${tasks.map((task, i) => `
              <tr>
                <td><code>${U.esc(task.code)}</code></td>
                <td>${task.custom
                  ? `<span class="own-task-tag">Own task · ${U.esc(U.fmtMinutes(Number(task.minutes) || 0))}</span> ${U.esc(task.label || U.codeWords(task.code))}`
                  : U.esc(TASK_CODE_MAP[task.code]?.label || 'Not in key-code reference')}</td>
                <td class="num">${U.esc(task.qty || 1)}</td>
                ${points ? (task.custom
                  ? (result.mode === 'points'
                    ? `<td class="num muted">1 per min</td><td class="num">${fmt(result.lines[i].points)}</td>`
                    : '<td class="num muted" title="Own-task time is left out of performance">Time left out</td><td class="num">0</td>')
                  : result.lines[i].each
                    ? `<td class="num">${fmt(result.lines[i].each)}</td><td class="num">${fmt(result.lines[i].points)}</td>`
                    : '<td class="num muted">Not set</td><td class="num">0</td>') : ''}
              </tr>`).join('')}
          </tbody>
          ${points ? `<tfoot><tr><th colspan="4">Total points</th><th class="num">${fmt(result.total)}</th></tr></tfoot>` : ''}
        </table>
      </div>
      ${points && result.unset ? `<p class="muted points-note">${result.unset} task${result.unset === 1 ? ' has' : 's have'} no points yet. The Owner sets points per key task.</p>` : ''}
      ${points && result.ownMinutes && result.mode === 'exclude' ? `<p class="muted points-note">Own tasks: ${U.esc(U.fmtMinutes(result.ownMinutes))}. That time is left out of performance, so it doesn't lower the %.</p>` : ''}`;
  },
};

/* =========================================================
   Date + formatting helpers
   All dates are handled as local "YYYY-MM-DD" strings.
   Weeks run Sunday (0) → Saturday (6).
   ========================================================= */

const U = {
  DAY_LABELS: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],

  pad: (n) => String(n).padStart(2, '0'),

  toISO(d) {
    return `${d.getFullYear()}-${U.pad(d.getMonth() + 1)}-${U.pad(d.getDate())}`;
  },

  parse(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  },

  today() {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  },

  addDays(d, n) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() + n);
    return x;
  },

  /** Sunday of the week containing `d`. */
  weekStart(d) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - x.getDay());
    return x;
  },

  isCurrentWeek(ws) {
    return U.toISO(ws) === U.toISO(U.weekStart(U.today()));
  },

  /** Inclusive list of ISO dates from a to b. */
  daysInRange(a, b) {
    const out = [];
    let d = U.parse(a);
    const end = U.parse(b);
    while (d <= end) {
      out.push(U.toISO(d));
      d = U.addDays(d, 1);
    }
    return out;
  },

  fmtDate(d, opts = { month: 'short', day: 'numeric' }) {
    if (typeof d === 'string') d = U.parse(d);
    return d.toLocaleDateString('en-US', opts);
  },

  isValidEmploymentStartDate(startDate, asOf = U.today()) {
    if (typeof startDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return false;
    const date = U.parse(startDate);
    return U.toISO(date) === startDate && date <= asOf;
  },

  employmentSummary(startDate, asOf = U.today()) {
    if (!U.isValidEmploymentStartDate(startDate, asOf)) return 'Start date not recorded';
    const start = U.parse(startDate);
    let months = (asOf.getFullYear() - start.getFullYear()) * 12 + asOf.getMonth() - start.getMonth();
    if (asOf.getDate() < start.getDate()) months -= 1;
    months = Math.max(0, months);
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    const duration = [
      years ? `${years} ${years === 1 ? 'year' : 'years'}` : '',
      remainingMonths ? `${remainingMonths} ${remainingMonths === 1 ? 'month' : 'months'}` : '',
    ].filter(Boolean).join(' ') || 'Less than 1 month';
    return `${duration} · started ${U.fmtDate(start, { month: 'short', day: 'numeric', year: 'numeric' })}`;
  },

  compareEmploymentTenure(a, b) {
    const dateA = U.isValidEmploymentStartDate(a.startDate) ? a.startDate : '';
    const dateB = U.isValidEmploymentStartDate(b.startDate) ? b.startDate : '';
    if (dateA && dateB) return dateA.localeCompare(dateB) || a.name.localeCompare(b.name);
    if (dateA) return -1;
    if (dateB) return 1;
    return a.name.localeCompare(b.name);
  },

  /** "Mon, Dec 14" or "Dec 14–17" for date-range reports. */
  fmtReportDate(r) {
    const s = U.parse(r.startDate);
    if (!r.endDate || r.endDate === r.startDate) {
      return U.fmtDate(s, { weekday: 'short', month: 'short', day: 'numeric' });
    }
    const e = U.parse(r.endDate);
    if (s.getMonth() === e.getMonth()) {
      return `${U.fmtDate(s)}–${e.getDate()}`;
    }
    return `${U.fmtDate(s)} – ${U.fmtDate(e)}`;
  },

  fmtWeek(ws) {
    const we = U.addDays(ws, 6);
    return `${U.fmtDate(ws)} – ${U.fmtDate(we, { month: 'short', day: 'numeric', year: 'numeric' })}`;
  },

  fmtHours(h) {
    return `${parseFloat((h || 0).toFixed(2))}h`;
  },

  extractKeyCodes(text) {
    const found = new Map();
    const pattern = /(^|[^#])##([a-z0-9]+(?:-[a-z0-9]+)*)(?![a-z0-9_-])(?:\s*(?:x|×)\s*(\d+)\b)?/gi;
    let match;
    while ((match = pattern.exec(String(text || ''))) !== null) {
      const code = `##${match[2].toLowerCase()}`;
      const quantity = Number(match[3]) || 1;
      found.set(code, (found.get(code) || 0) + quantity);
    }
    return [...found].map(([code, qty]) => ({ code, qty }));
  },

  uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  },

  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  },

  initials(name) {
    return String(name).trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  },
};

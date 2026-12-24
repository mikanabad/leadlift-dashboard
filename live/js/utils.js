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

  /**
   * Reads a report top to bottom.
   * - A `##key-code` line opens a section; every link after it belongs to that code
   *   until the next code (blank lines and notes don't end a section).
   * - Each unique link = 1, or the number written after it: `link - 10`, `link x10` or `link : 10` = 10
   *   (a space must come before the - x or :, so a link ending in `-10` is not read as a number).
   *   Repeats are flagged and not counted.
   * - An email address alone on a line is proof too (for tasks whose proof is an account email).
   * - Quantity comes only from proof: the links' total. A code with no proof gets 0 and `noProof`;
   *   a number on the code line alone (`x40`, `- 40`) is kept as `typed` but never counted.
   * - A line that is only a web address without https:// or www. (`example.com`, `example.com/contact`)
   *   is a link too. A bare address inside a sentence is not, so notes don't get counted.
   * - Links above the first code are returned as `unassigned` and not counted.
   */
  parseReport(text) {
    // A count after a code (x40, - 40) is never part of a time ("- 1.5h", "- 45m" are times, see timeRe).
    const tokenRe = /(^|[^#])##([a-z0-9]+(?:-[a-z0-9]+)*)(?![a-z0-9_-])(?:\s*(?:x|×|\s[-–:])\s*(\d+)(?![\d.,]*\s*(?:h|hrs?|hours?|m|mins?|minutes?)\b)\b)?|\b((?:https?:\/\/|www\.)[^\s<>"'`]+)/gi;
    // A number after a link on the same line: " - 10", " x10", " × 10", " : 10".
    const countRe = /^\s+(?:[-–:]|x|×)\s*(\d+)\b/i;
    // A line holding only a bare web address (optional list marker in front, optional count after).
    const bareLineRe = /^\s*(?:[-*•]\s+|\d+[.)]\s+)?((?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}(?:[/?#][^\s<>"'`]*)?)(\s+(?:[-–:]|x|×)\s*\d+)?\s*$/i;
    // File names look like addresses ("report.txt"), so these endings are never read as a bare link.
    const fileNameRe = /^[^/?#]+\.(?:txt|pdf|docx?|xlsx?|csv|pptx?|png|jpe?g|gif|webp|svg|mp4|mov|zip|rar|html?|php|js|css|json)$/i;
    // An email address alone on a line (optional list marker, optional count after).
    const emailLineRe = /^\s*(?:[-*•]\s+|\d+[.)]\s+)?([^\s@<>"'`]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24})(\s+(?:[-–:]|x|×)\s*\d+)?\s*$/i;
    const addLink = (rawLink, rest) => {
      const link = rawLink.replace(/[.,;:!?)\]}]+$/, '');
      if (!current) { unassigned.push(link); return; }
      const key = U.normalizeLink(link);
      const count = countRe.exec(rest || '');
      if (current.seen.has(key)) current.duplicates.push(link);
      else {
        current.seen.add(key);
        current.links.push(link);
        current.counts.push(count ? Math.max(1, Number(count[1])) : 1);
      }
    };
    const sections = new Map();
    const unassigned = [];
    let current = null;
    String(text || '').split(/\r?\n/).forEach((line) => {
      const email = !/##|:\/\//.test(line) && emailLineRe.exec(line);
      if (email) { addLink(email[1], email[2] || ''); return; }
      const bare = !/##|:\/\/|\bwww\./i.test(line) && bareLineRe.exec(line);
      if (bare && !fileNameRe.test(bare[1])) { addLink(bare[1], bare[2] || ''); return; }
      tokenRe.lastIndex = 0;
      let m;
      while ((m = tokenRe.exec(line)) !== null) {
        if (m[2]) {
          const code = `##${m[2].toLowerCase()}`;
          if (!sections.has(code)) sections.set(code, { code, mentions: 0, typed: null, links: [], counts: [], duplicates: [], seen: new Set() });
          current = sections.get(code);
          current.mentions += 1;
          if (m[3]) current.typed = (current.typed || 0) + Number(m[3]);
          // Own task: a time right after the code, like "##update-client-sheet 45m" or "- 1h 30m".
          const minutes = U.parseMinutes(line.slice(m.index + m[0].length));
          if (minutes) current.minutes = (current.minutes || 0) + minutes;
        } else if (m[4]) {
          addLink(m[4], line.slice(m.index + m[0].length));
        }
      }
    });
    const list = [...sections.values()].map(({ seen, ...sec }) => {
      const fromLinks = sec.links.length > 0;
      const linkTotal = sec.counts.reduce((sum, n) => sum + n, 0);
      const qty = fromLinks ? linkTotal : 0;
      return { ...sec, qty, linkTotal, fromLinks, noProof: !fromLinks, mismatch: fromLinks && sec.typed != null && sec.typed !== linkTotal };
    });
    return { sections: list, tasks: list.map((sec) => ({ code: sec.code, qty: sec.qty })), unassigned };
  },

  /**
   * Minutes from a time written right after a key code: "45m", "45 min", "1h", "1.5h", "1h 30m", "(2 hrs)".
   * Returns 0 when the text doesn't start with a time.
   */
  parseMinutes(text) {
    const m = /^\s*[-–:(]?\s*(?:(\d+(?:[.,]\d+)?)\s*(?:h|hrs?|hours?)\b)?\s*(?:(\d+)\s*(?:m|mins?|minutes?)\b)?/i.exec(String(text || ''));
    if (!m || (!m[1] && !m[2])) return 0;
    const minutes = (m[1] ? Number(m[1].replace(',', '.')) * 60 : 0) + (m[2] ? Number(m[2]) : 0);
    return minutes > 0 && minutes <= 24 * 60 ? Math.round(minutes) : 0;
  },

  /** "45 min", "1h 30m", "2h". */
  fmtMinutes(minutes) {
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m} min`;
  },

  /** Words of a key code: "##update-client-sheet" → "Update client sheet". */
  codeWords(code) {
    const words = String(code || '').replace(/^##/, '').replace(/-/g, ' ');
    return words.charAt(0).toUpperCase() + words.slice(1);
  },

  /** Same link written differently counts once: ignores https://, www., a trailing / and capitals in the site name. */
  normalizeLink(link) {
    if (U.isEmail(link)) return String(link).trim().toLowerCase();
    const bare = String(link).trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '');
    const slash = bare.indexOf('/');
    const host = (slash < 0 ? bare : bare.slice(0, slash)).toLowerCase();
    const path = slash < 0 ? '' : bare.slice(slash).replace(/\/+$/, '');
    return host + path;
  },

  /** "link"/"links", or "item"/"items" when the proof includes an email. */
  proofWord(n, list = []) {
    const word = list.some((item) => U.isEmail(item)) ? 'item' : 'link';
    return `${n} ${word}${n === 1 ? '' : 's'}`;
  },

  isEmail(text) {
    return /^[^\s@/]+@[^\s@/]+\.[a-z]{2,24}$/i.test(String(text).trim());
  },

  /** Safe clickable href for a link found in a report (http/https only; emails are not links). */
  linkHref(link) {
    if (U.isEmail(link)) return '';
    const href = /^https?:\/\//i.test(link) ? link : `https://${link}`;
    return /^https?:\/\/[^\s]+$/i.test(href) ? href : '';
  },

  extractKeyCodes(text) {
    return U.parseReport(text).tasks;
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

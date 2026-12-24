/* =========================================================
   Data layer (live: Supabase)
   ---------------------------------------------------------
   On sign-in, Store.load() reads everything this person is
   allowed to see into memory. The screens read from that copy,
   so they stay fast and unchanged. Every change updates the
   copy at once and is saved to Supabase in the background.
   If a save fails, a message shows and the data is reloaded
   from Supabase, so the screen never shows something unsaved.

   Who may see or change what is enforced by the database
   (see supabase/setup.sql), not by this file.
   ========================================================= */

const Store = (() => {
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true },
  });

  // customTaskMode: how employees' own tasks count ('exclude' = time left out of performance, 'points' = 1 point per minute).
  const DEFAULT_SETTINGS = { teamBoard: true, teamBoardNames: true, showPointsToEmployees: true, customTaskMode: 'exclude' };
  const cache = {
    me: null, users: [], departments: [], teams: [], taskCodes: [], reports: [], settings: { ...DEFAULT_SETTINGS },
  };

  /* ---------- Converting between database rows and the app's objects ---------- */
  const num = (v, fallback = 0) => (v == null || v === '' || Number.isNaN(Number(v)) ? fallback : Number(v));
  const time = (v) => (v ? new Date(v).getTime() : Date.now());

  function userFromRow(row, pay) {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      dept: row.dept || null,
      startDate: row.start_date || null,
      employmentType: row.employment_type || (row.role === 'employee' ? 'full-time' : undefined),
      afterTraining: row.after_training || undefined,
      targetPointsPerHour: num(row.target_points_per_hour, 60),
      hourlyWage: pay ? num(pay.hourly_wage) : undefined,
      bonusRate: pay ? num(pay.bonus_rate) : undefined,
      profilePhoto: row.profile_photo || undefined,
      createdAt: time(row.created_at),
    };
  }
  const reportFromRow = (row) => ({
    id: row.id,
    userId: row.user_id,
    startDate: row.start_date,
    endDate: row.end_date,
    hours: num(row.hours),
    tasks: Array.isArray(row.tasks) ? row.tasks : [],
    notes: row.notes || '',
    createdAt: time(row.created_at),
    updatedAt: row.updated_at ? time(row.updated_at) : undefined,
  });
  const reportToRow = (r) => ({
    id: r.id,
    user_id: r.userId,
    start_date: r.startDate,
    end_date: r.endDate || r.startDate,
    hours: r.hours,
    tasks: r.tasks || [],
    notes: r.notes || '',
  });
  const codeFromRow = (row) => ({
    code: row.code,
    label: row.label,
    department: row.department || '',
    category: row.category || '',
    referenceMinutes: row.reference_minutes == null ? null : num(row.reference_minutes),
    referenceHours: row.reference_minutes == null ? null : num(row.reference_minutes) / 60,
    ratePerHour: row.rate_per_hour == null ? null : num(row.rate_per_hour),
    proof: row.proof || '',
    points: num(row.points),
    sortOrder: num(row.sort_order, 1000),
  });
  const codeToRow = (t) => ({
    code: t.code,
    label: t.label,
    department: t.department || '',
    category: t.category || '',
    reference_minutes: t.referenceMinutes == null ? null : t.referenceMinutes,
    rate_per_hour: t.ratePerHour == null ? null : t.ratePerHour,
    proof: t.proof || '',
  });

  /* ---------- Loading ---------- */
  const must = ({ data, error }) => { if (error) throw error; return data; };

  function syncTaskCodes(list) {
    TASK_CODES.splice(0, TASK_CODES.length, ...list);
    Object.keys(TASK_CODE_MAP).forEach((code) => delete TASK_CODE_MAP[code]);
    TASK_CODES.forEach((task) => { TASK_CODE_MAP[task.code] = task; });
  }

  /** Reads everything the signed-in person may see. Returns false if nobody is signed in. */
  async function load() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) { cache.me = null; return false; }
    const uid = session.user.id;

    const [profiles, departments, teams, members, codes, settingsRows, ownReports] = await Promise.all([
      db.from('profiles').select('*').then(must),
      db.from('departments').select('name, sort_order').order('sort_order').then(must),
      db.from('teams').select('*').order('created_at').then(must),
      db.from('team_members').select('*').then(must),
      db.from('key_codes').select('*').order('sort_order').order('code').then(must),
      db.from('settings').select('*').then(must),
      db.from('reports').select('*').order('start_date', { ascending: false }).then(must),
    ]);
    const me = profiles.find((p) => p.id === uid);
    if (!me) throw new Error('Your profile was not found. Ask the Owner to check your account.');

    // Wages and bonus % are readable by the Owner only (the database returns nothing to others).
    const pay = me.role === 'owner' ? await db.from('compensation').select('*').then(must) : [];
    const payFor = (id) => pay.find((p) => p.user_id === id);

    // Employees: teammates' report totals for the Team board (no notes).
    let teammateReports = [];
    if (me.role === 'employee') {
      teammateReports = (await db.rpc('team_reports').then(must)).map((row) => ({ ...row, notes: '' }));
    }

    cache.users = profiles.map((row) => userFromRow(row, payFor(row.id)));
    cache.me = cache.users.find((u) => u.id === uid);
    cache.departments = departments.map((d) => d.name);
    cache.teams = teams.map((t) => ({
      id: t.id,
      name: t.name,
      department: t.department,
      leaderId: t.leader_id || '',
      memberIds: members.filter((m) => m.team_id === t.id).map((m) => m.user_id),
    }));
    cache.taskCodes = codes.map(codeFromRow);
    syncTaskCodes(cache.taskCodes);
    cache.settings = { ...DEFAULT_SETTINGS };
    settingsRows.forEach((row) => { cache.settings[row.key] = row.value; });
    cache.reports = [...ownReports, ...teammateReports].map(reportFromRow);
    return true;
  }

  /* ---------- Saving (in the background) ---------- */
  let pending = 0;
  async function save(label, run) {
    pending += 1;
    try {
      const result = await run();
      if (result && result.error) throw result.error;
      return result;
    } catch (error) {
      console.error(`Save failed: ${label}`, error);
      const reason = String(error.message || error).replace(/[.\s]+$/, '');
      UI.toast(`Couldn't save ${label}: ${reason}. Showing the saved data again.`, 'error');
      try { await load(); } catch (e) { console.error(e); }
      if (typeof App !== 'undefined') App.refresh();
      return null;
    } finally {
      pending -= 1;
    }
  }
  // Warn before closing the page while a save is still on its way.
  window.addEventListener('beforeunload', (event) => {
    if (pending > 0) { event.preventDefault(); event.returnValue = ''; }
  });

  /* ---------- Session (Supabase Auth) ---------- */
  const auth = db.auth;
  const currentUser = () => (cache.me ? cache.users.find((u) => u.id === cache.me.id) || cache.me : null);
  async function signIn(email, password) {
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await load();
  }
  async function signUp({ name, email, password, dept, startDate, employmentType, afterTraining }) {
    const { data, error } = await db.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin + window.location.pathname,
        data: { name, dept, start_date: startDate, employment_type: employmentType, after_training: afterTraining },
      },
    });
    if (error) throw error;
    if (!data.session) return { needsConfirmation: true };
    await load();
    return { needsConfirmation: false };
  }
  async function signOut() {
    await db.auth.signOut();
    Object.assign(cache, { me: null, users: [], teams: [], reports: [] });
  }
  async function signupDepartments() {
    const { data, error } = await db.rpc('signup_departments');
    if (error) throw error;
    return data || [];
  }

  /* ---------- Users ---------- */
  const users = () => cache.users;
  const getUser = (id) => cache.users.find((u) => u.id === id);
  const findUserByEmail = (email) => cache.users.find((u) => u.email === String(email).trim().toLowerCase());

  function updateUserProfilePhoto(userId, photo) {
    if (typeof photo !== 'string' || photo.length > 600000
      || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo)) return false;
    const user = getUser(userId);
    if (!user) return false;
    user.profilePhoto = photo;
    save('your photo', () => db.from('profiles').update({ profile_photo: photo }).eq('id', userId).select('id').single());
    return true;
  }

  function updateEmployeeBonusSettings(userId, settings) {
    const user = getUser(userId);
    if (!user || user.role !== 'employee') return false;
    user.targetPointsPerHour = Number(settings.targetPointsPerHour) || 0;
    user.hourlyWage = Number(settings.hourlyWage) || 0;
    user.bonusRate = Number(settings.bonusRate) || 0;
    save(`${user.name}'s settings`, async () => {
      must(await db.from('profiles').update({ target_points_per_hour: user.targetPointsPerHour }).eq('id', userId).select('id').single());
      return db.from('compensation').upsert({ user_id: userId, hourly_wage: user.hourlyWage, bonus_rate: user.bonusRate });
    });
    return true;
  }

  /* ---------- Employment type (Full-time / Part-time / Trainee) ---------- */
  const typeLabel = (id) => (APP_CONFIG.employmentTypes.find((t) => t.id === id) || {}).label || 'Full-time';

  /** First day the person is no longer a trainee: start date + traineeDays. */
  function traineeEndDate(user) {
    if (!U.isValidEmploymentStartDate(user.startDate, U.parse('9999-12-31'))) return '';
    return U.toISO(U.addDays(U.parse(user.startDate), APP_CONFIG.traineeDays));
  }

  /** Current employment: a trainee becomes their after-training type once the 2 weeks are over. */
  function employment(user) {
    const after = user.afterTraining === 'part-time' ? 'part-time' : 'full-time';
    if (user.employmentType === 'trainee') {
      const endsOn = traineeEndDate(user);
      const today = U.toISO(U.today());
      if (endsOn && today < endsOn) {
        const day = U.daysInRange(user.startDate, today).length;
        return { type: 'trainee', label: 'Trainee', isTrainee: true, endsOn, after, afterLabel: typeLabel(after),
          day: Math.max(1, Math.min(day, APP_CONFIG.traineeDays)) };
      }
      return { type: after, label: typeLabel(after), isTrainee: false };
    }
    const type = user.employmentType === 'part-time' ? 'part-time' : 'full-time';
    return { type, label: typeLabel(type), isTrainee: false };
  }

  /* ---------- Departments and teams ---------- */
  const departments = () => cache.departments.slice();
  const teams = () => cache.teams;

  function teamNameFromLeader(leader) {
    const surname = leader.name.trim().split(/\s+/).pop();
    return `Team ${surname || 'Leader'}`;
  }

  function teamNameForLeader(leaderId, department, teamId = '') {
    const leader = users().find((user) => user.id === leaderId
      && user.role === 'employee' && user.dept === department);
    if (!leader) return '';
    const baseName = teamNameFromLeader(leader);
    const names = new Set(teams()
      .filter((team) => team.id !== teamId && team.department === department)
      .map((team) => team.name.toLowerCase()));
    if (!names.has(baseName.toLowerCase())) return baseName;
    let suffix = 2;
    while (names.has(`${baseName} ${suffix}`.toLowerCase())) suffix += 1;
    return `${baseName} ${suffix}`;
  }

  function addDepartment(name) {
    const department = name.trim();
    if (!department || departments().some((item) => item.toLowerCase() === department.toLowerCase())) return false;
    cache.departments.push(department);
    save(`the department "${department}"`, () => db.from('departments').insert({ name: department }));
    return true;
  }

  function saveTeam(team) {
    const department = team.department;
    if (!departments().includes(department)) return false;
    const eligible = users().filter((user) => user.role === 'employee' && user.dept === department);
    const eligibleIds = new Set(eligible.map((user) => user.id));
    const leaderId = eligibleIds.has(team.leaderId) ? team.leaderId : '';
    const name = teamNameForLeader(leaderId, department, team.id);
    const memberIds = [...new Set(team.memberIds || [])].filter((id) => eligibleIds.has(id) && id !== leaderId);
    if (!leaderId || !name || !memberIds.length) return false;

    const saved = { id: team.id || crypto.randomUUID(), name, department, leaderId, memberIds };
    const assignedIds = new Set([leaderId, ...memberIds]);
    const next = cache.teams.map((item) => {
      if (item.id === saved.id) return saved;
      return {
        ...item,
        leaderId: assignedIds.has(item.leaderId) ? '' : item.leaderId,
        memberIds: (item.memberIds || []).filter((id) => !assignedIds.has(id)),
      };
    });
    if (!cache.teams.some((item) => item.id === saved.id)) next.push(saved);
    cache.teams = next;
    save(`the team "${name}"`, () => db.rpc('save_team', {
      p_id: saved.id, p_name: name, p_department: department, p_leader: leaderId, p_members: memberIds,
    }));
    return saved;
  }

  /** The team an employee leads or belongs to, if any. */
  const teamFor = (userId) => teams().find((team) => team.leaderId === userId || (team.memberIds || []).includes(userId)) || null;

  /* ---------- Settings (set by the Owner) ---------- */
  const settings = () => ({ ...cache.settings });
  function saveSettings(patch) {
    Object.assign(cache.settings, patch);
    save('the settings', () => db.from('settings').upsert(
      Object.entries(patch).map(([key, value]) => ({ key, value })),
    ));
  }

  /* ---------- Reports ---------- */
  const reports = () => cache.reports;
  const isUuid = (id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id));

  function addReport(r) {
    const report = { ...r, id: isUuid(r.id) ? r.id : crypto.randomUUID(), createdAt: r.createdAt || Date.now() };
    cache.reports.push(report);
    save('your report', () => db.from('reports').insert(reportToRow(report)).select('id').single());
    return report;
  }
  function updateReport(id, patch) {
    const report = cache.reports.find((r) => r.id === id);
    if (!report) return;
    Object.assign(report, patch, { updatedAt: Date.now() });
    save('your report', () => db.from('reports').update(reportToRow(report)).eq('id', id).select('id').single());
  }
  function deleteReport(id) {
    cache.reports = cache.reports.filter((r) => r.id !== id);
    save('the deletion', () => db.from('reports').delete().eq('id', id));
  }

  /* ---------- Key codes ---------- */
  const taskCodes = () => cache.taskCodes;

  /** Key codes an employee may use: their department's, plus codes with no department. */
  function taskCodesFor(user) {
    const dept = user && user.dept;
    return taskCodes().filter((task) => !task.department || task.department === dept);
  }

  function saveTaskCode(task, originalCode = '') {
    const list = cache.taskCodes;
    if (originalCode && !list.some((item) => item.code === originalCode)) return false;
    if (list.some((item) => item.code === task.code && item.code !== originalCode)) return false;
    const index = originalCode ? list.findIndex((item) => item.code === originalCode) : -1;
    const next = index >= 0 ? { ...list[index], ...task } : { ...task, points: 0 };
    if (index >= 0) list[index] = next; else list.push(next);
    syncTaskCodes(list);
    const row = codeToRow(next);
    save(`the key code ${next.code}`, () => (index >= 0
      ? db.from('key_codes').update(row).eq('code', originalCode).select('code').single()
      : db.from('key_codes').insert({ ...row, points: 0 }).select('code').single()));
    return true;
  }

  function saveTaskPoints(code, points) {
    const task = cache.taskCodes.find((item) => item.code === code);
    if (!task) return false;
    const value = Number(points) || 0;
    if (task.points === value) return true;
    task.points = value;
    syncTaskCodes(cache.taskCodes);
    save(`points for ${code}`, () => db.from('key_codes').update({ points: value }).eq('code', code).select('code').single());
    return true;
  }

  /**
   * Points for a list of report tasks, using the Owner's points per key task.
   * Returns { total, lines: [{ code, label, qty, each, points }], unset } — unset = tasks whose code has no points yet.
   */
  function reportPoints(tasks) {
    // Own tasks (custom: true) carry the employee's own time. The Owner's setting decides how it counts:
    // 'exclude' = their time is left out of the hours used for performance; 'points' = 1 point per minute.
    const mode = settings().customTaskMode === 'points' ? 'points' : 'exclude';
    let ownMinutes = 0;
    const lines = (tasks || []).map((entry) => {
      const qty = Number(entry.qty) || 0;
      if (entry.custom) {
        const minutes = Number(entry.minutes) || 0;
        ownMinutes += minutes;
        return { code: entry.code, label: entry.label || U.codeWords(entry.code), qty, each: 0, minutes, custom: true,
          points: mode === 'points' ? minutes : 0 };
      }
      const task = taskCodes().find((item) => item.code === entry.code);
      const each = Number(task && task.points) || 0;
      return { code: entry.code, label: task ? task.label : '', qty, each, points: qty * each };
    });
    return {
      lines,
      mode,
      ownMinutes,
      excludedHours: mode === 'exclude' ? ownMinutes / 60 : 0,
      total: lines.reduce((sum, line) => sum + line.points, 0),
      unset: lines.filter((line) => !line.custom && line.qty > 0 && !line.each).length,
    };
  }

  function estimateTaskMinutes(tasks) {
    return (tasks || []).reduce((estimate, entry) => {
      if (entry.custom) { estimate.minutes += Number(entry.minutes) || 0; return estimate; }
      const task = taskCodes().find((item) => item.code === entry.code);
      const minutes = Number(task && (task.referenceMinutes || task.points));
      const quantity = Number(entry.qty) || 0;
      if (minutes > 0 && quantity > 0) estimate.minutes += minutes * quantity;
      else estimate.missing += 1;
      return estimate;
    }, { minutes: 0, missing: 0 });
  }

  /* ---------- Calculations ---------- */
  const reportDays = (r) => U.daysInRange(r.startDate, r.endDate || r.startDate);

  /** Hours per day (Sun..Sat). Date-range reports are split evenly across their days. */
  function dailyHours(userId, weekStart) {
    const arr = Array(7).fill(0);
    const weekDays = [...Array(7)].map((_, i) => U.toISO(U.addDays(weekStart, i)));
    reports().filter((r) => r.userId === userId).forEach((r) => {
      const days = reportDays(r);
      const perDay = r.hours / days.length;
      days.forEach((d) => {
        const i = weekDays.indexOf(d);
        if (i > -1) arr[i] += perDay;
      });
    });
    return arr;
  }

  const weeklyHours = (userId, weekStart) => dailyHours(userId, weekStart).reduce((a, b) => a + b, 0);

  /** Reports that touch the given week. Pass userId = null for everyone. */
  function reportsInWeek(userId, weekStart) {
    const ws = U.toISO(weekStart);
    const we = U.toISO(U.addDays(weekStart, 6));
    return reports()
      .filter((r) => (!userId || r.userId === userId) && r.startDate <= we && (r.endDate || r.startDate) >= ws)
      .sort((a, b) => b.startDate.localeCompare(a.startDate) || b.createdAt - a.createdAt);
  }

  /** [{ code, qty }] sorted by qty, summed across reports. */
  function taskTotals(list) {
    const map = {};
    list.forEach((r) => r.tasks.forEach((t) => { map[t.code] = (map[t.code] || 0) + t.qty; }));
    return Object.entries(map).map(([code, qty]) => ({ code, qty })).sort((a, b) => b.qty - a.qty);
  }

  /* The prototype's demo helpers have no job here. */
  const init = () => {};
  const resetDemo = () => {};

  return {
    db, auth, load, currentUser, signIn, signUp, signOut, signupDepartments, isSaving: () => pending > 0,
    users, getUser, findUserByEmail, updateUserProfilePhoto,
    departments, addDepartment, teams, teamNameForLeader, saveTeam, updateEmployeeBonusSettings,
    reports, addReport, updateReport, deleteReport, reportDays,
    taskCodes, taskCodesFor, saveTaskCode, saveTaskPoints, reportPoints,
    estimateTaskMinutes,
    dailyHours, weeklyHours, reportsInWeek, taskTotals,
    employment, traineeEndDate, settings, saveSettings, teamFor,
    init, resetDemo,
  };
})();

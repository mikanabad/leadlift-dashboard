/* =========================================================
   Data layer (browser localStorage)
   ---------------------------------------------------------
   DEMO ONLY: everything is saved in this browser. To share
   data between real users, replace these functions with
   calls to your own backend / database (e.g. Firebase,
   Supabase, or a Node/Express API). The rest of the app
   only talks to `Store`, so this is the one file to swap.
   ========================================================= */

const Store = (() => {
  const KEYS = {
    users: 'll_users',
    reports: 'll_reports',
    session: 'll_session',
    taskCodes: 'll_task_codes',
    departments: 'll_departments',
    teams: 'll_teams',
    settings: 'll_settings',
  };

  // Falls back to memory if localStorage is blocked (some previews / private modes).
  const mem = {};
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch { return mem[k] ?? null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { mem[k] = v; } },
    del(k) { try { localStorage.removeItem(k); } catch { delete mem[k]; } },
  };
  const read = (k, fallback) => {
    const raw = ls.get(k);
    if (raw == null) return fallback;
    try { return JSON.parse(raw); } catch { return fallback; }
  };
  const write = (k, v) => ls.set(k, JSON.stringify(v));

  /* Simple string hash — NOT real security. Use bcrypt/argon2 on a server in production. */
  function hash(str) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }
  const hashPassword = (p) => hash(`leadlift::${p}`);

  /* ---------- Users ---------- */
  const users = () => read(KEYS.users, []);
  const saveUsers = (list) => write(KEYS.users, list);
  const getUser = (id) => users().find((u) => u.id === id);
  const findUserByEmail = (email) => users().find((u) => u.email === email.trim().toLowerCase());
  const departments = () => read(KEYS.departments, APP_CONFIG.departments.slice());
  const teams = () => read(KEYS.teams, []);
  function addUser(u) {
    const list = users();
    list.push(u);
    saveUsers(list);
    return u;
  }

  function updateUserProfilePhoto(userId, photo) {
    if (typeof photo !== 'string' || photo.length > 600000
      || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo)) return false;
    const list = users();
    const index = list.findIndex((user) => user.id === userId);
    if (index < 0) return false;
    list[index] = { ...list[index], profilePhoto: photo };
    saveUsers(list);
    return true;
  }

  function ensureDemoOwner() {
    if (users().some((user) => user.role === 'owner')) return;
    addUser({
      id: 'u_owner',
      name: 'Sir Swen',
      email: 'swen@leadlift.com',
      password: hashPassword('swen123'),
      role: 'owner',
      dept: null,
      createdAt: Date.now(),
    });
  }

  /** One shared Team Lead account per department. Every team lead of that department signs in with it. */
  function demoTeamLeadList() {
    const pass = hashPassword('tl123');
    return [
      { id: 'u_admin', name: 'On-page Team Lead', email: 'tl-onpage@leadlift.com', password: pass, role: 'admin', dept: 'On-page Team' },
      { id: 'u_tl_citation', name: 'Citation Team Lead', email: 'tl-citation@leadlift.com', password: pass, role: 'admin', dept: 'Citation Team' },
      { id: 'u_tl_grm', name: 'G&RM Team Lead', email: 'tl-grm@leadlift.com', password: pass, role: 'admin', dept: 'Google & Reputation Management' },
    ];
  }

  /** The Team Lead account of a department, if there is one. */
  function teamLeadFor(dept) {
    return users().find((user) => user.role === 'admin' && user.dept === dept) || null;
  }

  /**
   * One-time: the old company-wide Admin account becomes the On-page Team Lead account,
   * and each built-in department gets its Team Lead account. A Team Lead with no department is
   * given the first department that has no Team Lead yet.
   */
  function ensureDemoTeamLeads() {
    if (ls.get('ll_team_leads') === '1') return;
    let list = users().map((user) => (user.id === 'u_admin' && user.email === 'admin@leadlift.com'
      ? { ...user, ...demoTeamLeadList()[0], createdAt: user.createdAt || Date.now() } : user));
    demoTeamLeadList().forEach((lead) => {
      if (!list.some((user) => user.id === lead.id || (user.role === 'admin' && user.dept === lead.dept)
        || user.email === lead.email)) list.push({ ...lead, createdAt: Date.now() });
    });
    list = list.map((user) => {
      if (user.role !== 'admin' || user.dept) return user;
      const free = departments().find((d) => !list.some((other) => other.role === 'admin' && other.dept === d));
      return free ? { ...user, dept: free } : user;
    });
    saveUsers(list);
    ls.set('ll_team_leads', '1');
  }

  function demoEmployeeList() {
    const demoPass = hashPassword('demo123');
    return [
      { id: 'u_maria', name: 'Maria Santos', email: 'maria@leadlift.com', password: demoPass, role: 'employee', dept: 'On-page Team', startDate: '2021-02-01', base: 7.5, targetPointsPerHour: 60, hourlyWage: APP_CONFIG.defaultHourlyWage, bonusRate: 10, employmentType: 'full-time' },
      { id: 'u_john', name: 'John Reyes', email: 'john@leadlift.com', password: demoPass, role: 'employee', dept: 'On-page Team', startDate: '2024-06-03', base: 6.5, targetPointsPerHour: 60, hourlyWage: APP_CONFIG.defaultHourlyWage, bonusRate: 10, employmentType: 'full-time' },
      { id: 'u_sofia', name: 'Sofia Reyes', email: 'sofia@leadlift.com', password: demoPass, role: 'employee', dept: 'On-page Team', startDate: '2025-01-13', base: 7, targetPointsPerHour: 60, hourlyWage: APP_CONFIG.defaultHourlyWage, bonusRate: 10, employmentType: 'part-time' },
      { id: 'u_angela', name: 'Angela Cruz', email: 'angela@leadlift.com', password: demoPass, role: 'employee', dept: 'Citation Team', startDate: '2020-06-15', base: 6.75, targetPointsPerHour: 60, hourlyWage: APP_CONFIG.defaultHourlyWage, bonusRate: 10, employmentType: 'full-time' },
      { id: 'u_mark', name: 'Mark Dela Rosa', email: 'mark@leadlift.com', password: demoPass, role: 'employee', dept: 'Citation Team', startDate: '2023-08-21', base: 7.75, targetPointsPerHour: 60, hourlyWage: APP_CONFIG.defaultHourlyWage, bonusRate: 10, employmentType: 'full-time' },
      { id: 'u_paolo', name: 'Paolo Garcia', email: 'paolo@leadlift.com', password: demoPass, role: 'employee', dept: 'Citation Team', startDate: '2022-04-04', base: 7, targetPointsPerHour: 60, hourlyWage: APP_CONFIG.defaultHourlyWage, bonusRate: 10, employmentType: 'full-time' },
      { id: 'u_carla', name: 'Carla Mendoza', email: 'carla@leadlift.com', password: demoPass, role: 'employee', dept: 'Google & Reputation Management', startDate: '2021-09-06', base: 7.25, targetPointsPerHour: 60, hourlyWage: APP_CONFIG.defaultHourlyWage, bonusRate: 10, employmentType: 'full-time' },
      { id: 'u_rafael', name: 'Rafael Bautista', email: 'rafael@leadlift.com', password: demoPass, role: 'employee', dept: 'Google & Reputation Management', startDate: '2024-02-19', base: 6.75, targetPointsPerHour: 60, hourlyWage: APP_CONFIG.defaultHourlyWage, bonusRate: 10, employmentType: 'full-time' },
    ];
  }

  function ensureDemoEmployees() {
    const demoList = demoEmployeeList();
    const existing = users();
    const missing = demoList.filter((demo) => !existing.some((user) => user.id === demo.id
      || user.email === demo.email));
    let changed = missing.length > 0;
    const next = existing.map((user) => {
      const demo = demoList.find((item) => item.id === user.id);
      if (!demo || user.role !== 'employee') return user;
      const updated = { ...user };
      ['targetPointsPerHour', 'hourlyWage', 'bonusRate', 'startDate', 'employmentType'].forEach((key) => {
        if (updated[key] == null) {
          updated[key] = demo[key];
          changed = true;
        }
      });
      const oldTarget = demo.dept === 'On-page Team' ? 0.5 : 1.5;
      if (updated.targetPointsPerHour === oldTarget) {
        updated.targetPointsPerHour = demo.targetPointsPerHour;
        changed = true;
      }
      return updated;
    });
    missing.forEach(({ base, ...demo }) => next.push({ ...demo, createdAt: Date.now() }));
    if (changed) saveUsers(next);

    const currentReports = reports();
    const newReports = missing.filter((user) => !currentReports.some((report) => report.userId === user.id));
    if (newReports.length) saveReports([...currentReports, ...generateDemoReports(newReports)]);
  }

  /* One-time move of older saved accounts to the $3 starting wage.
     Runs once per browser, so wages the owner sets afterwards are kept. */
  function migrateStartingWages() {
    if (ls.get('ll_wage_migration') === '1') return;
    const wage = APP_CONFIG.defaultHourlyWage;
    const next = users().map((user) => (user.role === 'employee' ? { ...user, hourlyWage: wage } : user));
    saveUsers(next);
    ls.set('ll_wage_migration', '1');
  }

  /* ---------- Employment type (Full-time / Part-time / Trainee) ---------- */
  const typeLabel = (id) => (APP_CONFIG.employmentTypes.find((t) => t.id === id) || {}).label || 'Full-time';

  /** First day the person is no longer a trainee: start date + traineeDays. */
  function traineeEndDate(user) {
    if (!U.isValidEmploymentStartDate(user.startDate, U.parse('9999-12-31'))) return '';
    return U.toISO(U.addDays(U.parse(user.startDate), APP_CONFIG.traineeDays));
  }

  /** Current employment for display: works even before the stored type is updated. */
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

  /** Saves the switch for trainees whose 2 weeks are over, and gives older accounts a type. */
  function migrateEmploymentTypes() {
    let changed = false;
    const next = users().map((user) => {
      if (user.role !== 'employee') return user;
      if (!user.employmentType) { changed = true; return { ...user, employmentType: 'full-time' }; }
      if (user.employmentType !== 'trainee') return user;
      const current = employment(user);
      if (current.isTrainee) return user;
      changed = true;
      return { ...user, employmentType: current.type, traineeCompletedOn: traineeEndDate(user) };
    });
    if (changed) saveUsers(next);
  }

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

  function migrateTeamNames() {
    const list = teams();
    const nameSets = new Map();
    const leaderFor = (team) => users().find((user) => user.id === team.leaderId
      && user.role === 'employee' && user.dept === team.department);
    const reserve = (department, name) => {
      if (!nameSets.has(department)) nameSets.set(department, new Set());
      nameSets.get(department).add(name.toLowerCase());
    };

    list.filter((team) => !leaderFor(team)).forEach((team) => reserve(team.department, team.name));
    let changed = false;
    const next = list.map((team) => {
      const leader = leaderFor(team);
      if (!leader) return team;
      const baseName = teamNameFromLeader(leader);
      const names = nameSets.get(team.department) || new Set();
      let name = baseName;
      let suffix = 2;
      while (names.has(name.toLowerCase())) {
        name = `${baseName} ${suffix}`;
        suffix += 1;
      }
      reserve(team.department, name);
      if (team.name === name) return team;
      changed = true;
      return { ...team, name };
    });
    if (changed) write(KEYS.teams, next);
  }

  function createDemoTeams() {
    const employeeList = users().filter((user) => user.role === 'employee');
    return departments().flatMap((department, departmentIndex) => {
      const members = employeeList.filter((user) => user.dept === department);
      const preferredLeaderId = department === 'On-page Team' ? 'u_maria'
        : department === 'Citation Team' ? 'u_angela'
          : department === 'Google & Reputation Management' ? 'u_carla' : '';
      const leader = members.find((user) => user.id === preferredLeaderId) || members[0];
      if (!leader) return [];
      return Array.from({ length: 1 }, (_, index) => ({
        id: `demo-team-${departmentIndex + 1}-${index + 1}`,
        name: index === 0 && leader ? teamNameFromLeader(leader) : `Team ${index + 1}`,
        department,
        leaderId: index === 0 && leader ? leader.id : '',
        memberIds: index === 0 ? members.filter((user) => user.id !== (leader && leader.id)).map((user) => user.id) : [],
      }));
    });
  }

  function isLegacyDemoTeams(list) {
    return list.length === APP_CONFIG.departments.length && APP_CONFIG.departments.every((department, index) => (
      list.some((team) => team.id === `team-${index + 1}` && team.name === department
        && team.department === department && !team.leaderId)
    ));
  }

  function initializeOrganization() {
    if (ls.get(KEYS.departments) == null) write(KEYS.departments, APP_CONFIG.departments.slice());
    // Built-in departments added in later versions appear in browsers that already have saved data.
    const missingDepartments = APP_CONFIG.departments.filter((d) => !departments().includes(d));
    if (missingDepartments.length) write(KEYS.departments, [...departments(), ...missingDepartments]);
    const storedTeams = ls.get(KEYS.teams);
    if (storedTeams == null || isLegacyDemoTeams(teams())) write(KEYS.teams, createDemoTeams());
    // Remove leftover empty placeholder teams ("Team 2" … "Team 5") from older demo data.
    const cleaned = teams().filter((team) => !(String(team.id).startsWith('demo-team-')
      && !team.leaderId && !(team.memberIds || []).length));
    if (cleaned.length !== teams().length) write(KEYS.teams, cleaned);
    // A built-in department with demo employees but no team yet gets its demo team.
    if (ls.get(KEYS.teams) != null) {
      const existing = teams();
      const fresh = createDemoTeams().filter((team) => APP_CONFIG.departments.includes(team.department)
        && !existing.some((item) => item.department === team.department)
        && !existing.some((item) => item.id === team.id));
      if (fresh.length) write(KEYS.teams, [...existing, ...fresh]);
    }
    migrateTeamNames();
  }

  function addDepartment(name) {
    const department = name.trim();
    if (!department || departments().some((item) => item.toLowerCase() === department.toLowerCase())) return false;
    write(KEYS.departments, [...departments(), department]);
    return true;
  }

  function saveTeam(team) {
    const list = teams();
    const department = team.department;
    if (!departments().includes(department)) return false;

    const eligible = users().filter((user) => user.role === 'employee' && user.dept === department);
    const eligibleIds = new Set(eligible.map((user) => user.id));
    const leaderId = eligibleIds.has(team.leaderId) ? team.leaderId : '';
    const name = teamNameForLeader(leaderId, department, team.id);
    const memberIds = [...new Set(team.memberIds || [])].filter((id) => eligibleIds.has(id) && id !== leaderId);
    if (!leaderId || !name || !memberIds.length) return false;

    const saved = { id: team.id || U.uid('team'), name, department, leaderId, memberIds };
    const assignedIds = new Set([leaderId, ...memberIds]);
    const next = list.map((item) => {
      if (item.id === saved.id) return saved;
      return {
        ...item,
        leaderId: assignedIds.has(item.leaderId) ? '' : item.leaderId,
        memberIds: (item.memberIds || []).filter((id) => !assignedIds.has(id)),
      };
    });
    if (!list.some((item) => item.id === saved.id)) next.push(saved);
    write(KEYS.teams, next);
    return saved;
  }

  function updateEmployeeBonusSettings(userId, settings) {
    const list = users();
    const index = list.findIndex((user) => user.id === userId && user.role === 'employee');
    if (index < 0) return false;
    list[index] = {
      ...list[index],
      targetPointsPerHour: Number(settings.targetPointsPerHour) || 0,
      hourlyWage: Number(settings.hourlyWage) || 0,
      bonusRate: Number(settings.bonusRate) || 0,
    };
    saveUsers(list);
    return true;
  }

  /* ---------- Settings (set by the Owner) ---------- */
  // showPointsToEmployees: on, so employees testing the prototype see their points. The Owner can turn it off.
  // customTaskMode: how employees' own tasks count ('exclude' = time left out of performance, 'points' = 1 point per minute).
  const DEFAULT_SETTINGS = { teamBoard: true, teamBoardNames: true, showPointsToEmployees: true, customTaskMode: 'exclude' };
  const settings = () => ({ ...DEFAULT_SETTINGS, ...read(KEYS.settings, {}) });
  const saveSettings = (patch) => write(KEYS.settings, { ...settings(), ...patch });

  /** The team an employee leads or belongs to, if any. */
  const teamFor = (userId) => teams().find((team) => team.leaderId === userId || (team.memberIds || []).includes(userId)) || null;

  /* ---------- Session ---------- */
  const getSession = () => read(KEYS.session, null);
  const setSession = (userId) => write(KEYS.session, { userId, at: Date.now() });
  const clearSession = () => ls.del(KEYS.session);

  /* ---------- Reports ---------- */
  const reports = () => read(KEYS.reports, []);
  const saveReports = (list) => write(KEYS.reports, list);
  function migrateReportKeyCodes() {
    const list = reports();
    let changed = false;
    list.forEach((report) => {
      if (!Array.isArray(report.tasks)) {
        report.tasks = [];
        changed = true;
      }
      if (!report.tasks.length && report.notes) {
        const tasks = U.extractKeyCodes(report.notes);
        if (tasks.length) {
          report.tasks = tasks;
          changed = true;
        }
      }
    });
    if (changed) saveReports(list);
  }
  function addReport(r) {
    const list = reports();
    list.push(r);
    saveReports(list);
    return r;
  }
  function updateReport(id, patch) {
    saveReports(reports().map((r) => (r.id === id ? { ...r, ...patch, updatedAt: Date.now() } : r)));
  }
  function deleteReport(id) {
    saveReports(reports().filter((r) => r.id !== id));
  }

  /* ---------- Task code reference ---------- */
  function syncTaskCodes(list) {
    TASK_CODES.splice(0, TASK_CODES.length, ...list);
    Object.keys(TASK_CODE_MAP).forEach((code) => delete TASK_CODE_MAP[code]);
    TASK_CODES.forEach((task) => { TASK_CODE_MAP[task.code] = task; });
  }
  const taskCodes = () => read(KEYS.taskCodes, DEFAULT_TASK_CODES);
  function initializeDemoTaskPoints() {
    const list = taskCodes();
    let changed = false;
    DEFAULT_TASK_CODES.forEach((defaultTask) => {
      if (!list.some((task) => task.code === defaultTask.code)) {
        list.push({ ...defaultTask });
        changed = true;
      }
    });
    list.forEach((task) => {
      const reference = TASK_CODE_REFERENCE[task.code];
      if (reference) {
        const values = {
          ratePerHour: reference.ratePerHour,
          referenceMinutes: reference.referenceMinutes,
          referenceHours: reference.referenceMinutes / 60,
          proof: reference.proof,
        };
        Object.entries(values).forEach(([key, value]) => {
          if (task[key] !== value) {
            task[key] = value;
            changed = true;
          }
        });
        if (task.points == null || (task.points === 1 && reference.referenceMinutes !== 1)) {
          task.points = reference.referenceMinutes;
          changed = true;
        }
      } else if (task.points == null || (task.points === 1 && !task.referenceMinutes)) {
        task.points = 0;
        changed = true;
      }
    });
    if (changed) {
      write(KEYS.taskCodes, list);
      syncTaskCodes(list);
    }
  }

  function saveTaskCode(task, originalCode = '') {
    const list = taskCodes();
    if (originalCode && !list.some((item) => item.code === originalCode)) return false;
    if (list.some((item) => item.code === task.code && item.code !== originalCode)) return false;
    const index = originalCode ? list.findIndex((item) => item.code === originalCode) : -1;
    if (index >= 0) list[index] = { ...list[index], ...task };
    else list.push(task);
    write(KEYS.taskCodes, list);
    syncTaskCodes(list);
    return true;
  }

  function saveTaskPoints(code, points) {
    const list = taskCodes();
    const task = list.find((item) => item.code === code);
    if (!task) return false;
    // Points only. Reference time, tasks per hour and proof are reference information that admins manage.
    task.points = Number(points) || 0;
    write(KEYS.taskCodes, list);
    syncTaskCodes(list);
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
      // Hours to leave out of performance (only in 'exclude' mode).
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

  /* ---------- Demo data ---------- */
  function generateDemoReports(people) {
    let s = 20261219;
    const rand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const notes = [
      'All tasks done, no blockers.',
      'Waiting on client for logo files.',
      'Two listings pending verification.',
      'Fixed plugin conflict on one site.',
      'Finished early and helped with QA.',
      '',
    ];

    const today = U.today();
    const thisWeek = U.weekStart(today);
    const out = [];
    people.forEach((p) => {
      const pool = DEMO_CODE_POOLS[p.dept];
      [-2, -1, 0].forEach((w) => {
        const ws = U.addDays(thisWeek, w * 7);
        let d = 0;
        while (d < 7) {
          const date = U.addDays(ws, d);
          if (date > today) break;
          const performanceDemoDay = p.id === 'u_maria' && w === 0 && d === 0;
          if (!performanceDemoDay && rand() < 0.14) { d++; continue; } // day off
          const canDouble = d < 6 && U.addDays(date, 1) <= today;
          const days = performanceDemoDay ? 1 : canDouble && rand() < 0.22 ? 2 : 1;
          const hours = performanceDemoDay ? 8 : days * (p.base + Math.round(rand() * 8) / 4 - 0.75);
          const tasks = [];
          if (performanceDemoDay) {
            tasks.push(
              { code: '##gbp-create-pending', qty: 30 },
              { code: '##gbp-description', qty: 30 },
              { code: '##gmb-address-updated', qty: 20 },
            );
          } else if (!pool.some((code) => TASK_CODE_REFERENCE[code])) {
            // Department codes without a reference time: a few tasks with small quantities (or none at all).
            const n = Math.min(pool.length, 1 + Math.floor(rand() * 3));
            while (tasks.length < n) {
              const code = pool[Math.floor(rand() * pool.length)];
              if (!tasks.find((t) => t.code === code)) tasks.push({ code, qty: 1 + Math.floor(rand() * 12) });
            }
          } else {
            // Realistic workload: task reference time fills roughly 70–98% of the hours logged.
            const timed = pool.filter((code) => TASK_CODE_REFERENCE[code]);
            const targetMinutes = Math.round(hours * 4) / 4 * 60 * (0.7 + rand() * 0.28);
            const n = Math.min(timed.length, 2 + Math.floor(rand() * 3));
            while (tasks.length < n) {
              const code = timed[Math.floor(rand() * timed.length)];
              if (!tasks.find((t) => t.code === code)) tasks.push({ code, qty: 1 });
            }
            const weights = tasks.map(() => 0.5 + rand());
            const weightSum = weights.reduce((a, b) => a + b, 0);
            tasks.forEach((task, i) => {
              const minutes = TASK_CODE_REFERENCE[task.code].referenceMinutes;
              task.qty = Math.max(1, Math.round((targetMinutes * weights[i] / weightSum) / minutes));
            });
          }
          out.push({
            id: U.uid('r'),
            userId: p.id,
            startDate: U.toISO(date),
            endDate: U.toISO(U.addDays(date, days - 1)),
            hours: Math.round(hours * 4) / 4,
            tasks,
            notes: demoProofNotes(tasks, performanceDemoDay
              ? 'Demo performance scenario: estimated task time is 8 hours 10 minutes against 8 reported hours.'
              : notes[Math.floor(rand() * notes.length)], d + p.id.length),
            createdAt: date.getTime() + 18 * 3600 * 1000,
            ...(performanceDemoDay ? { demoScenario: true } : {}),
          });
          d += days;
        }
      });
    });
    return out;
  }

  /** Demo report text with proof under each key code, so demo reports follow the proof rule. */
  function demoProofNotes(tasks, note, seed) {
    const lines = note ? [note, ''] : [];
    tasks.forEach((task, i) => {
      const site = `client-${(seed + i * 7) % 90 + 10}.example.com`;
      lines.push(task.code, `https://${site}/${task.code.slice(2)}${task.qty > 1 ? ` - ${task.qty}` : ''}`, '');
    });
    return lines.join('\n').trim();
  }

  function ensureDemoPerformanceScenario() {
    const userId = 'u_maria';
    if (!getUser(userId)) return;
    const weekStart = U.weekStart(U.today());
    const weekKey = U.toISO(weekStart);
    const scenarioId = `demo-performance-${weekKey}`;
    const allReports = reports();
    if (allReports.some((report) => report.id === scenarioId
      || (report.userId === userId && report.demoScenario
        && report.startDate <= U.toISO(U.addDays(weekStart, 6))
        && (report.endDate || report.startDate) >= weekKey))) return;
    const existing = allReports.filter((report) => report.userId === userId);
    const seedNotes = new Set([
      'All tasks done, no blockers.',
      'Waiting on client for logo files.',
      'Two listings pending verification.',
      'Fixed plugin conflict on one site.',
      'Finished early and helped with QA.',
      '',
    ]);
    const seededReport = existing.find((report) => report.startDate >= weekKey
      && report.startDate <= U.toISO(U.addDays(weekStart, 6))
      && report.createdAt === U.parse(report.startDate).getTime() + 18 * 3600 * 1000
      && [...seedNotes].some((note) => String(report.notes || '').startsWith(note)));
    const scenario = {
      hours: 8,
      tasks: [
        { code: '##gbp-create-pending', qty: 30 },
        { code: '##gbp-description', qty: 30 },
        { code: '##gmb-address-updated', qty: 20 },
      ],
      notes: '',
      demoScenario: true,
    };
    scenario.notes = demoProofNotes(scenario.tasks, 'Demo performance scenario: estimated task time is 8 hours 10 minutes against 8 reported hours.', 3);
    if (seededReport) {
      saveReports(allReports.map((report) => (report.id === seededReport.id
        ? { ...report, ...scenario, endDate: report.startDate, updatedAt: Date.now() } : report)));
      return;
    }
    const usedDays = new Set(existing.flatMap((report) => reportDays(report)));
    const availableDate = [...Array(7)].map((_, index) => U.toISO(U.addDays(weekStart, index)))
      .find((date) => date <= U.toISO(U.today()) && !usedDays.has(date));
    if (!availableDate) return;
    addReport({
      id: scenarioId,
      userId,
      startDate: availableDate,
      endDate: availableDate,
      ...scenario,
      createdAt: U.parse(availableDate).getTime() + 18 * 3600 * 1000,
    });
  }

  function seed() {
    const people = [
      { id: 'u_owner', name: 'Sir Swen', email: 'swen@leadlift.com', password: hashPassword('swen123'), role: 'owner', dept: null },
      ...demoTeamLeadList(),
      ...demoEmployeeList(),
    ];
    saveUsers(people.map(({ base, ...user }) => ({ ...user, createdAt: Date.now() })));
    saveReports(generateDemoReports(people.filter((user) => user.role === 'employee')));
  }

  /** One-time: drop key codes named after a single platform (see RETIRED_TASK_CODES) from the saved list. */
  function removeRetiredTaskCodes() {
    if (ls.get('ll_retired_codes') === '1') return;
    const list = taskCodes();
    const kept = list.filter((task) => !RETIRED_TASK_CODES.includes(task.code));
    if (kept.length !== list.length) {
      write(KEYS.taskCodes, kept);
      syncTaskCodes(kept);
    }
    ls.set('ll_retired_codes', '1');
  }

  /**
   * One-time: give saved key codes their department, category and task name from the task sheet.
   * Codes an admin added before departments existed get '' (usable by every department) until an admin picks one.
   * Points are left exactly as they are.
   */
  function assignCodeDepartments() {
    if (ls.get('ll_code_departments') === '1') return;
    const list = taskCodes().map((task) => {
      const builtIn = TASK_CODES_BUILT_IN.find((item) => item.code === task.code);
      if (builtIn) return { ...task, department: builtIn.department, category: builtIn.category, label: builtIn.label };
      return { ...task, department: task.department || '' };
    });
    write(KEYS.taskCodes, list);
    syncTaskCodes(list);
    ls.set('ll_code_departments', '1');
  }

  /** Key codes an employee may use: their department's, plus codes with no department. */
  function taskCodesFor(user) {
    const dept = user && user.dept;
    return taskCodes().filter((task) => !task.department || task.department === dept);
  }

  function init() {
    removeRetiredTaskCodes();
    const savedCodes = ls.get(KEYS.taskCodes);
    const codes = savedCodes == null ? DEFAULT_TASK_CODES : read(KEYS.taskCodes, DEFAULT_TASK_CODES);
    if (savedCodes == null) write(KEYS.taskCodes, codes);
    syncTaskCodes(codes);
    initializeDemoTaskPoints();
    assignCodeDepartments();
    if (ls.get(KEYS.users) == null) seed();
    // One-time refresh of demo reports (v6: demo report text carries proof under each key code). Reports employees added stay.
    if (ls.get('ll_demo_version') !== '6') {
      const seeded = (r) => r.demoScenario || (!r.updatedAt && demoEmployeeList().some((u) => u.id === r.userId)
        && r.createdAt === U.parse(r.startDate).getTime() + 18 * 3600 * 1000);
      const keep = reports().filter((r) => !seeded(r));
      const demoUsers = demoEmployeeList().filter((u) => getUser(u.id));
      saveReports([...keep, ...generateDemoReports(demoUsers).filter((r) => !keep.some((k) => k.userId === r.userId
        && reportDays(k).some((d) => reportDays(r).includes(d))))]);
      ls.set('ll_demo_version', '6');
    }
    ensureDemoOwner();
    ensureDemoEmployees();
    migrateStartingWages();
    migrateEmploymentTypes();
    initializeOrganization();
    ensureDemoTeamLeads();
    migrateReportKeyCodes();
    ensureDemoPerformanceScenario();
  }

  function resetDemo() {
    Object.values(KEYS).forEach((k) => ls.del(k));
    write(KEYS.taskCodes, DEFAULT_TASK_CODES);
    syncTaskCodes(DEFAULT_TASK_CODES);
    initializeDemoTaskPoints();
    seed();
    initializeOrganization();
    ls.set('ll_team_leads', '1');
    ensureDemoPerformanceScenario();
  }

  return {
    hashPassword, users, getUser, findUserByEmail, addUser, teamLeadFor, updateUserProfilePhoto,
    departments, addDepartment, teams, teamNameForLeader, saveTeam, updateEmployeeBonusSettings,
    getSession, setSession, clearSession,
    reports, addReport, updateReport, deleteReport, reportDays,
    taskCodes, taskCodesFor, saveTaskCode, saveTaskPoints, reportPoints,
    estimateTaskMinutes,
    dailyHours, weeklyHours, reportsInWeek, taskTotals,
    employment, traineeEndDate, settings, saveSettings, teamFor,
    init, resetDemo,
  };
})();

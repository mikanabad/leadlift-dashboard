/* =========================================================
   Login / Sign-up (Team Lead + Employee)
   ========================================================= */

const Auth = {
  current() {
    const s = Store.getSession();
    return s ? Store.getUser(s.userId) || null : null;
  },

  logout() {
    Store.clearSession();
    App.route();
  },

  init() {
    const view = document.getElementById('auth-view');
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');

    this.renderDepartments();
    const signupStartDate = document.getElementById('signup-start-date');
    signupStartDate.max = U.toISO(U.today());
    document.getElementById('signup-employment').innerHTML = APP_CONFIG.employmentTypes.map((t, i) => `
      <label><input type="radio" name="employmentType" value="${t.id}" ${i === 0 ? 'checked' : ''}><span>${t.label}</span></label>`).join('');

    // Trainee: ask what they become after 2 weeks and show the date it happens.
    const syncTrainee = () => {
      const isEmployee = signupForm.querySelector('input[name="role"]:checked').value === 'employee';
      const isTrainee = isEmployee && signupForm.querySelector('input[name="employmentType"]:checked').value === 'trainee';
      document.getElementById('field-after-training').hidden = !isTrainee;
      const hint = document.getElementById('trainee-hint');
      hint.hidden = !isTrainee;
      if (!isTrainee) return;
      const after = signupForm.afterTraining.selectedOptions[0].textContent;
      if (!signupStartDate.value) {
        hint.textContent = `The trainee phase lasts ${APP_CONFIG.traineeDays} days from the start date, then the account switches to ${after} automatically.`;
        return;
      }
      const ends = U.addDays(U.parse(signupStartDate.value), APP_CONFIG.traineeDays);
      const done = ends <= U.today();
      hint.textContent = done
        ? `This start date is more than ${APP_CONFIG.traineeDays} days ago, so the trainee phase is already over: the account will be ${after}.`
        : `Trainee until ${U.fmtDate(U.addDays(ends, -1), { month: 'short', day: 'numeric', year: 'numeric' })}, then ${after} automatically from ${U.fmtDate(ends, { month: 'short', day: 'numeric' })}.`;
    };
    signupForm.addEventListener('change', (e) => {
      if (['employmentType', 'afterTraining', 'startDate', 'role'].includes(e.target.name)) syncTrainee();
    });
    signupStartDate.addEventListener('input', syncTrainee);

    // Tabs
    view.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => this.showTab(btn.dataset.tab));
    });

    // Role toggle on sign-up shows the right extra field
    const syncSignupRole = () => {
      const role = signupForm.querySelector('input[name="role"]:checked').value;
      const isEmployee = role === 'employee';
      // Employees and Team Leads both belong to a department.
      document.getElementById('field-dept').hidden = role === 'owner';
      document.getElementById('field-start-date').hidden = !isEmployee;
      signupStartDate.required = isEmployee;
      if (!isEmployee) signupStartDate.value = '';
      document.getElementById('field-admin-code').hidden = role !== 'admin';
      document.getElementById('field-employment').hidden = !isEmployee;
      if (typeof syncTrainee === 'function') syncTrainee();
    };
    signupForm.querySelectorAll('input[name="role"]').forEach((r) => r.addEventListener('change', syncSignupRole));
    syncSignupRole();

    // Demo account shortcuts
    view.querySelectorAll('[data-demo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.showTab('login');
        const [email, pass, role] = btn.dataset.demo.split('|');
        loginForm.email.value = email;
        loginForm.password.value = pass;
        loginForm.querySelector(`input[name="role"][value="${role}"]`).checked = true;
      });
    });

    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(loginForm);
      const role = fd.get('role');
      const user = Store.findUserByEmail(fd.get('email'));
      if (!user || user.password !== Store.hashPassword(fd.get('password'))) {
        return this.error(loginForm, 'Incorrect email or password.');
      }
      if (user.role !== role) {
        const roleName = user.role === 'owner' ? 'the Owner' : user.role === 'admin' ? `the ${user.dept} Team Lead account` : 'an Employee';
        return this.error(loginForm, `This account is registered as ${roleName}. Switch the role above.`);
      }
      Store.setSession(user.id);
      loginForm.reset();
      this.error(loginForm, '');
      App.route();
      UI.toast(`Welcome back, ${user.name.split(' ')[0]}!`);
    });

    signupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(signupForm);
      const name = fd.get('name').trim();
      const email = fd.get('email').trim().toLowerCase();
      const password = fd.get('password');
      const role = fd.get('role');
      const dept = fd.get('dept');
      const startDate = fd.get('startDate');
      const employmentType = fd.get('employmentType') || 'full-time';
      const afterTraining = fd.get('afterTraining') === 'part-time' ? 'part-time' : 'full-time';

      if (name.length < 2) return this.error(signupForm, 'Please enter your full name.');
      if (!/^\S+@\S+\.\S+$/.test(email)) return this.error(signupForm, 'Please enter a valid email.');
      if (password.length < 6) return this.error(signupForm, 'Password must be at least 6 characters.');
      if (password !== fd.get('confirm')) return this.error(signupForm, 'Passwords do not match.');
      if (Store.findUserByEmail(email)) return this.error(signupForm, 'An account with this email already exists.');
      if (!dept) return this.error(signupForm, 'Please choose your department.');
      if (!Store.departments().includes(dept)) return this.error(signupForm, 'Please choose an available department.');
      if (role === 'employee' && !startDate) return this.error(signupForm, 'Please choose your start date at the company.');
      if (role === 'employee' && startDate > U.toISO(U.today())) return this.error(signupForm, 'Start date cannot be in the future.');
      if (role === 'admin' && fd.get('adminCode').trim() !== APP_CONFIG.adminSignupCode) {
        return this.error(signupForm, 'Invalid Team Lead access code.');
      }
      // One shared Team Lead account per department: every team lead of that department uses it.
      const existingLead = role === 'admin' && Store.teamLeadFor(dept);
      if (existingLead) {
        return this.error(signupForm, `${dept} already has its Team Lead account (${existingLead.email}). All ${dept} team leads share that login: ask your Owner for it.`);
      }

      const user = Store.addUser({
        id: U.uid('u'),
        name,
        email,
        password: Store.hashPassword(password),
        role,
        dept,
        startDate: role === 'employee' ? startDate : null,
        ...(role === 'employee' ? { employmentType, ...(employmentType === 'trainee' ? { afterTraining } : {}) } : {}),
        ...(role === 'employee' ? { targetPointsPerHour: 60, hourlyWage: APP_CONFIG.defaultHourlyWage, bonusRate: 10 } : {}),
        createdAt: Date.now(),
      });
      if (user.employmentType === 'trainee') Store.init(); // switches it straight away if the 2 weeks are already over
      Store.setSession(user.id);
      signupForm.reset();
      syncSignupRole();
      this.error(signupForm, '');
      App.route();
      UI.toast(`Account created. Welcome, ${name.split(' ')[0]}!`);
    });
  },

  showTab(tab) {
    if (tab === 'signup') this.renderDepartments();
    document.querySelectorAll('#auth-view [data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    document.getElementById('login-form').hidden = tab !== 'login';
    document.getElementById('signup-form').hidden = tab !== 'signup';
  },

  renderDepartments() {
    const select = document.getElementById('signup-dept');
    if (!select) return;
    const selected = select.value;
    const departments = Store.departments();
    select.innerHTML = '<option value="">Select department…</option>' +
      departments.map((department) => `<option value="${U.esc(department)}">${U.esc(department)}</option>`).join('');
    if (departments.includes(selected)) select.value = selected;
  },

  error(form, msg) {
    const el = form.querySelector('.form-error');
    el.textContent = msg;
    el.hidden = !msg;
  },
};

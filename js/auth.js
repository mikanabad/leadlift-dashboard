/* =========================================================
   Login / Sign-up (live: Supabase Auth)
   ---------------------------------------------------------
   Everyone signs up as an Employee. The Owner and the Team Lead
   accounts (one per department) are set in the database (see supabase/setup.sql, last lines),
   so nobody can give themselves a role from this page.
   ========================================================= */
const Auth = {
  current() {
    return Store.currentUser();
  },
  async logout() {
    await Store.signOut();
    this.showTab('login');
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
      const isTrainee = signupForm.querySelector('input[name="employmentType"]:checked').value === 'trainee';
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
      if (['employmentType', 'afterTraining', 'startDate'].includes(e.target.name)) syncTrainee();
    });
    signupStartDate.addEventListener('input', syncTrainee);
    syncTrainee();

    view.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => this.showTab(btn.dataset.tab));
    });

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(loginForm);
      const email = String(fd.get('email') || '').trim().toLowerCase();
      const password = String(fd.get('password') || '');
      if (!email || !password) return this.error(loginForm, 'Enter your email and password.');
      this.busy(loginForm, true, 'Logging in…');
      try {
        await Store.signIn(email, password);
        loginForm.reset();
        this.error(loginForm, '');
        App.route();
        const user = Auth.current();
        if (user) UI.toast(`Welcome back, ${user.name.split(' ')[0]}!`);
      } catch (error) {
        this.error(loginForm, this.message(error));
      } finally {
        this.busy(loginForm, false);
      }
    });

    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(signupForm);
      const name = String(fd.get('name') || '').trim();
      const email = String(fd.get('email') || '').trim().toLowerCase();
      const password = String(fd.get('password') || '');
      const dept = fd.get('dept');
      const startDate = fd.get('startDate');
      const employmentType = fd.get('employmentType') || 'full-time';
      const afterTraining = fd.get('afterTraining') === 'part-time' ? 'part-time' : 'full-time';
      if (name.length < 2) return this.error(signupForm, 'Please enter your full name.');
      if (!/^\S+@\S+\.\S+$/.test(email)) return this.error(signupForm, 'Please enter a valid email.');
      if (password.length < 8) return this.error(signupForm, 'Password must be at least 8 characters.');
      if (password !== fd.get('confirm')) return this.error(signupForm, 'Passwords do not match.');
      if (!dept) return this.error(signupForm, 'Please choose your department.');
      if (!startDate) return this.error(signupForm, 'Please choose your start date at the company.');
      if (startDate > U.toISO(U.today())) return this.error(signupForm, 'Start date cannot be in the future.');
      this.busy(signupForm, true, 'Creating account…');
      try {
        const result = await Store.signUp({
          name, email, password, dept, startDate, employmentType,
          afterTraining: employmentType === 'trainee' ? afterTraining : null,
        });
        signupForm.reset();
        syncTrainee();
        this.error(signupForm, '');
        if (result.needsConfirmation) {
          this.showTab('login');
          this.error(loginForm, '');
          UI.toast('Account created. Check your email for the confirmation link, then log in.');
          return;
        }
        App.route();
        UI.toast(`Account created. Welcome, ${name.split(' ')[0]}!`);
      } catch (error) {
        this.error(signupForm, this.message(error));
      } finally {
        this.busy(signupForm, false);
      }
    });
  },

  /** Plain-language versions of Supabase's error messages. */
  message(error) {
    const text = String((error && error.message) || error || '');
    if (/invalid login credentials/i.test(text)) return 'Incorrect email or password.';
    if (/email not confirmed/i.test(text)) return 'Confirm your email first: open the link we sent you, then log in.';
    if (/already registered|already exists/i.test(text)) return 'An account with this email already exists. Log in instead.';
    if (/rate limit|too many/i.test(text)) return 'Too many attempts. Wait a minute and try again.';
    if (/failed to fetch|network/i.test(text)) return 'Can’t reach the server. Check your internet connection and try again.';
    return text || 'Something went wrong. Please try again.';
  },

  busy(form, on, label = '') {
    const button = form.querySelector('button[type="submit"]');
    if (!button) return;
    if (on) { button.dataset.label = button.textContent; button.textContent = label; }
    else if (button.dataset.label) button.textContent = button.dataset.label;
    button.disabled = on;
  },

  showTab(tab) {
    if (tab === 'signup') this.renderDepartments();
    document.querySelectorAll('#auth-view [data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    document.getElementById('login-form').hidden = tab !== 'login';
    document.getElementById('signup-form').hidden = tab !== 'signup';
  },

  async renderDepartments() {
    const select = document.getElementById('signup-dept');
    if (!select) return;
    const selected = select.value;
    let departments = [];
    try { departments = await Store.signupDepartments(); } catch (error) { console.error(error); }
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

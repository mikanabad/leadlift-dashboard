/* =========================================================
   Leadlift Media Dashboard — Static configuration
   Default task codes live here; team leads can manage their department's
   key-code reference and its times from the dashboard.
   ========================================================= */

const APP_CONFIG = {
  companyName: 'Leadlift Media',
  // Anyone signing up as a Team Lead must enter this code. Each department can have only one Team Lead account,
  // which all of that department's team leads share.
  adminSignupCode: 'LEADLIFT-TL',
  departments: ['On-page Team', 'Citation Team', 'Google & Reputation Management'],
  maxHoursPerDay: 24,
  // Highest performance that counts toward bonuses (1 = 100%). Stops inflated task counts from raising pay.
  performanceCap: 1,
  // Starting hourly wage for new employees (the owner can change each person's wage on the Bonus page).
  defaultHourlyWage: 3,
  currencySymbol: '$',
  // Employment types offered at sign-up. Trainees switch automatically after `traineeDays`.
  employmentTypes: [
    { id: 'full-time', label: 'Full-time' },
    { id: 'part-time', label: 'Part-time' },
    { id: 'trainee', label: 'Trainee' },
  ],
  traineeDays: 14,
  // Team board: MINIMUM weekly hours by employment type (trainees use full-time). Going over is allowed and counts toward bonuses.
  minWeeklyHours: { 'full-time': 40, 'part-time': 20 },
  // Team board colours: at/above 100% = on target, from 90% = close, below = under target.
  closeToTarget: 0.9,
};

/* Default key codes, grouped by department, then category.
   An empty department ('') means every department can use the code.
   Points are not set here: only the Owner sets points per key task (Bonus page). */
const TASK_CODES = [
  /* On-page Team (from the task sheet) */
  { department: 'On-page Team', category: 'ChatGPT', code: '##chatgpt-logo', label: 'Add ChatGPT-Generated Logo' },
  { department: 'On-page Team', category: 'Cheapconnect', code: '##buy-phone-to-cheapconnect', label: 'Buy phone number for domain' },
  { department: 'On-page Team', category: 'Cloudways', code: '##cloudways-file-permissions', label: 'Reset File Permissions on Cloudways' },
  { department: 'On-page Team', category: 'Cloudways', code: '##cloudways-account', label: 'Create email and password for Cloudways' },
  { department: 'On-page Team', category: 'Domain Setup', code: '##cloudflare', label: 'Add domain to Cloudflare' },
  { department: 'On-page Team', category: 'Domain Setup', code: '##namesilo', label: 'Update nameservers on NameSilo' },
  { department: 'On-page Team', category: 'GBP Creation', code: '##gbp-create-pending', label: 'Create New GBP – Pending Verification' },
  { department: 'On-page Team', category: 'GBP Images', code: '##gbp-cover-photo', label: 'Generate and Update GBP Cover Photo' },
  { department: 'On-page Team', category: 'GBP Optimization', code: '##gbp-logo', label: 'Add Logo to GBP' },
  { department: 'On-page Team', category: 'GBP Optimization', code: '##gbp-description', label: 'Add GBP Business Description' },
  { department: 'On-page Team', category: 'GBP Posts', code: '##gbp-photo-post', label: 'Add Photo Post to GBP' },
  { department: 'On-page Team', category: 'GBP Recovery', code: '##gbp-suspension-appeal', label: 'Send Appeal for Suspended GBP' },
  { department: 'On-page Team', category: 'GMB Engagement', code: '##like-reviews', label: 'Like reviews' },
  { department: 'On-page Team', category: 'GMB optimisation', code: '##claude-file-created-for-gmb-optimisation', label: 'Claude file created for GMB optimisation' },
  { department: 'On-page Team', category: 'GMB optimisation', code: '##service-entries-added', label: 'Service entries added' },
  { department: 'On-page Team', category: 'GMB optimisation', code: '##secondary-categories-added', label: 'Secondary categories added' },
  { department: 'On-page Team', category: 'GMB optimisation', code: '##products-added', label: 'Products added' },
  { department: 'On-page Team', category: 'GMB optimisation', code: '##gbp-description-replaced', label: 'GBP description replaced' },
  { department: 'On-page Team', category: 'GMB optimisation', code: '##service-areas-added', label: 'Service areas added' },
  { department: 'On-page Team', category: 'GMB optimisation', code: '##cover-photo-added', label: 'Cover photo added' },
  { department: 'On-page Team', category: 'GMB optimisation', code: '##booking-link-added', label: 'Booking link added' },
  { department: 'On-page Team', category: 'GMB Optimization', code: '##business-hours', label: 'Add or update business hours' },
  { department: 'On-page Team', category: 'GMB setup', code: '##new-gmb-created', label: 'New GMB created' },
  { department: 'On-page Team', category: 'GMB setup', code: '##gmb-claimed-with-new-gmail', label: 'GMB claimed with new Gmail' },
  { department: 'On-page Team', category: 'GMB setup', code: '##gmb-pending-live-status-checked', label: 'GMB pending / live status checked' },
  { department: 'On-page Team', category: 'GMB setup', code: '##gmb-verified-live', label: 'GMB verified / live' },
  { department: 'On-page Team', category: 'GMB setup', code: '##gmb-address-updated', label: 'GMB address updated' },
  { department: 'On-page Team', category: 'Google Sites', code: '##google-site', label: 'Create Google Site' },
  { department: 'On-page Team', category: 'Profile Setup', code: '##gmail-gologin', label: 'Set up new Gmail in GoLogin profile' },
  { department: 'On-page Team', category: 'Remote Desktop', code: '##zimmer-zenno', label: 'Generate Zimmer and Zenno' },
  { department: 'On-page Team', category: 'Reviews', code: '##gmb-review-replied', label: 'GMB review replied' },
  { department: 'On-page Team', category: 'Send appeal for suspended Gmail', code: '##gmail-appeal', label: 'Send appeal for suspended Gmail' },
  { department: 'On-page Team', category: 'Site launch', code: '##cloudways-application-created', label: 'Cloudways application created' },
  { department: 'On-page Team', category: 'Site launch', code: '##domain-connected-to-cloudways', label: 'Domain connected to Cloudways' },
  { department: 'On-page Team', category: 'Site launch', code: '##site-launched', label: 'Site launched' },
  { department: 'On-page Team', category: 'Site launch', code: '##schema-completed', label: 'Schema completed' },
  { department: 'On-page Team', category: 'Site launch', code: '##schema-socials-social-icons-added', label: 'Schema socials + social icons added' },
  { department: 'On-page Team', category: 'Site launch', code: '##analytics-search-console-connected', label: 'Analytics / Search Console connected' },
  { department: 'On-page Team', category: 'Social Profiles', code: '##socials-add-update', label: 'Add or update social links' },
  { department: 'On-page Team', category: 'TRAINING - Website Launch', code: '##website-launch-setup', label: 'TRAINING - Launch & Configure Website' },
  { department: 'On-page Team', category: 'Video Creation', code: '##pictory-video', label: 'Create Video Using Pictory.ai' },
  { department: 'On-page Team', category: 'Website Maintenance', code: '##wp-dashboard-reconnection', label: 'Reconnect Website to WP Dashboard' },
  { department: 'On-page Team', category: 'Website Maintenance', code: '##update-error-site-plugins', label: 'Update All Plugins on Error Site' },
  { department: 'On-page Team', category: 'Website Update', code: '##footer-delete-logos', label: 'Update Footer & Delete Logos' },
  { department: 'On-page Team', category: 'Website Update', code: '##footer-motion-effect', label: 'Update Footer Motion Effect' },
  { department: 'On-page Team', category: 'Website Update', code: '##contact-hours-meta-update', label: 'Update Contact Page, Business Hours & Meta' },
  { department: 'On-page Team', category: 'Website Update', code: '##gmb-map', label: 'Add GMB map to contact page' },
  { department: 'On-page Team', category: 'Business Information Update', code: '##business-name-update', label: 'Update Business Name' }, // not in the task sheet
  { department: 'On-page Team', category: 'Website Update Task', code: '##website-update', label: 'Update Website' }, // not in the task sheet

  /* Google & Reputation Management: no reference time, tasks per hour or proof yet */
  { department: 'Google & Reputation Management', category: 'Google Reviews', code: '##google-reviews-nl-gmb', label: 'Google Reviews for NL GMB' },
  { department: 'Google & Reputation Management', category: 'Google Reviews', code: '##google-reviews-be-gmb', label: 'Google Reviews for BE GMB' },
  { department: 'Google & Reputation Management', category: 'Google Reviews', code: '##google-reviews-de-gmb', label: 'Google Reviews for DE GMB' },
  { department: 'Google & Reputation Management', category: 'Google Reviews', code: '##google-reviews-lu-gmb', label: 'Google Reviews for LU GMB' },
  { department: 'Google & Reputation Management', category: 'Othersites Reviews', code: '##othersites-reviews-nl-gmb', label: 'Othersites Reviews for NL GMB' },
  { department: 'Google & Reputation Management', category: 'Othersites Reviews', code: '##othersites-reviews-be-gmb', label: 'Othersites Reviews for BE GMB' },
  { department: 'Google & Reputation Management', category: 'Othersites Reviews', code: '##othersites-reviews-de-gmb', label: 'Othersites Reviews for DE GMB' },
  { department: 'Google & Reputation Management', category: 'Othersites Reviews', code: '##othersites-reviews-lu-gmb', label: 'Othersites Reviews for LU GMB' },
  { department: 'Google & Reputation Management', category: 'GM Rounds', code: '##gm-round-1-2', label: 'GM- Round 1&2 First Log-in, Google docs, calendar and alert, Sign-up 3 sites' },
  { department: 'Google & Reputation Management', category: 'GM Rounds', code: '##gm-round-3-gmb-sheet', label: 'GM- Round 3 Checking, Transferring of Account\'s info to GMB sheet' },
  { department: 'Google & Reputation Management', category: 'GM Rounds', code: '##gm-round-3-reviewer-sheet', label: 'GM- Round 3 Checking, Transferring of Account\'s info to REVIEWER\'S sheet' },
  { department: 'Google & Reputation Management', category: 'GM Rounds', code: '##gm-round-4', label: 'GM- Round 4 Checking, Sign-up ChatGPT, Canva and Amazon' },
  { department: 'Google & Reputation Management', category: 'GM Rounds', code: '##gm-round-5', label: 'GM- Round 5 Checking, Sign-up FB, LinkedIn and TikTok' },
  { department: 'Google & Reputation Management', category: 'GM Rounds', code: '##gm-round-6', label: 'GM- Round 6 Checking, Generate Photo to Gemini and Upload to Drive' },
  { department: 'Google & Reputation Management', category: 'Google Review Set-up (NL)', code: '##nl-review-setup-harvest-gmb', label: 'NL Google review Set-up, harvest GMB' },
  { department: 'Google & Reputation Management', category: 'Google Review Set-up (NL)', code: '##nl-review-setup-search-keywords', label: 'NL Google review Set-up, add search keywords' },
  { department: 'Google & Reputation Management', category: 'Google Review Set-up (NL)', code: '##nl-accounts-setup-scripts', label: 'NL Google accounts Set-up, scripts added' },
  { department: 'Google & Reputation Management', category: 'Google Review Set-up (NL)', code: '##nl-review-setup-match-city', label: 'NL Google review Set-up, match reviewer\'s to GMB\'s city' },
  { department: 'Google & Reputation Management', category: 'Google Review Set-up (BE)', code: '##be-review-setup-harvest-gmb', label: 'BE Google review Set-up, harvest GMB' },
  { department: 'Google & Reputation Management', category: 'Google Review Set-up (BE)', code: '##be-review-setup-search-keywords', label: 'BE Google review Set-up, add search keywords' },
  { department: 'Google & Reputation Management', category: 'Google Review Set-up (BE)', code: '##be-accounts-setup-scripts', label: 'BE Google accounts Set-up, scripts added' },
  { department: 'Google & Reputation Management', category: 'Google Review Set-up (BE)', code: '##be-review-setup-match-city', label: 'BE Google review Set-up, match reviewer\'s to GMB\'s city' },
  { department: 'Google & Reputation Management', category: 'Calls & Phone', code: '##voip-task', label: 'VOIP Task' },
  { department: 'Google & Reputation Management', category: 'Calls & Phone', code: '##retell-task', label: 'Retell Task' },
  { department: 'Google & Reputation Management', category: 'Calls & Phone', code: '##call-forwarding', label: 'Call Forwarding' },
  { department: 'Google & Reputation Management', category: 'GMB Support', code: '##replacement-blocked-gmails', label: 'Replacement Blocked Gmails for GMB' },
  { department: 'Google & Reputation Management', category: 'GMB Support', code: '##gmb-owner-review', label: 'GMB Owner\'s Review' },
  { department: 'Google & Reputation Management', category: 'Marketplace', code: '##facebook-marketplace', label: 'Facebook Marketplace Task' },

  /* Citation Team: more key codes to be provided. Points: none yet, the Owner sets them. */
  { department: 'Citation Team', category: 'Citation Profiles', code: '##live-links', label: 'Live links', points: 0 },
];

/* Per-task reference estimates from the supplied production table. */
/* Reference time, expected tasks per hour and proof, from the task sheet. Information only: not points. */
const TASK_CODE_REFERENCE = {
  '##live-links': { ratePerHour: 7, referenceMinutes: 7.5, proof: 'Live URL' },
  '##chatgpt-logo': { ratePerHour: 20, referenceMinutes: 3, proof: 'logo-link' },
  '##buy-phone-to-cheapconnect': { ratePerHour: 30, referenceMinutes: 2, proof: 'Brand domain (example.com)' },
  '##cloudways-file-permissions': { ratePerHour: 60, referenceMinutes: 1, proof: 'domain' },
  '##cloudways-account': { ratePerHour: 30, referenceMinutes: 2, proof: 'Account email' },
  '##cloudflare': { ratePerHour: 12, referenceMinutes: 5, proof: 'domain' },
  '##namesilo': { ratePerHour: 30, referenceMinutes: 2, proof: 'domain' },
  '##gbp-create-pending': { ratePerHour: 6, referenceMinutes: 10, proof: 'domain' },
  '##gbp-cover-photo': { ratePerHour: 12, referenceMinutes: 5, proof: 'GMB map link' },
  '##gbp-logo': { ratePerHour: 12, referenceMinutes: 5, proof: 'domain' },
  '##gbp-description': { ratePerHour: 12, referenceMinutes: 5, proof: 'domain' },
  '##gbp-photo-post': { ratePerHour: 12, referenceMinutes: 5, proof: 'Published post link' },
  '##gbp-suspension-appeal': { ratePerHour: 6, referenceMinutes: 10, proof: 'domain' },
  '##like-reviews': { ratePerHour: 60, referenceMinutes: 1, proof: 'GMB map link' },
  '##claude-file-created-for-gmb-optimisation': { ratePerHour: 6, referenceMinutes: 10, proof: 'File link' },
  '##service-entries-added': { ratePerHour: 30, referenceMinutes: 2, proof: 'GBP link' },
  '##secondary-categories-added': { ratePerHour: 30, referenceMinutes: 2, proof: 'GBP link' },
  '##products-added': { ratePerHour: 30, referenceMinutes: 2, proof: 'GBP link' },
  '##gbp-description-replaced': { ratePerHour: 30, referenceMinutes: 2, proof: 'GBP link' },
  '##service-areas-added': { ratePerHour: 30, referenceMinutes: 2, proof: 'GBP link' },
  '##cover-photo-added': { ratePerHour: 12, referenceMinutes: 5, proof: 'GBP link' },
  '##booking-link-added': { ratePerHour: 30, referenceMinutes: 2, proof: 'GBP link' },
  '##business-hours': { ratePerHour: 30, referenceMinutes: 2, proof: 'GMB map link' },
  '##new-gmb-created': { ratePerHour: 6, referenceMinutes: 10, proof: 'GBP link' },
  '##gmb-claimed-with-new-gmail': { ratePerHour: 6, referenceMinutes: 10, proof: 'GBP link' },
  '##gmb-pending-live-status-checked': { ratePerHour: 30, referenceMinutes: 2, proof: 'GBP link' },
  '##gmb-verified-live': { ratePerHour: 12, referenceMinutes: 5, proof: 'GBP link' },
  '##gmb-address-updated': { ratePerHour: 30, referenceMinutes: 2, proof: 'GBP link' },
  '##google-site': { ratePerHour: 4, referenceMinutes: 15, proof: 'Published Google Site URL' },
  '##gmail-gologin': { ratePerHour: 4, referenceMinutes: 15, proof: 'domain-gmail' },
  '##zimmer-zenno': { ratePerHour: 6, referenceMinutes: 10, proof: 'domain' },
  '##gmb-review-replied': { ratePerHour: 12, referenceMinutes: 5, proof: 'Review permalink' },
  '##gmail-appeal': { ratePerHour: 12, referenceMinutes: 5, proof: 'domain-gmail' },
  '##cloudways-application-created': { ratePerHour: 30, referenceMinutes: 2, proof: 'Cloudways app URL' },
  '##domain-connected-to-cloudways': { ratePerHour: 30, referenceMinutes: 2, proof: 'Live domain' },
  '##site-launched': { ratePerHour: 4, referenceMinutes: 15, proof: 'Live domain' },
  '##schema-completed': { ratePerHour: 10, referenceMinutes: 6, proof: 'Domain' },
  '##schema-socials-social-icons-added': { ratePerHour: 8, referenceMinutes: 7.5, proof: 'Live domain' },
  '##analytics-search-console-connected': { ratePerHour: 4.6, referenceMinutes: 13, proof: 'Property domain (example.com)' },
  '##socials-add-update': { ratePerHour: 12, referenceMinutes: 5, proof: 'GMB map link' },
  '##website-launch-setup': { ratePerHour: 1.5, referenceMinutes: 40, proof: 'domain' },
  '##pictory-video': { ratePerHour: 4, referenceMinutes: 15, proof: 'Completed / video link' },
  '##wp-dashboard-reconnection': { ratePerHour: 20, referenceMinutes: 3, proof: 'domain' },
  '##update-error-site-plugins': { ratePerHour: 20, referenceMinutes: 3, proof: 'domain' },
  '##footer-delete-logos': { ratePerHour: 30, referenceMinutes: 2, proof: 'domain' },
  '##footer-motion-effect': { ratePerHour: 30, referenceMinutes: 2, proof: 'Live website URL' },
  '##contact-hours-meta-update': { ratePerHour: 12, referenceMinutes: 5, proof: 'contact page URL' },
  '##gmb-map': { ratePerHour: 12, referenceMinutes: 5, proof: 'Contact page URL' },
};

// The shipped list. TASK_CODES itself is replaced by the saved list (which admins can edit) when the app starts.
const TASK_CODES_BUILT_IN = TASK_CODES.slice();

const DEFAULT_TASK_CODES = TASK_CODES.map((task) => {
  const reference = TASK_CODE_REFERENCE[task.code];
  return reference
    ? { ...task, ...reference, referenceHours: reference.referenceMinutes / 60, points: task.points ?? reference.referenceMinutes }
    : { ...task, points: 0 };
});

// Quick lookup: '##code' -> { category, code, label }
const TASK_CODE_MAP = Object.fromEntries(DEFAULT_TASK_CODES.map((t) => [t.code, t]));

// Codes used when generating demo data for each department.
// Key codes that were removed. A platform is not its own task: the links in a report show which platform it was.
const RETIRED_TASK_CODES = ['##iformative', '##mixcloud', '##quora', '##linkedin'];

const DEMO_CODE_POOLS = {
  'On-page Team': [
    '##website-update', '##contact-hours-meta-update', '##gmb-map', '##footer-delete-logos',
    '##footer-motion-effect', '##site-launched', '##schema-completed', '##schema-socials-social-icons-added',
    '##analytics-search-console-connected', '##cloudways-application-created', '##domain-connected-to-cloudways',
    '##update-error-site-plugins', '##wp-dashboard-reconnection', '##cloudflare', '##namesilo',
  ],
  'Citation Team': ['##live-links'],
  'Google & Reputation Management': TASK_CODES
    .filter((task) => task.department === 'Google & Reputation Management').map((task) => task.code),
};

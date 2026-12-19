/* =========================================================
   Leadlift Media Dashboard — Static configuration
   Default task codes live here; admins can manage the active
   key-code reference and its times from the dashboard.
   ========================================================= */

const APP_CONFIG = {
  companyName: 'Leadlift Media',
  // Anyone signing up as an Admin must enter this code.
  adminSignupCode: 'LEADLIFT-ADMIN',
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

/* Default task codes used to seed the editable reference. */
const TASK_CODES = [
  { category: 'Business Information Update', code: '##business-name-update', label: 'Update Business Name' },

  { category: 'ChatGPT', code: '##chatgpt-logo', label: 'Add ChatGPT-Generated Logo' },

  { category: 'Cheapconnect', code: '##buy-phone-to-cheapconnect', label: 'Buy phone number for domain' },

  { category: 'Citation / Profile', code: '##iformative', label: 'Create Iformative Listing' },

  { category: 'Cloudways', code: '##cloudways-account', label: 'Create email and password for Cloudways' },
  { category: 'Cloudways', code: '##cloudways-file-permissions', label: 'Reset File Permissions on Cloudways' },

  { category: 'Domain Setup', code: '##cloudflare', label: 'Add domain to Cloudflare' },
  { category: 'Domain Setup', code: '##namesilo', label: 'Update nameservers on NameSilo' },

  { category: 'GBP Creation', code: '##gbp-create-pending', label: 'Create New GBP – Pending Verification' },

  { category: 'GBP Images', code: '##gbp-cover-photo', label: 'Generate and Update GBP Cover Photo' },

  { category: 'GBP Optimization', code: '##gbp-description', label: 'Add GBP Business Description' },
  { category: 'GBP Optimization', code: '##gbp-logo', label: 'Add Logo to GBP' },

  { category: 'GBP Posts', code: '##gbp-photo-post', label: 'Add Photo Post to GBP' },

  { category: 'GBP Recovery', code: '##gbp-suspension-appeal', label: 'Send Appeal for Suspended GBP' },

  { category: 'GMB Engagement', code: '##like-reviews', label: 'Like reviews' },

  { category: 'GMB Optimisation', code: '##claude-file-created-for-gmb-optimisation', label: 'Claude file created for GMB optimisation' },
  { category: 'GMB Optimisation', code: '##service-entries-added', label: 'Service entries added' },
  { category: 'GMB Optimisation', code: '##secondary-categories-added', label: 'Secondary categories added' },
  { category: 'GMB Optimisation', code: '##products-added', label: 'Products added' },
  { category: 'GMB Optimisation', code: '##gbp-description-replaced', label: 'GBP description replaced' },
  { category: 'GMB Optimisation', code: '##service-areas-added', label: 'Service areas added' },
  { category: 'GMB Optimisation', code: '##cover-photo-added', label: 'Cover photo added' },
  { category: 'GMB Optimisation', code: '##booking-link-added', label: 'Booking link added' },

  { category: 'GMB Optimization', code: '##business-hours', label: 'Add or update business hours' },

  { category: 'GMB Setup', code: '##new-gmb-created', label: 'New GMB created' },
  { category: 'GMB Setup', code: '##gmb-claimed-with-new-gmail', label: 'GMB claimed with new Gmail' },
  { category: 'GMB Setup', code: '##gmb-pending-live-status-checked', label: 'GMB pending / live status checked' },
  { category: 'GMB Setup', code: '##gmb-verified-live', label: 'GMB verified / live' },
  { category: 'GMB Setup', code: '##gmb-address-updated', label: 'GMB address updated' },

  { category: 'Google Sites', code: '##google-site', label: 'Create Google Site' },

  { category: 'Profile Setup', code: '##gmail-gologin', label: 'Set up new Gmail in GoLogin profile' },

  { category: 'Remote Desktop', code: '##zimmer-zenno', label: 'Generate Zimmer and Zenno' },

  { category: 'Reviews', code: '##gmb-review-replied', label: 'GMB review replied' },

  { category: 'Send appeal for suspended Gmail', code: '##gmail-appeal', label: 'Send appeal for suspended Gmail' },

  { category: 'Site Launch', code: '##cloudways-application-created', label: 'Cloudways application created' },
  { category: 'Site Launch', code: '##domain-connected-to-cloudways', label: 'Domain connected to Cloudways' },
  { category: 'Site Launch', code: '##site-launched', label: 'Site launched' },
  { category: 'Site Launch', code: '##schema-completed', label: 'Schema completed' },
  { category: 'Site Launch', code: '##schema-socials-social-icons-added', label: 'Schema socials + social icons added' },
  { category: 'Site Launch', code: '##analytics-search-console-connected', label: 'Analytics / Search Console connected' },

  { category: 'Social / Profile', code: '##mixcloud', label: 'Create Mixcloud Profile' },
  { category: 'Social / Profile', code: '##quora', label: 'Create Quora Profile' },
  { category: 'Social / Profile', code: '##linkedin', label: 'Create LinkedIn Profile/Page' },

  { category: 'Social Profiles', code: '##socials-add-update', label: 'Add or update social links' },

  { category: 'TRAINING - Website Launch', code: '##website-launch-setup', label: 'TRAINING - Launch & Configure Website' },

  { category: 'Video Creation', code: '##pictory-video', label: 'Create Video Using Pictory.ai' },

  { category: 'Website Maintenance', code: '##update-error-site-plugins', label: 'Update All Plugins on Error Site' },
  { category: 'Website Maintenance', code: '##wp-dashboard-reconnection', label: 'Reconnect Website to WP Dashboard' },

  { category: 'Website Update', code: '##contact-hours-meta-update', label: 'Update Contact Page, Business Hours & Meta' },
  { category: 'Website Update', code: '##gmb-map', label: 'Add GMB map to contact page' },
  { category: 'Website Update', code: '##footer-delete-logos', label: 'Update Footer & Delete Logos' },
  { category: 'Website Update', code: '##footer-motion-effect', label: 'Update Footer Motion Effect' },

  { category: 'Website Update Task', code: '##website-update', label: 'Update Website' },

  /* Added Dec 20, 2026: Google & Reputation Management tasks. Points not set yet: the Owner sets them on the Bonus page. */
  { category: 'Google Reviews', code: '##google-reviews-nl-gmb', label: 'Google Reviews for NL GMB' },
  { category: 'Google Reviews', code: '##google-reviews-be-gmb', label: 'Google Reviews for BE GMB' },
  { category: 'Google Reviews', code: '##google-reviews-de-gmb', label: 'Google Reviews for DE GMB' },
  { category: 'Google Reviews', code: '##google-reviews-lu-gmb', label: 'Google Reviews for LU GMB' },
  { category: 'Other Sites Reviews', code: '##othersites-reviews-nl-gmb', label: 'Othersites Reviews for NL GMB' },
  { category: 'Other Sites Reviews', code: '##othersites-reviews-be-gmb', label: 'Othersites Reviews for BE GMB' },
  { category: 'Other Sites Reviews', code: '##othersites-reviews-de-gmb', label: 'Othersites Reviews for DE GMB' },
  { category: 'Other Sites Reviews', code: '##othersites-reviews-lu-gmb', label: 'Othersites Reviews for LU GMB' },
  { category: 'GM Rounds', code: '##gm-round-1-2', label: 'GM- Round 1&2 First Log-in, Google docs, calendar and alert, Sign-up 3 sites' },
  { category: 'GM Rounds', code: '##gm-round-3-gmb-sheet', label: 'GM- Round 3 Checking, Transferring of Account\'s info to GMB sheet' },
  { category: 'GM Rounds', code: '##gm-round-3-reviewer-sheet', label: 'GM- Round 3 Checking, Transferring of Account\'s info to REVIEWER\'S sheet' },
  { category: 'GM Rounds', code: '##gm-round-4', label: 'GM- Round 4 Checking, Sign-up ChatGPT, Canva and Amazon' },
  { category: 'GM Rounds', code: '##gm-round-5', label: 'GM- Round 5 Checking, Sign-up FB, LinkedIn and TikTok' },
  { category: 'GM Rounds', code: '##gm-round-6', label: 'GM- Round 6 Checking, Generate Photo to Gemini and Upload to Drive' },
  { category: 'Google Review Set-up (NL)', code: '##nl-review-setup-harvest-gmb', label: 'NL Google review Set-up, harvest GMB' },
  { category: 'Google Review Set-up (NL)', code: '##nl-review-setup-search-keywords', label: 'NL Google review Set-up, add search keywords' },
  { category: 'Google Review Set-up (NL)', code: '##nl-accounts-setup-scripts', label: 'NL Google accounts Set-up, scripts added' },
  { category: 'Google Review Set-up (NL)', code: '##nl-review-setup-match-city', label: 'NL Google review Set-up, match reviewer\'s to GMB\'s city' },
  { category: 'Google Review Set-up (BE)', code: '##be-review-setup-harvest-gmb', label: 'BE Google review Set-up, harvest GMB' },
  { category: 'Google Review Set-up (BE)', code: '##be-review-setup-search-keywords', label: 'BE Google review Set-up, add search keywords' },
  { category: 'Google Review Set-up (BE)', code: '##be-accounts-setup-scripts', label: 'BE Google accounts Set-up, scripts added' },
  { category: 'Google Review Set-up (BE)', code: '##be-review-setup-match-city', label: 'BE Google review Set-up, match reviewer\'s to GMB\'s city' },
  { category: 'Calls & Phone', code: '##voip-task', label: 'VOIP Task' },
  { category: 'Calls & Phone', code: '##retell-task', label: 'Retell Task' },
  { category: 'Calls & Phone', code: '##call-forwarding', label: 'Call Forwarding' },
  { category: 'GMB Support', code: '##replacement-blocked-gmails', label: 'Replacement Blocked Gmails for GMB' },
  { category: 'GMB Support', code: '##gmb-owner-review', label: 'GMB Owner\'s Review' },
  { category: 'Marketplace', code: '##facebook-marketplace', label: 'Facebook Marketplace Task' },
];

/* Per-task reference estimates from the supplied production table. */
const TASK_CODE_REFERENCE = {
  '##chatgpt-logo': { ratePerHour: 20, referenceMinutes: 3, proof: 'logo-link' },
  '##buy-phone-to-cheapconnect': { ratePerHour: 30, referenceMinutes: 2, proof: 'BRAND NAME' },
  '##iformative': { ratePerHour: 8.6, referenceMinutes: 7, proof: 'Live URL' },
  '##cloudways-file-permissions': { ratePerHour: 60, referenceMinutes: 1, proof: 'domain' },
  '##cloudways-account': { ratePerHour: 30, referenceMinutes: 2, proof: 'Account email' },
  '##cloudflare': { ratePerHour: 12, referenceMinutes: 5, proof: 'domain' },
  '##namesilo': { ratePerHour: 30, referenceMinutes: 2, proof: 'domain' },
  '##gbp-create-pending': { ratePerHour: 6, referenceMinutes: 10, proof: 'domain' },
  '##gbp-cover-photo': { ratePerHour: 12, referenceMinutes: 5, proof: 'GMB map link' },
  '##gbp-logo': { ratePerHour: 12, referenceMinutes: 5, proof: 'domain' },
  '##gbp-description': { ratePerHour: 12, referenceMinutes: 5, proof: 'domain' },
  '##gbp-photo-post': { ratePerHour: 12, referenceMinutes: 5, proof: 'Published post screenshot' },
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
  '##analytics-search-console-connected': { ratePerHour: 4.6, referenceMinutes: 13, proof: 'Property name' },
  '##linkedin': { ratePerHour: 8.6, referenceMinutes: 7, proof: 'Live URL' },
  '##mixcloud': { ratePerHour: 12, referenceMinutes: 5, proof: 'Live URL' },
  '##quora': { ratePerHour: 12, referenceMinutes: 5, proof: 'Live URL' },
  '##socials-add-update': { ratePerHour: 12, referenceMinutes: 5, proof: 'GMB map link' },
  '##website-launch-setup': { ratePerHour: 1.5, referenceMinutes: 40, proof: 'domain' },
  '##pictory-video': { ratePerHour: 4, referenceMinutes: 15, proof: 'Completed / video link' },
  '##wp-dashboard-reconnection': { ratePerHour: 20, referenceMinutes: 3, proof: 'domain' },
  '##update-error-site-plugins': { ratePerHour: 20, referenceMinutes: 3, proof: 'domain' },
  '##footer-delete-logos': { ratePerHour: 30, referenceMinutes: 2, proof: 'footer-motion-effect' },
  '##footer-motion-effect': { ratePerHour: 30, referenceMinutes: 2, proof: 'domain' },
  '##contact-hours-meta-update': { ratePerHour: 12, referenceMinutes: 5, proof: 'contact page URL' },
  '##gmb-map': { ratePerHour: 12, referenceMinutes: 5, proof: 'contact page URL' },
};

const DEFAULT_TASK_CODES = TASK_CODES.map((task) => {
  const reference = TASK_CODE_REFERENCE[task.code];
  return reference
    ? { ...task, ...reference, referenceHours: reference.referenceMinutes / 60, points: reference.referenceMinutes }
    : { ...task, points: 0 };
});

// Quick lookup: '##code' -> { category, code, label }
const TASK_CODE_MAP = Object.fromEntries(DEFAULT_TASK_CODES.map((t) => [t.code, t]));

// Codes used when generating demo data for each department.
const DEMO_CODE_POOLS = {
  'On-page Team': [
    '##website-update', '##contact-hours-meta-update', '##gmb-map', '##footer-delete-logos',
    '##footer-motion-effect', '##site-launched', '##schema-completed', '##schema-socials-social-icons-added',
    '##analytics-search-console-connected', '##cloudways-application-created', '##domain-connected-to-cloudways',
    '##update-error-site-plugins', '##wp-dashboard-reconnection', '##cloudflare', '##namesilo',
  ],
  'Citation Team': [
    '##iformative', '##mixcloud', '##quora', '##linkedin', '##socials-add-update', '##google-site',
    '##gmail-gologin', '##new-gmb-created', '##gmb-claimed-with-new-gmail', '##gmb-verified-live',
    '##gbp-photo-post', '##like-reviews', '##gmb-review-replied', '##business-hours', '##pictory-video',
  ],
  'Google & Reputation Management': [
    '##gbp-create-pending', '##gbp-cover-photo', '##gbp-description', '##gbp-logo', '##gbp-photo-post',
    '##gbp-suspension-appeal', '##like-reviews', '##gmb-review-replied', '##service-entries-added',
    '##secondary-categories-added', '##products-added', '##service-areas-added', '##booking-link-added',
    '##gmb-verified-live', '##gmail-appeal',
  ],
};

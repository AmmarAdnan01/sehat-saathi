import { translations } from "./translations";
export const en = {
  appName: "Sehat Saathi",
  tagline: "A little support. Every day.",
  welcomeTitle: "Your health, at your pace.",
  welcomeBody:
    "A companion for managing Type 2 diabetes or taking an interest in prevention. Start by making a space of your own.",
  createAccount: "Create account",
  login: "Sign in",
  email: "Email",
  password: "Password",
  confirmPassword: "Confirm password",
  emailHint: "Use an email address you can open on this device.",
  passwordHint: "Use at least 10 characters.",
  forgot: "Forgot password?",
  resetTitle: "Let’s get you back in.",
  resetBody: "We’ll send a link to choose a new password in your browser.",
  sendReset: "Send reset link",
  resetSent: "If an account exists, you will receive a password reset email.",
  verifyTitle: "Check your inbox",
  verifyBody:
    "Open the verification link we sent to your email, then come back here.",
  verified: "I have verified my email",
  resend: "Send another email",
  verificationSent:
    "Verification email requested. Check your inbox and spam folder.",
  notVerified:
    "Your email is not verified yet. Open the link in your inbox, then try again.",
  onboardingTitle: "What brings you here?",
  onboardingBody: "Choose the focus that feels right. You can change it later.",
  name: "Preferred name",
  management: "Managing diabetes",
  managementBody: "I’m living with Type 2 diabetes.",
  prevention: "Interested in prevention",
  preventionBody: "I want to learn about everyday health.",
  goalHint:
    "This choice personalizes your experience. It is not a medical assessment.",
  continue: "Continue",
  home: "Home",
  settings: "Settings",
  hello: "Good to see you,",
  focus: "Your focus",
  setupComplete: "You’re all set.",
  homeBody: "Choose a support tool for your everyday care.",
  homeNote:
    "Reminders are optional. Use them only for your existing care routine.",
  editProfile: "Edit profile",
  save: "Save changes",
  profileSaved: "Your profile has been updated.",
  changePassword: "Change password",
  currentPassword: "Current password",
  newPassword: "New password",
  confirmNew: "Confirm new password",
  passwordChanged: "Password updated. Sign in again with your new password.",
  logout: "Sign out",
  localSignout:
    "Signed out on this device. We couldn’t reach the server to revoke the session; it will expire automatically.",
  privacy: "Privacy information",
  about: "About Sehat Saathi",
  aboutBody:
    "A university project exploring everyday diabetes support in Pakistan. This prototype does not diagnose conditions, recommend treatment or provide personalized medical advice.",
  privacyBody:
    "We store your account information and glucose readings you enter. Readings are encrypted on this phone and synced to your account on the server. Reminders stay on this device. Research responses are kept separate. PDFs are shared only when you choose. No advertising analytics are collected.",
  openLinkError:
    "This link could not be opened. Check that a browser is installed and try again.",
  privacyMore: "Read full privacy information",
  deleteAccount: "Delete account",
  deleteTitle: "Delete your account?",
  deleteBody:
    "This permanently removes your account and readings from the live database, clears this phone’s records and reminders, and revokes all sessions. Other devices lock when they next connect. Operational backups may retain information until they expire. Enter your password to confirm.",
  deleted: "Your account has been deleted.",
  cancel: "Cancel",
  back: "Back",
  retry: "Try again",
  offlineTitle: "We couldn’t connect",
  networkError: "Check your connection and try again.",
  sessionExpired: "Your session has ended. Please sign in again.",
  genericError: "Something went wrong. Please try again.",
  emailError: "Enter a valid email address.",
  passwordError: "Use at least 10 characters.",
  confirmError: "The passwords don’t match.",
  requiredError: "Complete this field.",
  goalError: "Choose your focus to continue.",
  nameError: "Enter a preferred name of up to 80 characters.",
  invalidLogin: "Enter your email and password.",
  refresh: "Refresh account",
  checking: "Checking your account…",
  privacySignup:
    "Creating an account means storing the information described in our privacy notice.",
  showPassword: "Show password",
  hidePassword: "Hide password",
  passwordRequired: "Enter your password.",
};
export const extra = {
  appointment: "Appointment",
  editReminder: "Edit reminder",
  appointmentHint:
    "Choose a reminder time for an appointment you already arranged. This does not book a visit.",
  appointmentError: "Choose a future date and time.",
  appointmentPassed:
    "This appointment reminder time has passed. Edit it to schedule another.",
  reminderMissing: "This reminder no longer exists. Return to the list.",
  privateReminder:
    "Personal labels stay in the app. Notifications use generic text.",
  reminderTimes: "Reminder times",
  addTime: "Add another time",
  removeTime: "Remove this time",
  nextReminder: "Next planned reminder",
  paused: "Paused",
  scheduledCount: "Notifications scheduled on this phone",
  allowNotifications: "Allow notifications",
  exactAlarmHint:
    "Allow exact alarms for more reliable medication reminders. Without this, Android may delay delivery.",
  deliveryHelp:
    "If the test does not arrive, check notification sound, Do Not Disturb and battery restrictions in phone settings. Force-stopping the app blocks reminders until it is opened again.",
  retrySchedules: "Check and repair reminder schedules",
  reminderSaved: "Reminder changes saved.",
  snoozed: "Reminder snoozed for 10 minutes.",
  testNotification: "Test notification in 10 seconds",
  testNotificationSent:
    "Test scheduled. Check your notification tray in 10 seconds.",
  projectTeam: "Project team",
  instructor: "Instructor",
  researchTitle:
    "Understanding and Addressing Type 2 Diabetes in Pakistan: Prevention, Self-Management Challenges, and Opportunities for a Digital Health Application",
  quickEntryHint:
    "Only the reading is required. Time defaults to now; context and notes are optional.",
  moreReadingDetails: "Change time or add details",
  lessReadingDetails: "Hide optional details",

  guidanceAttribution:
    "Short summaries of published patient guidance. General information; follow your own care plan. The publishers have not endorsed this app.",
  translationNotice:
    "Urdu and Sindhi text is translated by Sehat Saathi from English guidance; it is not an official publisher translation.",
  sourceChecked: "Source checked",
  syncStatus: "Sync status",
  allReadings: "Show all readings",
  recentOnly: "Show selected period",
  language: "Language",
  languageBody:
    "Choose your language. The app will reload if the writing direction changes.",
  readings: "Glucose history",
  addReading: "Record glucose",
  editReading: "Edit reading",
  value: "Glucose reading",
  measuredAt: "Measurement date and time",
  dateHint: "Local time: YYYY-MM-DD HH:mm",
  unit: "Unit",
  context: "Meal context (optional)",
  note: "Note (optional)",
  fasting: "Fasting",
  before_meal: "Before a meal",
  after_meal: "After a meal",
  bedtime: "Bedtime",
  other: "Other",
  none: "Not selected",
  readingError:
    "Enter a positive number with up to 3 decimal places and a valid time that is not in the future.",
  emptyReadings: "No readings yet. Record a reading from your own meter.",
  pending: "Pending sync",
  synced: "Synced",
  sync: "Sync now",
  syncFailed: "Could not sync. Your readings are saved on this phone.",
  storageError:
    "Secure storage could not open. Install the latest standalone app and try again.",
  deleteReading: "Delete reading",
  deleteConfirm: "Delete this reading?",
  conflict:
    "This reading changed on another device. Compare both versions and choose which to keep.",
  keepLocal: "Keep this version",
  useSaved: "Use server version",
  localVersion: "This phone",
  serverVersion: "Server version",
  deletedReading: "Deleted reading",
  keepDeleted: "Save as a new record after server deletion",
  days7: "7 days",
  days30: "30 days",
  days90: "90 days",
  sharePdf: "Preview and share PDF",
  report: "Glucose readings report",
  generated: "Generated",
  reportNote: "User-entered readings. This report is not a medical assessment.",
  share: "Share",
  preview: "Report preview",
  reminders: "Reminders",
  addReminder: "Add reminder",
  medication: "Existing medication routine",
  glucose: "Glucose check",
  reminderLabel: "Personal label (optional)",
  times: "Times, separated by commas (HH:mm)",
  weekdays: "Days of the week",
  scheduleError: "Choose 1–6 distinct valid times and at least one weekday.",
  reminderBody:
    "Choose times from your existing care plan. Do not enter doses. Schedules follow this phone’s local time, including when travelling.",
  pause: "Pause",
  enable: "Enable",
  remove: "Delete",
  emptyReminders: "No reminders configured.",
  notificationTitle: "Your reminder",
  notificationBody: "Check your planned routine.",
  snooze: "Snooze 10 minutes",
  permissions: "Notification permission",
  permissionDenied:
    "Notifications are disabled. Allow them in your phone settings.",
  openSettings: "Open phone settings",
  reminderStatus:
    "Notifications are allowed. Battery and alarm settings can affect delivery time.",
  scheduleFailed:
    "Reminders are saved but could not be scheduled. Check permissions and retry.",
  learn: "Guidance and support",
  food: "Food guidance",
  education: "Diabetes education",
  support: "Professional support",
  contentPending:
    "Guidance in this language will be available after clinical and language review.",
  external:
    "Opens an external website. Check availability and fees with the provider.",
  checked: "Link checked",
  sources: "Sources",
  reviewed: "Reviewed",
  unsyncedLogout:
    "Some readings exist only on this phone. Signing out will discard them.",
  discard: "Discard and sign out",
  careTools: "Show care tools",
  careToolsBody:
    "These tools record an existing care routine. They do not recommend starting testing or medication.",
  consentHealth:
    "Readings are stored encrypted on this phone and synced to your account on the server. Continuing means you agree to this storage.",
  agreeHealth: "Agree and continue",
  offline: "Offline: showing saved records",
  edit: "Edit",
  chart: "Glucose chart",
  pendingReport: "Some readings have not synced yet.",
  range: "Period",
  exportError: "Could not create the report. Please try again.",
  exactAlarms: "Exact alarm permission",
  lastSync: "Last sync",
};
export type Locale = "en" | "ur" | "sd";
export const english = { ...en, ...extra };
let locale: Locale = "en";
const listeners = new Set<() => void>();
export const getLocale = () => locale;
export const subscribeLocale = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export function changeLocale(next: Locale) {
  locale = next;
  listeners.forEach((fn) => fn());
}
export const t = new Proxy(english, {
  get: (_, key: string) =>
    locale === "en"
      ? english[key as keyof typeof english]
      : (translations[key]?.[locale === "ur" ? 0 : 1] ??
        english[key as keyof typeof english]),
});

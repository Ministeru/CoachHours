// ─── i18n ─────────────────────────────────────────────────
let lang = localStorage.getItem('ch_lang') || 'he';

const STRINGS = {
  he: {
    appTitle: 'שעות אימון', calendar: 'לוח שנה', groups: 'קבוצות', playersTab: 'שחקנים', groupsSection: 'קבוצות',
    settings: 'הגדרות', admin: 'ניהול', month: 'חודש', week: 'שבוע', day: 'יום',
    addSession: '+ אימון', save: 'שמור', cancel: 'ביטול', delete: 'מחק',
    attendance: 'נוכחות', cancelled: 'מבוטל - גשם', confirm: 'אישור',
    sessionName: 'שם האימון', startTime: 'התחלה', endTime: 'סיום',
    assignCoach: 'שיבוץ מאמן', group: 'קבוצה', private: 'פרטי',
    recurring: 'חוזר', recurringNone: 'אין', recurringWeekly: 'שבועי',
    recurringBiweekly: 'דו-שבועי', recurringMonthly: 'חודשי', until: 'עד תאריך',
    rainCancel: 'ביטול', rainWhole: 'גשם - כל היום', rainFrom: 'גשם - מהשעה',
    cancelGeneral: 'ביטול כללי', uncancel: 'פעיל', editSession: 'עריכת אימון', newSession: 'אימון חדש',
    deleteSession: 'מחק אימון', signIn: 'התחבר', register: 'הרשמה',
    signOut: 'התנתק', fullName: 'שם מלא', email: 'אימייל', password: 'סיסמה',
    newPassword: 'סיסמה חדשה', confirmPassword: 'אשר סיסמה', updatePassword: 'עדכן סיסמה',
    changePassword: 'שינוי סיסמה', account: 'חשבון', language: 'שפה',
    rates: 'תעריפים', ratePrivate: 'שיעור פרטי', rateGroup: 'שיעור קבוצתי',
    perHour: '₪ / שעה', per45min: '₪ / 45 דק׳', perDay: '₪ / יום',
    transportBonus: 'נסיעות', workDays: 'ימי עבודה', noSessions: 'אין אימונים', noGroups: 'אין קבוצות עדיין',
    players: 'שחקנים', addPlayer: '+ הוסף', deleteGroup: 'מחק קבוצה',
    newGroup: 'קבוצה חדשה', groupName: 'שם הקבוצה', coaches: 'מאמנים',
    noCoaches: 'אין מאמנים נוספים', activityLog: 'יומן פעילות',
    viewCoach: 'צפייה', makeAdmin: 'הפוך למנהל', revokeAdmin: 'בטל הרשאת מנהל',
    removeCoach: 'הסר', exitView: '✕ סיום צפייה', viewing: 'צופה בפרופיל',
    sessionType: 'סוג אימון', selectGroup: 'בחר קבוצה', selectCoach: 'בחר מאמן',
    today: 'היום', sun: 'א׳', mon: 'ב׳', tue: 'ג׳', wed: 'ד׳', thu: 'ה׳', fri: 'ו׳', sat: 'ש׳',
    janShort: 'ינו', febShort: 'פבר', marShort: 'מרץ', aprShort: 'אפר',
    mayShort: 'מאי', junShort: 'יונ', julShort: 'יול', augShort: 'אוג',
    sepShort: 'ספט', octShort: 'אוק', novShort: 'נוב', decShort: 'דצמ',
    january: 'ינואר', february: 'פברואר', march: 'מרץ', april: 'אפריל',
    may: 'מאי', june: 'יוני', july: 'יולי', august: 'אוגוסט',
    september: 'ספטמבר', october: 'אוקטובר', november: 'נובמבר', december: 'דצמבר',
    sunday: 'ראשון', monday: 'שני', tuesday: 'שלישי', wednesday: 'רביעי',
    thursday: 'חמישי', friday: 'שישי', saturday: 'שבת',
    signInContinue: 'התחבר כדי להמשיך', registerNewCoach: 'הרשמה כמאמן חדש',
    alreadyHaveAccount: 'כבר יש לך חשבון? התחבר', accountCreated: 'החשבון נוצר! אמת את האימייל לפני הכניסה.',
    verifyEmailFirst: 'יש לאמת את כתובת האימייל תחילה. בדוק את תיבת הדואר שלך.',
    resendVerification: 'שלח שוב אימייל אימות', fillAllFields: 'אנא מלא את כל השדות.',
    passwordTooShort: 'הסיסמה חייבת להיות לפחות 6 תווים.',
    passwordMismatch: 'הסיסמאות אינן תואמות.', passwordUpdated: 'הסיסמה עודכנה',
    connectionError: 'שגיאת חיבור. בדוק את האינטרנט ונסה שוב.',
    attendanceWindow: 'הנוכחות נפתחת לאחר סיום האימון עד 10:00 למחרת.',
    saveAttendance: 'שמור נוכחות', noPlayers: 'אין שחקנים בקבוצה זו.',
    matchingGroupNotFound: 'לא נמצאה קבוצה מתאימה לאימון זה.',
    confirmDelete: 'אישור מחיקה', confirmDeleteMsg: 'פעולה זו אינה הפיכה.',
    adminCoach: 'מנהל', coach: 'מאמן', loading: 'טוען…',
    date: 'תאריך', playerLabel: 'שחקן / תלמיד', playerPlaceholder: 'בחר או הקלד שם',
    sessionsCount: 'אימונים', noActivity: 'אין פעילות',
    verificationSent: 'אימייל אימות נשלח. בדוק את תיבת הדואר שלך.',
    groupsSubtitle: 'רשימות ונוכחות', playersTabSubtitle: 'קבוצות ושחקנים פרטיים', adminSubtitle: 'מאמנים ופעילות',
    recentLoginRequired: 'התנתק והתחבר מחדש ואז נסה שוב.',
    passwordUpdateError: 'שגיאה בעדכון הסיסמה.',
    fullnamePlaceholder: 'השם המלא שלך', emailPlaceholder: 'כתובת אימייל',
    errInvalidEmail: 'כתובת אימייל לא תקינה.', errInvalidCredential: 'אימייל או סיסמה שגויים.',
    errUserNotFound: 'אין חשבון עם כתובת אימייל זו.', errWrongPassword: 'סיסמה שגויה.',
    errEmailInUse: 'חשבון עם אימייל זה כבר קיים.', errWeakPassword: 'הסיסמה חייבת להיות לפחות 6 תווים.',
    errTooManyRequests: 'יותר מדי ניסיונות. נסה שוב מאוחר יותר.', errGeneric: 'שגיאה. נסה שוב.',
    forgotPassword: 'שכחת סיסמה?', resetEmailSent: 'קישור לאיפוס נשלח לאימייל שלך.',
    errEndBeforeStart: 'שעת הסיום חייבת להיות אחרי שעת ההתחלה.',
    notes: 'הערות', summary: 'סיכום', monthlySummary: 'סיכום חודשי',
    totalHours: 'סה״כ שעות', totalEarnings: 'הכנסה משוערת',
    privateSessions: 'שיעורים פרטיים', groupSessions: 'שיעורים קבוצתיים',
    hr: ' שע׳', hrs: ' שע׳', min: ' דק׳', duration: 'משך',
    individualPlayers: 'שחקנים פרטיים', addIndividualPlayer: '+ שחקן חדש',
    noIndividualPlayers: 'אין שחקנים פרטיים עדיין',
    scheduleGroupSession: '📅 תזמן אימון קבוצתי',
    typeConfirmToDelete: 'הקלד "confirm" לאישור המחיקה',
    editPlayers: 'עריכה', donePlayers: 'סיום',
    nextSessionFrom: '+ אימון מהשעה',
    cancelledSessions: 'מבוטלים', partialSessions: 'חלקיים', rainCancelledSessions: 'מבוטל - גשם',
    summarySubtitle: 'שעות והכנסה',
    exportPDF: 'PDF', copiedToClipboard: 'הועתק!',
    todaySessionsLabel: 'אימוני היום',
    double: 'זוגי', camp: 'קייטנה',
    rateDouble: 'שיעור זוגי', rateCamp: 'קייטנה',
    doubleSessions: 'שיעורים זוגיים', campSessions: 'אימוני קייטנה',
    events: 'אירועים', eventsSubtitle: 'קייטנות, טורנירים ועוד', newEvent: 'אירוע חדש',
    eventName: 'שם האירוע', startDate: 'תאריך התחלה', endDate: 'תאריך סיום',
    roster: 'רשימת שחקנים', noEvents: 'אין אירועים עדיין', eventDays: 'ימים',
    day: 'ימים', deleteEvent: 'מחק אירוע', errEndBeforeStartDate: 'תאריך הסיום חייב להיות אחרי ההתחלה.',
    eventType: 'סוג אירוע', tournament: 'טורניר', errNoDays: 'בחר לפחות יום אחד.', editDays: 'ערוך ימים',
    searchEvents: 'חיפוש שחקן או אירוע...', sortDate: 'לפי תאריך', sortName: 'לפי שם', sortCreated: 'לפי יצירה', noResults: 'אין תוצאות',
    homeCoach: 'מאמן קבוע', noCoach: 'ללא מאמן', notOnRoster: 'לא ברשימה', tapDayHint: 'הקש על תאריך לרישום מי עלה',
    pickupLocation: 'נקודת איסוף', noLocation: 'ללא נקודת איסוף', editLocation: 'ערוך נקודת איסוף',
    totalLabel: 'סה״כ', editHomeCoach: 'ערוך מאמן קבוע', legendOk: 'עלה כצפוי', legendMiss: 'ציפינו - לא עלה',
    legendExtra: 'לא ציפינו - עלה', legendPending: 'צפוי לעלות, טרם נבדק', legendNo: 'לא ברשימת ההסעה', campCellHint: 'הקש כדי לעבור בין המצבים', legendEmpty: 'טרם סומן', legendCampOk: 'הגיע, כמצופה', legendCampNo: 'לא מצופה', legendCampExtra: 'הגיע ללא ציפייה', legendCampMiss: 'צפוי היה ולא הגיע', installApp: 'התקן אפליקציה',
    installAppDesc: 'הוסף למסך הבית לגישה מהירה בלי דפדפן', installBtn: 'התקן', iosInstallHint: 'ב-iPhone: הקש על שיתוף ← הוסף למסך הבית',
    scanToInstall: 'סרוק כדי לפתוח באפליקציה', genericInstallHint: 'פתח את תפריט הדפדפן ובחר "הוסף למסך הבית" או "התקן אפליקציה"',
    copyLink: 'העתק קישור', shareLink: 'שתף', renamePlayer: 'שינוי שם שחקן', rename: 'שנה שם', errDuplicatePlayer: 'שם זה כבר קיים ברשימה.',
    attendanceSection: 'נוכחות', campAttendance: 'נוכחות מחנה', newAttendanceName: 'שם הנוכחות (למשל: הסעה)', createAttendance: '+ צור נוכחות',
    selectAll: 'בחר הכל', selectNone: 'נקה בחירה', selectPlayersHint: 'בחר אילו שחקנים משתתפים בנוכחות זו.',
  },
  en: {
    appTitle: 'CoachHours', calendar: 'Calendar', groups: 'Groups', playersTab: 'Players', groupsSection: 'Groups',
    settings: 'Settings', admin: 'Admin', month: 'Month', week: 'Week', day: 'Day',
    addSession: '+ Session', save: 'Save', cancel: 'Cancel', delete: 'Delete',
    attendance: 'Attendance', cancelled: 'Cancelled - Rain', confirm: 'Confirm',
    sessionName: 'Session Name', startTime: 'Start', endTime: 'End',
    assignCoach: 'Assign Coach', group: 'Group', private: 'Private',
    recurring: 'Recurring', recurringNone: 'None', recurringWeekly: 'Weekly',
    recurringBiweekly: 'Bi-weekly', recurringMonthly: 'Monthly', until: 'Until',
    rainCancel: 'Cancellation', rainWhole: 'Rain – Whole Day', rainFrom: 'Rain – From Time',
    cancelGeneral: 'General Cancel', uncancel: 'Active', editSession: 'Edit Session', newSession: 'New Session',
    deleteSession: 'Delete Session', signIn: 'Sign In', register: 'Register',
    signOut: 'Sign Out', fullName: 'Full Name', email: 'Email', password: 'Password',
    newPassword: 'New Password', confirmPassword: 'Confirm Password', updatePassword: 'Update Password',
    changePassword: 'Change Password', account: 'Account', language: 'Language',
    rates: 'Rates', ratePrivate: 'Private lesson', rateGroup: 'Group lesson',
    perHour: '₪ / hour', per45min: '₪ / 45 min', perDay: '₪ / day',
    transportBonus: 'Transport', workDays: 'work days', noSessions: 'No sessions', noGroups: 'No groups yet',
    players: 'Players', addPlayer: '+ Add', deleteGroup: 'Delete group',
    newGroup: 'New Group', groupName: 'Group name', coaches: 'Coaches',
    noCoaches: 'No other coaches registered yet.', activityLog: 'Activity log',
    viewCoach: 'View', makeAdmin: 'Make admin', revokeAdmin: 'Revoke admin',
    removeCoach: '✕', exitView: '✕ Exit view', viewing: 'Viewing',
    sessionType: 'Session Type', selectGroup: 'Select group', selectCoach: 'Select coach',
    today: 'Today', sun: 'Sun', mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat',
    janShort: 'Jan', febShort: 'Feb', marShort: 'Mar', aprShort: 'Apr',
    mayShort: 'May', junShort: 'Jun', julShort: 'Jul', augShort: 'Aug',
    sepShort: 'Sep', octShort: 'Oct', novShort: 'Nov', decShort: 'Dec',
    january: 'January', february: 'February', march: 'March', april: 'April',
    may: 'May', june: 'June', july: 'July', august: 'August',
    september: 'September', october: 'October', november: 'November', december: 'December',
    sunday: 'Sunday', monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday',
    thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday',
    signInContinue: 'Sign in to continue', registerNewCoach: 'Register as new coach',
    alreadyHaveAccount: 'Already have an account? Sign in', accountCreated: 'Account created! Verify your email before signing in.',
    verifyEmailFirst: 'Please verify your email first. Check your inbox.',
    resendVerification: 'Resend verification email', fillAllFields: 'Please fill in all fields.',
    passwordTooShort: 'Password must be at least 6 characters.',
    passwordMismatch: 'Passwords do not match.', passwordUpdated: 'Password updated',
    connectionError: 'Connection error. Check your internet and try again.',
    attendanceWindow: 'Attendance opens after the session ends until 10:00 AM next day.',
    saveAttendance: 'Save attendance', noPlayers: 'No players in this group.',
    matchingGroupNotFound: 'No matching group found for this session.',
    confirmDelete: 'Confirm Delete', confirmDeleteMsg: 'This action cannot be undone.',
    adminCoach: 'Admin', coach: 'Coach', loading: 'Loading…',
    date: 'Date', playerLabel: 'Player / Student', playerPlaceholder: 'Choose or type name',
    sessionsCount: 'sessions', noActivity: 'No activity',
    verificationSent: 'Verification email sent. Check your inbox.',
    groupsSubtitle: 'Rosters & Attendance', playersTabSubtitle: 'Groups & Individual Players', adminSubtitle: 'Coaches & Activity',
    recentLoginRequired: 'Sign out and back in, then try again.',
    passwordUpdateError: 'Error updating password.',
    fullnamePlaceholder: 'Your full name', emailPlaceholder: 'Email address',
    errInvalidEmail: 'Invalid email address.', errInvalidCredential: 'Incorrect email or password.',
    errUserNotFound: 'No account with this email.', errWrongPassword: 'Wrong password.',
    errEmailInUse: 'An account with this email already exists.', errWeakPassword: 'Password must be at least 6 characters.',
    errTooManyRequests: 'Too many attempts. Try again later.', errGeneric: 'An error occurred. Try again.',
    forgotPassword: 'Forgot password?', resetEmailSent: 'Password reset link sent to your email.',
    errEndBeforeStart: 'End time must be after start time.',
    notes: 'Notes', summary: 'Summary', monthlySummary: 'Monthly Summary',
    totalHours: 'Total Hours', totalEarnings: 'Estimated Earnings',
    privateSessions: 'Private Sessions', groupSessions: 'Group Sessions',
    hr: 'hr', hrs: 'hr', min: 'min', duration: 'Duration',
    individualPlayers: 'Individual Players', addIndividualPlayer: '+ New player',
    noIndividualPlayers: 'No individual players yet',
    scheduleGroupSession: '📅 Schedule group session',
    typeConfirmToDelete: 'Type "confirm" to confirm deletion',
    editPlayers: 'Edit', donePlayers: 'Done',
    nextSessionFrom: '+ Session from',
    cancelledSessions: 'Cancelled', partialSessions: 'Partial', rainCancelledSessions: 'Rain - Cancelled',
    summarySubtitle: 'Hours & Earnings',
    exportPDF: 'PDF', copiedToClipboard: 'Copied!',
    todaySessionsLabel: "Today's sessions",
    double: 'Duo', camp: 'Camp',
    rateDouble: 'Duo session', rateCamp: 'Camp session',
    doubleSessions: 'Duo Sessions', campSessions: 'Camp Sessions',
    events: 'Events', eventsSubtitle: 'Camps, tournaments & more', newEvent: 'New Event',
    eventName: 'Event name', startDate: 'Start date', endDate: 'End date',
    roster: 'Roster', noEvents: 'No events yet', eventDays: 'Days',
    day: 'days', deleteEvent: 'Delete event', errEndBeforeStartDate: 'End date must be after start date.',
    eventType: 'Event type', tournament: 'Tournament', errNoDays: 'Select at least one day.', editDays: 'Edit days',
    searchEvents: 'Search player or event...', sortDate: 'By date', sortName: 'By name', sortCreated: 'By created', noResults: 'No results',
    homeCoach: 'Home Coach', noCoach: 'No Coach', notOnRoster: 'Not on Roster', tapDayHint: 'Tap a date to record who rode',
    pickupLocation: 'Pickup Location', noLocation: 'No Location', editLocation: 'Edit Pickup Location',
    totalLabel: 'Total', editHomeCoach: 'Edit Home Coach', legendOk: 'Rode as expected', legendMiss: 'Expected - didn\'t ride',
    legendExtra: 'Unexpected - rode', legendPending: 'Expected to ride, not yet checked', legendNo: 'Not on bus list', campCellHint: 'Tap to cycle through states', legendEmpty: 'Not marked yet', legendCampOk: 'Came, as expected', legendCampNo: 'Not expected', legendCampExtra: 'Came, unexpectedly', legendCampMiss: 'Expected, but missed', installApp: 'Install App',
    installAppDesc: 'Add to your home screen for quick access without the browser', installBtn: 'Install', iosInstallHint: 'On iPhone: tap Share → Add to Home Screen',
    scanToInstall: 'Scan to open the app', genericInstallHint: 'Open your browser menu and choose "Add to Home Screen" or "Install App"',
    copyLink: 'Copy Link', shareLink: 'Share', renamePlayer: 'Rename Player', rename: 'Rename', errDuplicatePlayer: 'This name is already in the list.',
    attendanceSection: 'Attendance', campAttendance: 'Camp Attendance', newAttendanceName: 'Attendance name (e.g. Bus)', createAttendance: '+ Create Attendance',
    selectAll: 'Select All', selectNone: 'Clear', selectPlayersHint: 'Choose which players are included in this attendance.',
  }
};

Object.assign(STRINGS.he, {
  enrich: 'העשרה יחיד', enrich2: 'העשרה זוג', multi: 'מולטי-ספורט', tournament: 'טורניר', marketing: 'שיווק', dayView: 'יום',
  myContract: 'החוזה שלי', viewContract: 'צפה בחוזה', uploadContract: 'העלאת חוזה', replaceContract: 'החלף חוזה',
  contractHint: 'העלה את קובץ ה-PDF הסרוק או צילומים של העמודים. נשמר תחת החשבון שלך בלבד.',
  contractReading: 'קורא את הקובץ…', contractNoPages: 'לא נמצאו עמודים סרוקים. העלה צילומים של העמודים.',
  contractTooLong: 'עד 12 עמודים.', contractFailed: 'הפעולה נכשלה. נסה שוב.', pages: 'עמודים', zoom: 'הגדלה',
  contractTerms: 'תנאי החוזה (מ-1.1.2027)', useContract: 'חשב לפי החוזה', oldRates: 'תעריפים לפני 2027',
  groupSmall: 'קבוצה עד 4 משלמים', groupBig: 'קבוצה 5 ומעלה', per60min: '₪ / שעה',
  paying: 'משלמים', payingPlayers: 'שחקנים משלמים', payingHint: 'ריק = לפי הרשימה. מי שלא שילם לא נספר.',
  markPaid: 'סמן שילם / לא שילם', notPaid: 'לא שילם',
  rainPaid: 'גשם, משולם', rainBtn: 'גשם', undoRain: 'בטל ביטול', earnedMonth: 'החודש', sessionsWord: 'אימונים',
  bonuses: 'בונוסים', addBonus: '+ בונוס', bonusKind: 'סוג בונוס', quantity: 'כמות',
  bonus_signup: 'נרשם חדש', bonus_internal: 'טורניר פנימי', bonus_regional: 'טורניר אזורי', bonus_national: 'טורניר ארצי',
  hint_signup: '₪70 לכל נרשם', hint_internal: 'מספר הילדים שהגיעו. ₪30 לכל ילד מהעשירי', hint_regional: '₪1,000 לכל ילד שעבר שני סיבובים', hint_national: '₪2,000 לכל ילד שעבר שני סיבובים',
  payday: 'שכר עד ה-9 לחודש. דוחות נוכחות עד ה-3.',
});
Object.assign(STRINGS.en, {
  enrich: 'Enrichment', enrich2: 'Enrichment pair', multi: 'Multi-sport', tournament: 'Tournament', marketing: 'Marketing', dayView: 'Day',
  myContract: 'My contract', viewContract: 'View contract', uploadContract: 'Upload contract', replaceContract: 'Replace contract',
  contractHint: 'Upload the scanned PDF or photos of the pages. Saved under your account only.',
  contractReading: 'Reading the file…', contractNoPages: 'No scanned pages found. Upload photos of the pages instead.',
  contractTooLong: 'Up to 12 pages.', contractFailed: 'That did not work. Try again.', pages: 'pages', zoom: 'Zoom',
  contractTerms: 'Contract terms (from 1.1.2027)', useContract: 'Calculate by contract', oldRates: 'Rates before 2027',
  groupSmall: 'Group, up to 4 paying', groupBig: 'Group, 5 or more', per60min: '₪ / hour',
  paying: 'paying', payingPlayers: 'Paying players', payingHint: 'Empty = from the roster. Unpaid players do not count.',
  markPaid: 'Toggle paid / unpaid', notPaid: 'unpaid',
  rainPaid: 'Rain, paid', rainBtn: 'Rain', undoRain: 'Undo cancel', earnedMonth: 'This month', sessionsWord: 'sessions',
  bonuses: 'Bonuses', addBonus: '+ Bonus', bonusKind: 'Bonus type', quantity: 'Quantity',
  bonus_signup: 'New sign-up', bonus_internal: 'Internal tournament', bonus_regional: 'Regional tournament', bonus_national: 'National tournament',
  hint_signup: '₪70 per sign-up', hint_internal: 'Children who attended. ₪30 each from the 10th', hint_regional: '₪1,000 per child who passed two rounds', hint_national: '₪2,000 per child who passed two rounds',
  payday: 'Salary by the 9th. Attendance reports by the 3rd.',
});

Object.assign(STRINGS.he, {
  schedule: 'מערכת', usualTimes: 'שעות רגילות', hourLabel: 'שעה', minutesLabel: 'דקות', fullCalendar: 'לוח מלא', moreOptions: 'אפשרויות נוספות',
  shiftDay: 'הזז את היום', moveDay: 'העבר יום', earnedIn: 'הכנסה', nextUp: 'האימון הבא', theme: 'מראה', light: 'בהיר', dark: 'כהה',
  copyTo: 'העתק ל', copyFrom: 'העתק מ', setUp: 'הכן את', addSlot: 'משבצת חדשה', removeSlot: 'הסר משבצת',
  planHint: 'המערכת השבועית של החודש. הקש על משבצת לשינוי, ובסוף החודש העתק לחודש הבא.',
  planEmpty: 'אין עדיין אימונים בחודש הזה. העתק מחודש קודם או הוסף משבצות.',
  planAdminOnly: 'רק מנהל יכול לערוך את המערכת.',
  copyHint: 'אימון שהופיע פעם אחת בלבד לא מסומן. אימונים שכבר קיימים לא ייווצרו שוב.',
  willCreate: 'אימונים ייווצרו', alreadyThere: 'כבר קיימים', createSessions: 'צור אימונים', pickWho: 'בחר קבוצה או שחקן.',
  nothingToAdd: 'אין תאריכים חדשים להוסיף החודש.',
  upcomingChange: 'אימונים קרובים ישתנו. אימונים שעברו או עם נוכחות לא ישתנו.',
  upcomingRemove: 'אימונים קרובים יימחקו. אימונים שעברו או עם נוכחות יישארו.',
});
Object.assign(STRINGS.en, {
  schedule: 'Schedule', usualTimes: 'Usual times', hourLabel: 'Hour', minutesLabel: 'Minutes', fullCalendar: 'Full calendar', moreOptions: 'More options',
  shiftDay: 'Shift day', moveDay: 'Move day', earnedIn: 'Earned in', nextUp: 'Next session', theme: 'Appearance', light: 'Light', dark: 'Dark',
  copyTo: 'Copy to', copyFrom: 'Copy from', setUp: 'Set up', addSlot: 'New slot', removeSlot: 'Remove slot',
  planHint: "This month's weekly schedule. Tap a slot to change it, and copy to the next month when this one ends.",
  planEmpty: 'No sessions in this month yet. Copy an earlier month or add slots.',
  planAdminOnly: 'Only an admin can edit the schedule.',
  copyHint: 'Sessions that happened only once are left unticked. Existing sessions are not created twice.',
  willCreate: 'sessions will be created', alreadyThere: 'already there', createSessions: 'Create sessions', pickWho: 'Pick a group or a player.',
  nothingToAdd: 'No new dates left to add this month.',
  upcomingChange: 'upcoming sessions will change. Past ones and ones with attendance stay as they are.',
  upcomingRemove: 'upcoming sessions will be deleted. Past ones and ones with attendance stay.',
});

Object.assign(STRINGS.he, { groupSize: 'גודל הקבוצה', sizeSmall: 'עד 4 שחקנים', sizeBig: 'מעל 4 שחקנים' });
Object.assign(STRINGS.en, { groupSize: 'Group size', sizeSmall: 'Up to 4 players', sizeBig: 'More than 4 players' });

Object.assign(STRINGS.he, {
  monthHint: 'כך ייראה החודש. הקש על יום כדי לראות אותו או לדלג עליו (חג, חופשה).', weeklySlots: 'משבצות שבועיות',
  skipDay: 'דלג על היום', keepDay: 'החזר את היום', nothingNew: 'אין אימונים חדשים ביום הזה.',
  privateClients: 'לקוחות פרטיים', pasteMessage: 'הדבק הודעה', cancelDayMsg: 'ביטול יום', msgAll: 'הודעה לכולם', addClient: '+ לקוח',
  editClient: 'עריכת לקוח', removeClient: 'מחק לקוח', removeClientSure: 'למחוק את הלקוח מהרשימה?', noClients: 'אין עדיין לקוחות. הוסף לקוח עם מספר טלפון.',
  clientPlayer: 'שם השחקן', clientContact: 'איש קשר (הורה)', clientPhone: 'טלפון', clientNeeds: 'צריך שם שחקן ומספר טלפון מלא.',
  sendMsg: 'שלח', opened: 'נפתח', kindOffer: 'הצעת מועד', kindConfirm: 'אישור', kindCancel: 'ביטול', addTime: '+ הצע עוד מועד',
  messageText: 'ההודעה (אפשר לערוך)', openWhatsApp: 'פתח בוואטסאפ', close: 'סגור',
  cancelDayHint: 'רק אימונים פרטיים וזוגיים. שלח לכל אחד, ואז סמן כמבוטלים.', noPrivateThatDay: 'אין אימונים פרטיים ביום הזה.',
  noNumberFor: 'אין מספר עבור', markCancelled: 'סמן כמבוטלים', markedCancelled: 'סומנו כמבוטלים',
  msgAllHint: 'כתוב פעם אחת, ואז הקש שלח ליד כל שם.',
  pasteHint: 'העתק בוואטסאפ את ההודעה שקיבלת והדבק כאן. הקריאה נעשית במכשיר שלך בלבד.', pasteBtn: 'הדבק מהלוח',
  fromWho: 'ממי ההודעה', wantsTrain: 'רוצה להתאמן', wantsCancel: 'רוצה לבטל', someone: 'מישהו', atTime: 'בשעה',
  checkWhen: 'לא מצאתי יום או שעה בהודעה, בדוק למטה.', pickWhoSent: 'בחר ממי ההודעה.', noSessionThen: 'לא נמצא אימון קרוב במועד הזה.',
  cancelThat: 'בטל את האימון', clashWith: 'כבר יש לך אימון בזמן הזה:', addToCalendar: 'הוסף ליומן', offerOther: 'הצע מועד אחר',
});
Object.assign(STRINGS.en, {
  monthHint: 'This is how the month will look. Tap a day to see it or skip it (holiday, vacation).', weeklySlots: 'Weekly slots',
  skipDay: 'Skip this day', keepDay: 'Put the day back', nothingNew: 'No new sessions on this day.',
  privateClients: 'Private clients', pasteMessage: 'Paste a message', cancelDayMsg: 'Cancel a day', msgAll: 'Message everyone', addClient: '+ Client',
  editClient: 'Edit client', removeClient: 'Remove client', removeClientSure: 'Remove this client from the list?', noClients: 'No clients yet. Add one with a phone number.',
  clientPlayer: 'Player name', clientContact: 'Contact (parent)', clientPhone: 'Phone', clientNeeds: 'A player name and a full phone number are needed.',
  sendMsg: 'Send', opened: 'Opened', kindOffer: 'Offer a time', kindConfirm: 'Confirm', kindCancel: 'Cancel', addTime: '+ Offer another time',
  messageText: 'Message (you can edit it)', openWhatsApp: 'Open in WhatsApp', close: 'Close',
  cancelDayHint: 'Private and pair sessions only. Send each one, then mark them cancelled.', noPrivateThatDay: 'No private sessions that day.',
  noNumberFor: 'No number for', markCancelled: 'Mark as cancelled', markedCancelled: 'Marked as cancelled',
  msgAllHint: 'Write it once, then tap Send next to each name.',
  pasteHint: 'Copy the message you got in WhatsApp and paste it here. It is read on your device only.', pasteBtn: 'Paste from clipboard',
  fromWho: 'Who sent it', wantsTrain: 'wants to train', wantsCancel: 'wants to cancel', someone: 'Someone', atTime: 'at',
  checkWhen: 'I could not find a day or a time in the message; check below.', pickWhoSent: 'Pick who sent it.', noSessionThen: 'No upcoming session found at that time.',
  cancelThat: 'Cancel the session', clashWith: 'You already have a session then:', addToCalendar: 'Add to calendar', offerOther: 'Offer another time',
});

function t(key) { return (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.en[key] || key; }

function setLang(newLang) {
  lang = newLang;
  localStorage.setItem('ch_lang', lang);
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === 'he' ? 'rtl' : 'ltr';
  applyLangStrings();
  // Re-render active screen
  const active = document.querySelector('.screen.active');
  if (active) {
    const id = active.id.replace('screen-', '');
    if (id === 'calendar') renderCalendar();
    else if (id === 'groups') renderGroups();
    else if (id === 'summary') renderSummary();
    else if (id === 'settings') renderSettings();
    else if (id === 'admin') renderAdminPanel();
    else if (id === 'events') renderEvents();
  }
}

function applyLangStrings() {
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === 'he' ? 'rtl' : 'ltr';
  document.title = t('appTitle');
  // Auth
  const atitle = document.getElementById('auth-title'); if (atitle) atitle.textContent = t('appTitle');
  const sub = document.getElementById('auth-subtitle');
  if (sub) sub.textContent = authMode === 'register' ? t('registerNewCoach') : t('signInContinue');
  const lbl_fn = document.getElementById('lbl-fullname'); if (lbl_fn) lbl_fn.textContent = t('fullName');
  const lbl_em = document.getElementById('lbl-email'); if (lbl_em) lbl_em.textContent = t('email');
  const lbl_pw = document.getElementById('lbl-password'); if (lbl_pw) lbl_pw.textContent = t('password');
  const inp_fn = document.getElementById('auth-fullname'); if (inp_fn) inp_fn.placeholder = t('fullnamePlaceholder');
  const inp_em = document.getElementById('auth-email'); if (inp_em) inp_em.placeholder = t('emailPlaceholder');
  const inp_pw = document.getElementById('auth-password'); if (inp_pw) inp_pw.placeholder = t('password');
  const fbtn = document.getElementById('auth-forgot-btn'); if (fbtn) fbtn.textContent = t('forgotPassword');
  const sbtn = document.getElementById('auth-submit-btn'); if (sbtn) sbtn.textContent = authMode === 'register' ? t('register') : t('signIn');
  const tbtn = document.getElementById('auth-toggle-btn'); if (tbtn) tbtn.textContent = authMode === 'register' ? t('alreadyHaveAccount') : t('registerNewCoach');
  const rbtn = document.getElementById('auth-resend-btn'); if (rbtn) rbtn.textContent = t('resendVerification');
  // Cal view buttons
  const cvbM = document.getElementById('cvb-month'); if (cvbM) cvbM.textContent = t('month');
  const cvbP = document.getElementById('cvb-plan'); if (cvbP) cvbP.textContent = t('schedule');
  const cvbD = document.getElementById('cvb-day'); if (cvbD) cvbD.textContent = t('dayView');
  // Nav labels (bottom nav + sidebar)
  const nlc = document.getElementById('nav-lbl-calendar'); if (nlc) nlc.textContent = t('calendar');
  const nlg = document.getElementById('nav-lbl-groups'); if (nlg) nlg.textContent = t('playersTab');
  const nlsum = document.getElementById('nav-lbl-summary'); if (nlsum) nlsum.textContent = t('summary');
  const nls = document.getElementById('nav-lbl-settings'); if (nls) nls.textContent = t('settings');
  const nla = document.getElementById('nav-lbl-admin'); if (nla) nla.textContent = t('admin');
  const nle = document.getElementById('nav-lbl-events'); if (nle) nle.textContent = t('events');
  const snc = document.getElementById('snav-lbl-calendar'); if (snc) snc.textContent = t('calendar');
  const sng = document.getElementById('snav-lbl-groups'); if (sng) sng.textContent = t('playersTab');
  const snsum = document.getElementById('snav-lbl-summary'); if (snsum) snsum.textContent = t('summary');
  const sns = document.getElementById('snav-lbl-settings'); if (sns) sns.textContent = t('settings');
  const sna = document.getElementById('snav-lbl-admin'); if (sna) sna.textContent = t('admin');
  const sne = document.getElementById('snav-lbl-events'); if (sne) sne.textContent = t('events');
  const san = document.getElementById('sidebar-app-name'); if (san) san.textContent = t('appTitle');
  // Headers
  const hdr = document.getElementById('app-header-title'); if (hdr) hdr.textContent = t('appTitle');
  const gh = document.getElementById('groups-h1'); if (gh) gh.textContent = t('playersTab');
  const gsd = document.getElementById('groups-section-divider'); if (gsd) gsd.textContent = t('groupsSection');
  const gs = document.getElementById('groups-subtitle'); if (gs) gs.textContent = t('playersTabSubtitle');
  const sumh = document.getElementById('summary-h1'); if (sumh) sumh.textContent = t('summary');
  const sums = document.getElementById('summary-subtitle'); if (sums) sums.textContent = t('summarySubtitle');
  const sh = document.getElementById('settings-h1'); if (sh) sh.textContent = t('settings');
  const ah = document.getElementById('admin-h1'); if (ah) ah.textContent = t('admin');
  const as2 = document.getElementById('admin-subtitle'); if (as2) as2.textContent = t('adminSubtitle');
  const eh = document.getElementById('events-h1'); if (eh) eh.textContent = t('events');
  const es = document.getElementById('events-subtitle'); if (es) es.textContent = t('eventsSubtitle');
  const eadd = document.getElementById('events-add-btn'); if (eadd) eadd.textContent = '+ ' + t('newEvent');
  const cadd = document.getElementById('cal-add-btn'); if (cadd) cadd.textContent = t('addSession');
  const gadd = document.getElementById('groups-add-btn'); if (gadd) gadd.textContent = '+ ' + t('newGroup');
  const iadd = document.getElementById('individual-add-btn'); if (iadd) iadd.textContent = t('addIndividualPlayer');
  const ipd = document.getElementById('individual-players-divider'); if (ipd) ipd.textContent = t('individualPlayers');
  const ldng = document.getElementById('loading-text'); if (ldng) ldng.textContent = t('loading');
  const navBtns = document.querySelectorAll('.cal-nav');
  if (navBtns.length >= 2) { navBtns[0].textContent = '‹'; navBtns[1].textContent = '›'; }
}

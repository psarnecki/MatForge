import type { FinishGroupDto, WinRateChangeDto, WinRateGapDto } from './types.ts'

// Thousands separators and at most one decimal (2,354.3)
const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

// In the order of Date.getDay()
const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const dayTitle = (date: Date) => `${weekdayNames[date.getDay()]}, ${date.getDate()} ${monthNames[date.getMonth()]}`

const sessionCount = (count: number) => (count === 1 ? '1 session' : `${count} sessions`)

// "3 sessions: 2 grappling, 1 other", leaving out a kind the day does not have
const sessionSplit = (grappling: number, other: number) => {
  const parts = [grappling > 0 && `${grappling} grappling`, other > 0 && `${other} other`].filter(Boolean)
  return `${sessionCount(grappling + other)}: ${parts.join(', ')}`
}

// Tenths of a percent, half away from zero like the API (0.4205 is 421)
// Shares have at most 4 decimals, so whole hundredths keep the midpoint exact
const tenths = (share: number) => {
  const hundredths = Math.round(share * 10000)
  return Math.sign(hundredths) * Math.round(Math.abs(hundredths) / 10)
}

// A whole share reads as 100% instead of 100.0%
const percent = (share: number) => (tenths(share) === 1000 ? '100%' : `${(tenths(share) / 10).toFixed(1)}%`)

// Change of a share in percentage points with one decimal (0.2334 is 23.3)
const points = (delta: number) => tenths(delta) / 10

// Measurements keep the decimals of their database columns (81.25 kg, 181.5 cm)
const twoDecimals = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

const shortDate = (date: Date) => `${date.getDate()} ${monthNames[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`

const finishCount = (count: number) => (count === 1 ? '1 finish' : `${numberFormat.format(count)} finishes`)

// Training insights come from sparring rounds, competition insights from fights
type InsightSide = 'training' | 'competition'

const sideName = (side: InsightSide) => (side === 'training' ? 'sparring' : 'competition')

// Formats a number as an ordinal (1st, 2nd, 3rd, etc.)
const ordinal = (n: number) => {
  const lastTwo = n % 100
  const suffix = lastTwo >= 11 && lastTwo <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th')
  return `${n}${suffix}`
}

export const texts = {
  appName: 'MatForge',
  nav: {
    main: 'Main',
    dashboard: 'Dashboard',
    training: 'Training',
    competitions: 'Competitions',
    goals: 'Goals',
    library: 'Library',
    body: 'Body',
    profile: 'Profile',
    openMenu: 'Open menu',
    logOut: 'Log out',
  },
  common: {
    close: 'Close',
    loading: 'Loading',
    cancel: 'Cancel',
    done: 'Done',
  },
  errors: {
    unexpected: 'Something went wrong. Try again.',
    network: 'Cannot reach the server. Check your connection and try again.',
  },
  auth: {
    loginTitle: 'Log in',
    registerTitle: 'Create account',
    email: 'Email',
    password: 'Password',
    passwordRules: {
      length: 'At least 6 characters',
      uppercase: 'An uppercase letter',
      lowercase: 'A lowercase letter',
      digit: 'A digit',
      symbol: 'A symbol, for example ! or #',
    },
    // Read after a met rule by screen readers
    passwordRuleMet: '(done)',
    confirmPassword: 'Confirm password',
    passwordsDoNotMatch: 'Passwords do not match.',
    passwordRejected: 'Choose a stronger password.',
    // Keyed by the Identity error codes returned by /api/auth/register
    identityErrors: {
      PasswordTooShort: 'Use at least 6 characters.',
      PasswordRequiresUpper: 'Add an uppercase letter.',
      PasswordRequiresLower: 'Add a lowercase letter.',
      PasswordRequiresDigit: 'Add a digit.',
      PasswordRequiresNonAlphanumeric: 'Add a symbol, for example ! or #.',
      DuplicateUserName: 'An account with this email already exists.',
      DuplicateEmail: 'An account with this email already exists.',
      InvalidUserName: 'Enter a valid email address.',
      InvalidEmail: 'Enter a valid email address.',
    },
    firstName: 'First name',
    lastName: 'Last name (optional)',
    logIn: 'Log in',
    createAccount: 'Create account',
    noAccount: 'New to MatForge?',
    toRegister: 'Create account',
    haveAccount: 'Already have an account?',
    toLogin: 'Log in',
    wrongCredentials: 'Wrong email or password.',
    lockedOut: 'Too many failed attempts. Wait 5 minutes and try again.',
    namesNotSaved: 'Account created, but your name was not saved. Add it in your profile.',
    logoutFailed: 'Logging out failed. Try again.',
  },
  profile: {
    title: 'Profile',
    nameTitle: 'Name',
    email: 'Email',
    firstName: 'First name',
    lastName: 'Last name (optional)',
    firstNameRequired: 'Enter your first name.',
    saveName: 'Save name',
    nameSaved: 'Name saved',
    clubsTitle: 'Clubs',
    clubsEmpty: 'Add the clubs you train at, so you can pick them when you log a session.',
    newClub: 'New club',
    addClub: 'Add club',
    clubAdded: 'Club added',
    clubNameRequired: 'Enter a club name.',
    rename: 'Rename',
    renameClubLabel: (name: string) => `Rename ${name}`,
    renameClubTitle: 'Rename club',
    clubName: 'Club name',
    saveClub: 'Save club',
    clubRenamed: 'Club renamed',
    delete: 'Delete',
    deleteClubLabel: (name: string) => `Delete ${name}`,
    deleteClubTitle: 'Delete club',
    deleteClubQuestion: (name: string) => `Delete ${name}? This cannot be undone.`,
    deleteClub: 'Delete club',
    clubDeleted: 'Club deleted',
    beltsTitle: 'Belts',
    noBelt: 'None',
    degree: 'Stripes / degree',
    saveBelts: 'Save belts',
    beltsSaved: 'Belts saved',
    deleteAccountTitle: 'Delete account',
    deleteAccountInfo: 'Deletes your account and all your training data. This cannot be undone.',
    deleteAccount: 'Delete account',
    confirmEmail: 'Type your email to confirm',
    accountDeleted: 'Account deleted',
  },
  sessions: {
    title: 'Training',
    // Starts on Monday to match the calendar grid
    weekdaysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    monthTitle: (year: number, month: number) => `${monthNames[month]} ${year}`,
    monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    chooseMonth: 'Choose month and year',
    // Starts with the visible title for voice control accessibility
    chooseMonthLabel: (year: number, month: number) => `${monthNames[month]} ${year}, choose month and year`,
    previousYear: 'Previous year',
    nextYear: 'Next year',
    dayTitle,
    dayLabel: (date: Date, grappling: number, other: number) =>
      grappling + other > 0 ? `${dayTitle(date)}, ${sessionSplit(grappling, other)}` : dayTitle(date),
    logTraining: 'Log training',
    dayEmpty: 'Nothing logged on this day.',
    sessionMeta: (minutes: number, feeling: number) => `${minutes} min, feeling ${feeling}`,
    record: (wins: number, losses: number, draws: number) => `${wins}W ${losses}L ${draws}D`,
    recordLabel: (wins: number, losses: number, draws: number) => `${wins} won, ${losses} lost, ${draws} drawn`,
    newSessionTitle: 'Log training',
    editSessionTitle: 'Edit training',
    backToTraining: 'Back to training',
    kind: 'Kind',
    kindGrappling: 'Grappling',
    kindOther: 'Other',
    date: 'Date',
    dateRequired: 'Choose a date.',
    duration: 'Duration (minutes)',
    quickDuration: 'Quick duration',
    durationInvalid: 'Enter a duration from 1 to 600 minutes.',
    feeling: 'Feeling (1 = bad, 5 = great)',
    feelingRequired: 'Choose how you felt, from 1 to 5.',
    discipline: 'Discipline',
    format: 'Format',
    character: 'Character',
    club: 'Club',
    otherClub: 'Other',
    activityType: 'Activity type',
    choose: 'Choose',
    notes: 'Notes (optional)',
    saveSession: 'Save session',
    sessionSaved: 'Session saved',
    notFound: 'Session not found.',
    rounds: 'Rounds',
    addRound: 'Add a round',
    results: { Win: 'Win', Loss: 'Loss', Draw: 'Draw' },
    roundChip: (number: number, result: string, technique: string | null) =>
      technique ? `${number} ${result}, ${technique}` : `${number} ${result}`,
    roundsSummary: (wins: number, losses: number, draws: number) => {
      const count = wins + losses + draws
      return `${count === 1 ? '1 round' : `${count} rounds`}: ${wins} W, ${losses} L, ${draws} D`
    },
    roundsLimit: (max: number) => `A session can have at most ${max} rounds.`,
    // Notice shown after a discipline change when rounds are affected
    roundsCleared: (discipline: string, rounds: number[]) =>
      `${rounds.length === 1 ? 'Round' : 'Rounds'} ${rounds.join(', ')}: cleared the technique or position that is not available for ${discipline}.`,
    roundTitle: (number: number) => `Round ${number}`,
    result: 'Result',
    technique: 'Technique (optional)',
    position: 'Position (optional)',
    noTechnique: 'None',
    noPosition: 'None',
    chooseDisciplineFirst: 'Choose a discipline to add a technique and position.',
    removeRound: 'Remove round',
    // Shown instead of the rounds section when the kind or character has no rounds
    roundsHidden: (count: number, characters: string) =>
      `${count === 1 ? '1 round' : `${count} rounds`} will not be saved. To keep ${count === 1 ? 'it' : 'them'}, choose a grappling session with one of these characters: ${characters}.`,
    roundError: (round: number, message: string) => `Round ${round}: ${message}`,
    // Screen reader label for an invalid round chip
    roundChipInvalid: (chip: string) => `${chip}, has an error`,
    deleteSession: 'Delete session',
    deleteSessionQuestion: (date: Date) => `Delete the session of ${dayTitle(date)}? This cannot be undone.`,
    sessionDeleted: 'Session deleted',
  },
  competitions: {
    title: 'Competitions',
    addCompetition: 'Add competition',
    upcoming: 'Upcoming',
    empty: 'No competitions yet. Add a competition and its fights to see your record here.',
    date: 'Date',
    competition: 'Competition',
    place: 'Place',
    record: 'Record',
    // Formats a date as "12 Sep 2026"
    shortDate: (date: Date) => `${date.getDate()} ${monthNames[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`,
    medals: { 1: 'Gold', 2: 'Silver', 3: 'Bronze' } as Record<number, string>,
    placeOrdinal: ordinal,
    noPlace: 'No place',
    recordText: (wins: number, losses: number, draws: number) => `${wins}W ${losses}L ${draws}D`,
    recordLabel: (wins: number, losses: number, draws: number) => `${wins} won, ${losses} lost, ${draws} drawn`,
    newCompetitionTitle: 'Add competition',
    editCompetitionTitle: 'Edit competition',
    backToCompetitions: 'Back to competitions',
    notFound: 'Competition not found.',
    name: 'Name',
    nameRequired: 'Enter the name of the competition.',
    dateRequired: 'Choose a date.',
    location: 'Location',
    discipline: 'Discipline',
    disciplineRequired: 'Choose a discipline.',
    format: 'Format',
    formatRequired: 'Choose a format.',
    choose: 'Choose',
    ageCategory: 'Age category',
    skillLevel: 'Skill level',
    weightCategory: 'Weight category',
    otherPlace: 'Other place',
    placeInvalid: 'Enter a place from 1 to 1000.',
    resultNote: 'Result note',
    notes: 'Notes (optional)',
    saveCompetition: 'Save competition',
    competitionSaved: 'Competition saved',
    deleteCompetition: 'Delete competition',
    deleteCompetitionQuestion: (name: string) => `Delete ${name}? This cannot be undone.`,
    competitionDeleted: 'Competition deleted',
    fightsLabel: (count: number) => (count > 0 ? `Fights (${count})` : 'Fights'),
    addFight: 'Add fight',
    fightsLimit: (max: number) => `A competition can have at most ${max} fights.`,
    // Notice shown when a discipline change affects fights
    fightsNotOffered: (discipline: string, fights: number[]) =>
      `${fights.length === 1 ? 'Fight' : 'Fights'} ${fights.join(', ')}: the technique is not available for ${discipline}.`,
    fightTitle: (number: number) => `Fight ${number}`,
    noOpponent: 'Unnamed opponent',
    noResult: 'No result',
    results: { Win: 'Win', Loss: 'Loss', Draw: 'Draw' },
    methods: {
      Submission: 'Submission',
      Throw: 'Throw',
      Pin: 'Pin',
      Points: 'Points',
      Decision: 'Decision',
      Disqualification: 'Disqualification',
      Walkover: 'Walkover',
    },
    result: 'Result',
    resultRequired: 'Choose a result.',
    method: 'Method',
    technique: 'Technique (optional)',
    noTechnique: 'None',
    chooseDisciplineFirst: 'Choose a discipline to add a technique.',
    duration: 'Duration (optional)',
    durationHint: 'm:ss, for example 3:32',
    durationInvalid: 'Enter a duration from 0:01 to 60:00.',
    opponent: 'Opponent (optional)',
    removeFight: 'Remove fight',
    fightError: (fight: number, message: string) => `Fight ${fight}: ${message}`,
    // Screen reader label for a fight row with an error
    fightInvalid: (row: string) => `${row}, has an error`,
  },
  goals: {
    title: 'Goals',
    newGoal: 'New goal',
    empty: 'No active goals. Add a goal to track your training, your sparring rounds or your preparation for a competition.',
    showArchived: 'Show archived goals',
    hideArchived: 'Hide archived goals',
    archivedTitle: 'Archived goals',
    noArchived: 'No archived goals.',
    newGoalTitle: 'New goal',
    editGoalTitle: 'Edit goal',
    deleteGoalTitle: 'Delete goal',
    type: 'Type',
    titleLabel: 'Title',
    titleRequired: 'Enter a title.',
    description: 'Description (optional)',
    startDate: 'Start date',
    startDateOptional: 'Start date (optional)',
    endDate: 'End date',
    endDateOptional: 'End date (optional)',
    target: 'Target',
    targetOptional: 'Target (optional)',
    targetHints: {
      TrainingCount: 'Number of sessions, of any kind',
      SparringRoundCount: 'Number of sparring rounds',
      CompetitionPrep: 'Number of sessions until the competition',
      Manual: '',
    },
    targetInvalid: 'Enter a target from 1 to 10,000.',
    competition: 'Competition',
    chooseCompetition: 'Choose',
    competitionHint: 'The goal ends on the day of the competition.',
    noCompetitions: 'Add the competition on the Competitions page first.',
    competitionOption: (name: string, date: Date) =>
      `${name}, ${date.getDate()} ${monthNames[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`,
    progress: 'Progress',
    saveGoal: 'Save goal',
    archiveGoal: 'Archive goal',
    restoreGoal: 'Restore goal',
    deleteGoal: 'Delete goal',
    deleteGoalQuestion: (title: string) => `Delete ${title}? This cannot be undone.`,
    goalSaved: 'Goal saved',
    goalArchived: 'Goal archived',
    goalRestored: 'Goal restored',
    goalDeleted: 'Goal deleted',
    types: {
      TrainingCount: 'Training count',
      SparringRoundCount: 'Sparring rounds',
      CompetitionPrep: 'Competition preparation',
      Manual: 'Manual goal',
    },
    // "Training count, 1-31 Oct"
    subtitle: (type: string, detail: string) => `${type}, ${detail}`,
    dayMonth: (date: Date) => `${date.getDate()} ${monthNames[date.getMonth()].slice(0, 3)}`,
    dayMonthYear: (date: Date) => `${date.getDate()} ${monthNames[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`,
    range: (from: string, to: string) => `${from}-${to}`,
    withYear: (text: string, year: number) => `${text} ${year}`,
    from: (date: string) => `from ${date}`,
    until: (date: string) => `until ${date}`,
    count: (current: number, target: number) => `${numberFormat.format(current)} / ${numberFormat.format(target)}`,
    percent: (value: number) => `${value}%`,
    days: (count: number) => (count === 0 ? 'Today' : count === 1 ? '1 day' : `${numberFormat.format(count)} days`),
    sessionsSince: (count: number, date: string) => `${sessionCount(count)} since ${date}`,
    daysLeft: (count: number) => (count === 0 ? 'Last day' : count === 1 ? '1 day left' : `${numberFormat.format(count)} days left`),
    achieved: 'Achieved',
    expired: 'Expired',
    countdown: 'Countdown',
    noEndDate: 'No end date',
  },
  library: {
    title: 'Library',
    newMaterial: 'New material',
    status: 'Status',
    category: 'Category',
    allStatuses: 'All statuses',
    allCategories: 'All categories',
    empty: 'No materials yet. Save links to the videos and posts you want to learn from.',
    noMatches: 'No materials match these filters.',
    noCategory: 'No category',
    statusOf: (title: string) => `Status of ${title}`,
    statusChanged: (status: string) => `Marked as ${status.toLowerCase()}`,
    edit: 'Edit',
    editLabel: (title: string) => `Edit ${title}`,
    newMaterialTitle: 'New material',
    editMaterialTitle: 'Edit material',
    deleteMaterialTitle: 'Delete material',
    url: 'Link',
    urlHint: 'The full address, starting with https://',
    urlRequired: 'Paste a link.',
    urlTooLong: 'Use a link of at most 500 characters.',
    titleLabel: 'Title',
    titleRequired: 'Enter a title.',
    titleTooLong: 'Use a title of at most 200 characters.',
    categoryLabel: 'Category (optional)',
    notes: 'Notes (optional)',
    notesTooLong: 'Use at most 2,000 characters.',
    saveMaterial: 'Save material',
    deleteMaterial: 'Delete material',
    deleteMaterialQuestion: (title: string) => `Delete ${title}? This cannot be undone.`,
    materialSaved: 'Material saved',
    materialDeleted: 'Material deleted',
    statuses: {
      Saved: 'Saved',
      Watched: 'Watched',
      Practiced: 'Practiced',
      Mastered: 'Mastered',
    },
    sources: {
      YouTube: 'YouTube',
      Instagram: 'Instagram',
      TikTok: 'TikTok',
      Facebook: 'Facebook',
      Other: 'Other site',
    },
  },
  body: {
    title: 'Body',
    newMeasurement: 'New measurement',
    empty: 'No measurements yet. Add your weight, height or body fat to see how they change.',
    measure: 'Measure',
    measures: {
      weightKg: 'Weight',
      heightCm: 'Height',
      bodyFatPercent: 'Body fat',
    },
    noValues: {
      weightKg: 'No weight recorded yet.',
      heightCm: 'No height recorded yet.',
      bodyFatPercent: 'No body fat recorded yet.',
    },
    values: {
      weightKg: (value: number) => `${twoDecimals.format(value)} kg`,
      heightCm: (value: number) => `${numberFormat.format(value)} cm`,
      bodyFatPercent: (value: number) => `${numberFormat.format(value)}%`,
    },
    noValue: '-',
    notRecorded: 'Not recorded',
    date: 'Date',
    dateText: shortDate,
    editLabel: (date: Date) => `Edit the measurement of ${shortDate(date)}`,
    newMeasurementTitle: 'New measurement',
    editMeasurementTitle: 'Edit measurement',
    deleteMeasurementTitle: 'Delete measurement',
    dateRequired: 'Choose a date.',
    valuesHint: 'Fill in at least one of weight, height and body fat.',
    labels: {
      weightKg: 'Weight (kg)',
      heightCm: 'Height (cm)',
      bodyFatPercent: 'Body fat (%)',
    },
    outOfRange: {
      weightKg: 'Enter a weight from 20 to 300 kg.',
      heightCm: 'Enter a height from 100 to 250 cm.',
      bodyFatPercent: 'Enter a body fat from 2 to 60%.',
    },
    saveMeasurement: 'Save measurement',
    deleteMeasurement: 'Delete measurement',
    deleteMeasurementQuestion: (date: Date) => `Delete the measurement of ${shortDate(date)}? This cannot be undone.`,
    measurementSaved: 'Measurement saved',
    measurementDeleted: 'Measurement deleted',
  },
  dashboard: {
    title: 'Dashboard',
    period: 'Period',
    periods: {
      'this-month': 'This month',
      'last-30-days': 'Last 30 days',
      'last-90-days': 'Last 90 days',
      'this-year': 'This year',
      'all-time': 'All time',
      custom: 'Custom',
    },
    from: 'From',
    to: 'To',
    apply: 'Apply',
    discipline: 'Discipline',
    allDisciplines: 'All disciplines',
    format: 'Format',
    allFormats: 'All formats',
    empty: 'Log a training session to see your numbers for this period.',
    logTraining: 'Log training',
    overview: 'Overview',
    overviewUnfiltered: 'The filter does not apply to the overview.',
    number: (value: number) => numberFormat.format(value),
    sessions: 'Sessions',
    hours: 'Hours',
    perWeek: 'Sessions per week',
    sectionSplit: (grappling: number, other: number) =>
      `${numberFormat.format(grappling)} grappling, ${numberFormat.format(other)} other`,
    percent,
    dayMonth: (date: Date) => `${date.getDate()} ${monthNames[date.getMonth()].slice(0, 3)}`,
    monthYear: (date: Date) => `${monthNames[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`,
    weekOf: (date: Date) => `Week of ${date.getDate()} ${monthNames[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`,
    weekSessions: (count: number, minutes: number) => `${sessionCount(count)}, ${numberFormat.format(minutes / 60)} h`,
    sessionsByWeek: 'Sessions by week',
    grapplingOnly: 'Grappling sessions only.',
    noGrappling: 'No grappling sessions in this period.',
    byDiscipline: 'By discipline',
    byFormat: 'By format',
    byClub: 'By club',
    byCharacter: 'By character',
    otherClub: 'Other club',
    sections: 'Sections',
    sparring: 'Sparring',
    wins: 'Wins',
    losses: 'Losses',
    draws: 'Draws',
    winRateOver: (rounds: number) => `win rate over ${rounds === 1 ? '1 round' : `${numberFormat.format(rounds)} rounds`}`,
    winRateOverFights: (fights: number) =>
      `win rate over ${fights === 1 ? '1 fight' : `${numberFormat.format(fights)} fights`}`,
    // Change in percentage points, compared with the previous period of the same length
    winRateChange: (delta: number, days: number) => {
      const change = points(delta)
      const sign = change > 0 ? '+' : change < 0 ? '-' : ''
      return `${sign}${Math.abs(change).toFixed(1)} points vs the previous ${numberFormat.format(days)} days`
    },
    noComparison: (unit: 'rounds' | 'fights', days: number) =>
      `Not enough ${unit} to compare with the previous ${numberFormat.format(days)} days.`,
    winRateByWeek: 'Win rate by week',
    winRateByMonth: 'Win rate by month',
    monthOf: (date: Date) => `${monthNames[date.getMonth()]} ${date.getFullYear()}`,
    winRatePercent: (share: number) => `${percent(share)} win rate`,
    noRoundsInBucket: 'No rounds',
    finishesFor: 'Finishes for',
    finishesAgainst: 'Finishes against',
    finishCount,
    noFinishes: 'No finishes recorded in this period.',
    byTechnique: 'By technique',
    byCategory: 'By category',
    byPosition: 'By position',
    positionsRecorded: (recorded: number, total: number) =>
      `${numberFormat.format(recorded)} of ${total === 1 ? '1 finish has' : `${numberFormat.format(total)} finishes have`} a position`,
    noRounds: 'Log a session with sparring rounds to see your record for this period.',
    noRoundsFiltered: 'No sparring rounds match this filter in this period.',
    competitions: 'Competitions',
    noCompetitions: 'Add a competition with its fights to see your record for this period.',
    noCompetitionsFiltered: 'No competitions match this filter in this period.',
    noFights: 'No fights recorded in this period.',
    winsByMethod: 'Wins by method',
    lossesByMethod: 'Losses by method',
    noWins: 'No wins in this period.',
    noLosses: 'No losses in this period.',
    timeline: 'Timeline',
    showAllCompetitions: (count: number) => `Show all ${numberFormat.format(count)} competitions`,
    showLatestCompetitions: (count: number) => `Show only the latest ${count}`,
    fights: 'Fights',
    fightCount: (count: number) => (count === 1 ? '1 fight' : `${numberFormat.format(count)} fights`),
    insightsTitle: 'Insights',
    strengths: 'Strengths',
    weaknesses: 'Weaknesses',
    trend: 'Trend',
    info: 'Info',
    nothingStandsOut: 'Nothing stands out in the selected period.',
    fromRequired: 'Choose a start date.',
    toRequired: 'Choose an end date.',
    toBeforeFrom: 'End date can\'t be before the start date.',
    dateOutOfRange: (lastYear: number) => `Choose a date from 1 Jan 2000 to 31 Dec ${lastYear}.`,
    // One sentence per insight rule code, built from its params
    insights: {
      DominantFinisherTechnique: (p: FinishGroupDto, side: InsightSide) =>
        `${p.name} makes up ${percent(p.share)} of your ${sideName(side)} finishes (${finishCount(p.count)}).`,
      DominantFinisherCategory: (p: FinishGroupDto, side: InsightSide) =>
        `${p.name} is your main finishing category, with ${percent(p.share)} of your ${sideName(side)} finishes (${finishCount(p.count)}).`,
      RecurringLossTechnique: (p: FinishGroupDto, side: InsightSide) =>
        `${p.name} makes up ${percent(p.share)} of the finishes against you in ${sideName(side)} (${finishCount(p.count)}).`,
      RecurringLossCategory: (p: FinishGroupDto, side: InsightSide) =>
        `${p.name} is the category you lose to most, with ${percent(p.share)} of the finishes against you in ${sideName(side)} (${finishCount(p.count)}).`,
      // Positions are recorded for sparring rounds only
      StrongPosition: (p: FinishGroupDto) =>
        `${p.name} is your strongest position, with ${percent(p.share)} of your sparring finishes that have a recorded position (${finishCount(p.count)}).`,
      VulnerablePosition: (p: FinishGroupDto) =>
        `${percent(p.share)} of the finishes against you in sparring that have a recorded position come from ${p.name} (${finishCount(p.count)}).`,
      ImprovingWinRate: (p: WinRateChangeDto, side: InsightSide, days: number) =>
        `Your ${sideName(side)} win rate is up ${Math.abs(points(p.delta)).toFixed(1)} points compared with the previous ${numberFormat.format(days)} days (from ${percent(p.previousWinRate)} to ${percent(p.winRate)}).`,
      DecliningWinRate: (p: WinRateChangeDto, side: InsightSide, days: number) =>
        `Your ${sideName(side)} win rate is down ${Math.abs(points(p.delta)).toFixed(1)} points compared with the previous ${numberFormat.format(days)} days (from ${percent(p.previousWinRate)} to ${percent(p.winRate)}).`,
      CompetitionVsTrainingGap: (p: WinRateGapDto) =>
        `Your competition win rate (${percent(p.competitionWinRate)}) is ${Math.abs(points(p.delta)).toFixed(1)} points ${p.delta < 0 ? 'lower' : 'higher'} than your sparring win rate (${percent(p.trainingWinRate)}).`,
      notEnoughRounds: (minSamples: number, samples: number) =>
        `Sparring insights need at least ${minSamples === 1 ? '1 round' : `${numberFormat.format(minSamples)} rounds`} in the selected period. You have ${numberFormat.format(samples)}.`,
      notEnoughFights: (minSamples: number, samples: number) =>
        `Competition insights need at least ${minSamples === 1 ? '1 fight' : `${numberFormat.format(minSamples)} fights`} in the selected period. You have ${numberFormat.format(samples)}. Add fights or choose a longer period.`,
    },
  },
}

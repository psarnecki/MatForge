// Hand-written copies of the backend DTOs

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
}

export interface ProfileDto {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  clubs: ClubDto[]
  belts: ProfileBeltDto[]
}

export interface ClubDto {
  id: number
  name: string
}

export interface ProfileBeltDto {
  disciplineId: number
  beltId: number
  degree: number
}

export interface UpdateProfileRequest {
  firstName: string
  lastName: string | null
}

export interface ClubRequest {
  name: string
}

export interface BeltRequest {
  disciplineId: number
  beltId: number
  degree: number
}

export interface UpdateBeltsRequest {
  belts: BeltRequest[]
}

export type SessionKind = 'Grappling' | 'Other'

export type RoundResult = 'Win' | 'Loss' | 'Draw'

export interface RoundDto {
  result: RoundResult
  techniqueId: number | null
  positionId: number | null
  notes: string | null
}

export interface SessionDto {
  id: number
  kind: SessionKind
  date: string
  durationMinutes: number
  feeling: number
  notes: string | null
  disciplineId: number | null
  formatId: number | null
  characterId: number | null
  clubId: number | null
  activityTypeId: number | null
  rounds: RoundDto[]
}

export interface SessionSummaryDto {
  id: number
  kind: SessionKind
  date: string
  durationMinutes: number
  feeling: number
  disciplineId: number | null
  formatId: number | null
  characterId: number | null
  clubId: number | null
  activityTypeId: number | null
  roundsCount: number
  wins: number
  losses: number
  draws: number
}

export interface RoundRequest {
  result: RoundResult
  techniqueId: number | null
  positionId: number | null
  notes: string | null
}

export interface SessionRequest {
  kind: SessionKind
  date: string | null
  durationMinutes: number
  feeling: number
  notes: string | null
  disciplineId: number | null
  formatId: number | null
  characterId: number | null
  clubId: number | null
  activityTypeId: number | null
  rounds: RoundRequest[]
}

export type FightResult = 'Win' | 'Loss' | 'Draw'

export type FightMethod = 'Submission' | 'Throw' | 'Pin' | 'Points' | 'Decision' | 'Disqualification' | 'Walkover'

export interface FightDto {
  opponentName: string | null
  result: FightResult
  method: FightMethod | null
  techniqueId: number | null
  durationSeconds: number | null
  notes: string | null
}

export interface CompetitionDto {
  id: number
  name: string
  date: string
  location: string | null
  disciplineId: number
  formatId: number
  ageCategory: string | null
  skillLevel: string | null
  weightCategory: string | null
  place: number | null
  resultNote: string | null
  notes: string | null
  fights: FightDto[]
}

export interface CompetitionSummaryDto {
  id: number
  name: string
  date: string
  location: string | null
  disciplineId: number
  formatId: number
  ageCategory: string | null
  skillLevel: string | null
  weightCategory: string | null
  place: number | null
  resultNote: string | null
  fightsCount: number
  wins: number
  losses: number
  draws: number
}

export interface FightRequest {
  opponentName: string | null
  result: FightResult | null
  method: FightMethod | null
  techniqueId: number | null
  durationSeconds: number | null
  notes: string | null
}

export interface CompetitionRequest {
  name: string
  date: string | null
  location: string | null
  disciplineId: number | null
  formatId: number | null
  ageCategory: string | null
  skillLevel: string | null
  weightCategory: string | null
  place: number | null
  resultNote: string | null
  notes: string | null
  fights: FightRequest[]
}

export type GoalType = 'TrainingCount' | 'SparringRoundCount' | 'CompetitionPrep' | 'Manual'

export type GoalState = 'InProgress' | 'Achieved' | 'Expired'

export interface GoalDto {
  id: number
  type: GoalType
  title: string
  description: string | null
  startDate: string | null
  endDate: string | null
  targetValue: number | null
  competitionId: number | null
  manualProgressPercent: number | null
  isArchived: boolean
  currentValue: number | null
  // A share from 0 to 1, null for a competition prep goal without a target
  progress: number | null
  state: GoalState
  daysRemaining: number | null
}

export interface GoalRequest {
  type: GoalType
  title: string
  description: string | null
  startDate: string | null
  endDate: string | null
  targetValue: number | null
  competitionId: number | null
  manualProgressPercent: number | null
  isArchived: boolean
}

export type MaterialSource = 'YouTube' | 'Instagram' | 'TikTok' | 'Facebook' | 'Other'

export type MaterialStatus = 'Saved' | 'Watched' | 'Practiced' | 'Mastered'

export interface MaterialDto {
  id: number
  title: string
  url: string
  // Detected by the server from the URL host
  source: MaterialSource
  categoryId: number | null
  status: MaterialStatus
  notes: string | null
}

export interface MaterialRequest {
  title: string
  url: string
  categoryId: number | null
  status: MaterialStatus
  notes: string | null
}

// At least one of the three values is set
export interface MeasurementDto {
  id: number
  date: string
  weightKg: number | null
  heightCm: number | null
  bodyFatPercent: number | null
}

export interface MeasurementRequest {
  date: string | null
  weightKg: number | null
  heightCm: number | null
  bodyFatPercent: number | null
}

export interface LookupsDto {
  disciplines: DisciplineDto[]
  characters: TrainingCharacterDto[]
  activityTypes: LookupItemDto[]
  techniqueCategories: TechniqueCategoryDto[]
  techniques: TechniqueDto[]
  positions: PositionDto[]
  materialCategories: LookupItemDto[]
}

export interface LookupItemDto {
  id: number
  code: string
  name: string
}

export interface DisciplineDto {
  id: number
  code: string
  name: string
  formats: LookupItemDto[]
  belts: BeltDto[]
}

export interface BeltDto {
  id: number
  code: string
  name: string
  rank: number
  minDegree: number
  maxDegree: number
}

export interface TrainingCharacterDto {
  id: number
  code: string
  name: string
  allowsRounds: boolean
}

export interface TechniqueCategoryDto {
  id: number
  code: string
  name: string
  disciplineIds: number[]
}

export interface TechniqueDto {
  id: number
  code: string
  name: string
  categoryId: number
}

export interface PositionDto {
  id: number
  code: string
  name: string
  disciplineIds: number[]
}

// Analytics (shares and rates are fractions from 0 to 1)

export interface PeriodDto {
  from: string
  to: string
  days: number
}

export interface SessionTotalsDto {
  count: number
  totalMinutes: number
  avgFeeling: number | null
}

export interface SectionDto {
  kind: SessionKind
  count: number
  minutes: number
}

export interface SessionGroupDto {
  id: number
  name: string
  count: number
  minutes: number
  share: number
}

export interface FormatGroupDto {
  id: number
  name: string
  disciplineId: number
  count: number
  minutes: number
  share: number
}

export interface ClubGroupDto {
  id: number | null
  name: string | null
  count: number
  minutes: number
  share: number
}

export interface WeekDto {
  weekStart: string
  count: number
  minutes: number
}

export interface OverviewDto {
  period: PeriodDto
  sessions: SessionTotalsDto
  bySection: SectionDto[]
  byDiscipline: SessionGroupDto[]
  byFormat: FormatGroupDto[]
  byClub: ClubGroupDto[]
  byCharacter: SessionGroupDto[]
  weekly: WeekDto[]
  avgSessionsPerWeek: number
  activeWeeksShare: number
}

export interface RoundTotalsDto {
  rounds: number
  wins: number
  losses: number
  draws: number
  winRate: number | null
  balance: number
}

export interface FinishGroupDto {
  id: number
  name: string
  count: number
  share: number
}

// Only finishes with a recorded position
export interface PositionFinishesDto {
  recorded: number
  items: FinishGroupDto[]
}

export interface FinishesDto {
  total: number
  byTechnique: FinishGroupDto[]
  byCategory: FinishGroupDto[]
  byPosition: PositionFinishesDto
}

export type TrendBucket = 'Week' | 'Month'

// Win rate is null for a bucket without rounds
export interface TrendPointDto {
  start: string
  rounds: number
  wins: number
  losses: number
  draws: number
  winRate: number | null
}

export interface PreviousPeriodDto {
  rounds: number
  winRate: number | null
}

export interface TrendDto {
  bucket: TrendBucket
  points: TrendPointDto[]
  previous: PreviousPeriodDto
  winRateDelta: number | null
}

export interface SparringDto {
  totals: RoundTotalsDto
  finishesFor: FinishesDto
  finishesAgainst: FinishesDto
  trend: TrendDto
}

export interface FightTotalsDto {
  competitions: number
  fights: number
  wins: number
  losses: number
  draws: number
  winRate: number | null
  gold: number
  silver: number
  bronze: number
}

export interface MethodGroupDto {
  method: FightMethod
  count: number
  share: number
}

export interface MethodsDto {
  wins: MethodGroupDto[]
  losses: MethodGroupDto[]
}

export interface FightFinishesDto {
  total: number
  byTechnique: FinishGroupDto[]
  byCategory: FinishGroupDto[]
}

export interface TimelineItemDto {
  competitionId: number
  date: string
  name: string
  place: number | null
  fights: number
  wins: number
  losses: number
}

export interface PreviousFightsDto {
  fights: number
  winRate: number | null
}

export interface CompetitionAnalyticsDto {
  totals: FightTotalsDto
  methods: MethodsDto
  finishesFor: FightFinishesDto
  finishesAgainst: FightFinishesDto
  timeline: TimelineItemDto[]
  previous: PreviousFightsDto
  winRateDelta: number | null
}

export type InsightType = 'Strength' | 'Weakness' | 'Trend' | 'Info'

export type InsightStatus = 'Ok' | 'InsufficientData'

export type FinishInsightRule =
  | 'DominantFinisherTechnique'
  | 'DominantFinisherCategory'
  | 'RecurringLossTechnique'
  | 'RecurringLossCategory'
  | 'StrongPosition'
  | 'VulnerablePosition'

export interface FinishInsightDto {
  rule: FinishInsightRule
  type: InsightType
  params: FinishGroupDto
}

export interface WinRateChangeDto {
  winRate: number
  previousWinRate: number
  delta: number
}

export interface WinRateChangeInsightDto {
  rule: 'ImprovingWinRate' | 'DecliningWinRate'
  type: InsightType
  params: WinRateChangeDto
}

// Delta is the competition win rate minus the training win rate
export interface WinRateGapDto {
  trainingWinRate: number
  competitionWinRate: number
  delta: number
}

export interface WinRateGapInsightDto {
  rule: 'CompetitionVsTrainingGap'
  type: InsightType
  params: WinRateGapDto
}

// The params shape depends on the rule code
export type InsightDto = FinishInsightDto | WinRateChangeInsightDto | WinRateGapInsightDto

// Samples are the rounds or fights in the period and items are empty when there are too few samples
export interface SideInsightsDto {
  status: InsightStatus
  samples: number
  minSamples: number
  items: InsightDto[]
}

export interface InsightsDto {
  training: SideInsightsDto
  competition: SideInsightsDto
  comparison: InsightDto[]
}

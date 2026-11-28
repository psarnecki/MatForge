import { texts } from '../../texts.ts'
import type { InsightDto, InsightsDto } from '../../types.ts'

// The response sections, the comparison requiring both sides
export type InsightSection = 'training' | 'competition' | 'comparison'

export interface InsightLine {
  key: string
  text: string
}

export interface MissingSide {
  side: 'training' | 'competition'
  text: string
}

export interface InsightGroups {
  missing: MissingSide[]
  // False when both sides have too few samples, so there is nothing to list
  anyOk: boolean
  strengths: InsightLine[]
  weaknesses: InsightLine[]
  trends: InsightLine[]
  info: InsightLine[]
}

// Days is the length of the period, which is also the length of the previous period
export function insightSentence(item: InsightDto, section: InsightSection, days: number): string {
  const side = section === 'competition' ? 'competition' : 'training'
  const sentences = texts.dashboard.insights
  switch (item.rule) {
    case 'DominantFinisherTechnique':
      return sentences.DominantFinisherTechnique(item.params, side)
    case 'DominantFinisherCategory':
      return sentences.DominantFinisherCategory(item.params, side)
    case 'RecurringLossTechnique':
      return sentences.RecurringLossTechnique(item.params, side)
    case 'RecurringLossCategory':
      return sentences.RecurringLossCategory(item.params, side)
    case 'StrongPosition':
      return sentences.StrongPosition(item.params)
    case 'VulnerablePosition':
      return sentences.VulnerablePosition(item.params)
    case 'ImprovingWinRate':
      return sentences.ImprovingWinRate(item.params, side, days)
    case 'DecliningWinRate':
      return sentences.DecliningWinRate(item.params, side, days)
    case 'CompetitionVsTrainingGap':
      return sentences.CompetitionVsTrainingGap(item.params)
  }
}

// Groups by type, with training before competition and each group in response order
export function groupInsights(insights: InsightsDto, days: number): InsightGroups {
  const groups: InsightGroups = {
    missing: [],
    anyOk: insights.training.status === 'Ok' || insights.competition.status === 'Ok',
    strengths: [],
    weaknesses: [],
    trends: [],
    info: [],
  }
  if (insights.training.status === 'InsufficientData') {
    groups.missing.push({
      side: 'training',
      text: texts.dashboard.insights.notEnoughRounds(insights.training.minSamples, insights.training.samples),
    })
  }
  if (insights.competition.status === 'InsufficientData') {
    groups.missing.push({
      side: 'competition',
      text: texts.dashboard.insights.notEnoughFights(insights.competition.minSamples, insights.competition.samples),
    })
  }

  const sections: [InsightSection, InsightDto[]][] = [
    ['training', insights.training.items],
    ['competition', insights.competition.items],
    ['comparison', insights.comparison],
  ]
  const lists = { Strength: groups.strengths, Weakness: groups.weaknesses, Trend: groups.trends, Info: groups.info }
  for (const [section, items] of sections) {
    items.forEach((item, index) => {
      lists[item.type].push({ key: `${section}-${index}`, text: insightSentence(item, section, days) })
    })
  }
  return groups
}

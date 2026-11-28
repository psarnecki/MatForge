import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { FinishGroupDto, FinishInsightRule, InsightDto, InsightsDto, SideInsightsDto } from '../../types.ts'
import { groupInsights, insightSentence } from './insights.ts'

const rnc: FinishGroupDto = { id: 1, name: 'Rear Naked Choke', count: 50, share: 0.4854 }
const choke: FinishGroupDto = { id: 1, name: 'Choke', count: 65, share: 0.6311 }
const heelHook: FinishGroupDto = { id: 26, name: 'Inside Heel Hook', count: 2, share: 0.6667 }
const legLock: FinishGroupDto = { id: 4, name: 'Leg Lock', count: 3, share: 1 }

const finish = (rule: FinishInsightRule, params: FinishGroupDto): InsightDto => ({
  rule,
  type: rule.startsWith('Dominant') || rule === 'StrongPosition' ? 'Strength' : 'Weakness',
  params,
})
const improving: InsightDto = { rule: 'ImprovingWinRate', type: 'Trend', params: { winRate: 0.6538, previousWinRate: 0.4205, delta: 0.2334 } }
const declining: InsightDto = { rule: 'DecliningWinRate', type: 'Trend', params: { winRate: 0.375, previousWinRate: 0.8333, delta: -0.4583 } }
const gap = (trainingWinRate: number, competitionWinRate: number, delta: number): InsightDto => ({
  rule: 'CompetitionVsTrainingGap',
  type: 'Info',
  params: { trainingWinRate, competitionWinRate, delta },
})

describe('insightSentence', () => {
  test('dominant finisher technique names the side', () => {
    assert.equal(
      insightSentence(finish('DominantFinisherTechnique', rnc), 'training', 90),
      'Rear Naked Choke makes up 48.5% of your sparring finishes (50 finishes).',
    )
    assert.equal(
      insightSentence(finish('DominantFinisherTechnique', { ...rnc, count: 2, share: 0.6667 }), 'competition', 90),
      'Rear Naked Choke makes up 66.7% of your competition finishes (2 finishes).',
    )
  })

  test('dominant finisher category names the side', () => {
    assert.equal(
      insightSentence(finish('DominantFinisherCategory', choke), 'training', 90),
      'Choke is your main finishing category, with 63.1% of your sparring finishes (65 finishes).',
    )
    assert.equal(
      insightSentence(finish('DominantFinisherCategory', { ...choke, count: 1, share: 0.5 }), 'competition', 90),
      'Choke is your main finishing category, with 50.0% of your competition finishes (1 finish).',
    )
  })

  test('recurring loss technique names the side', () => {
    assert.equal(
      insightSentence(finish('RecurringLossTechnique', { ...heelHook, count: 19, share: 0.4318 }), 'training', 90),
      'Inside Heel Hook makes up 43.2% of the finishes against you in sparring (19 finishes).',
    )
    assert.equal(
      insightSentence(finish('RecurringLossTechnique', heelHook), 'competition', 90),
      'Inside Heel Hook makes up 66.7% of the finishes against you in competition (2 finishes).',
    )
  })

  test('recurring loss category names the side', () => {
    assert.equal(
      insightSentence(finish('RecurringLossCategory', { ...legLock, count: 25, share: 0.5682 }), 'training', 90),
      'Leg Lock is the category you lose to most, with 56.8% of the finishes against you in sparring (25 finishes).',
    )
    assert.equal(
      insightSentence(finish('RecurringLossCategory', legLock), 'competition', 90),
      'Leg Lock is the category you lose to most, with 100% of the finishes against you in competition (3 finishes).',
    )
  })

  test('position rules run on sparring only', () => {
    assert.equal(
      insightSentence(finish('StrongPosition', { id: 15, name: 'Back Control', count: 52, share: 0.6341 }), 'training', 90),
      'Back Control is your strongest position, with 63.4% of your sparring finishes that have a recorded position (52 finishes).',
    )
    assert.equal(
      insightSentence(finish('VulnerablePosition', { id: 19, name: 'Saddle / Cross Ashi', count: 21, share: 0.6774 }), 'training', 90),
      '67.7% of the finishes against you in sparring that have a recorded position come from Saddle / Cross Ashi (21 finishes).',
    )
  })

  test('improving win rate names the side and the previous period', () => {
    assert.equal(
      insightSentence(improving, 'training', 90),
      'Your sparring win rate is up 23.3 points compared with the previous 90 days (from 42.1% to 65.4%).',
    )
    assert.equal(
      insightSentence({ ...improving, params: { winRate: 0.6, previousWinRate: 0.4, delta: 0.2 } }, 'competition', 365),
      'Your competition win rate is up 20.0 points compared with the previous 365 days (from 40.0% to 60.0%).',
    )
  })

  test('declining win rate names the side and the previous period', () => {
    assert.equal(
      insightSentence(declining, 'competition', 90),
      'Your competition win rate is down 45.8 points compared with the previous 90 days (from 83.3% to 37.5%).',
    )
    assert.equal(
      insightSentence({ ...declining, params: { winRate: 0.45, previousWinRate: 0.6, delta: -0.15 } }, 'training', 1095),
      'Your sparring win rate is down 15.0 points compared with the previous 1,095 days (from 60.0% to 45.0%).',
    )
  })

  test('the gap says whether competition is lower or higher', () => {
    assert.equal(
      insightSentence(gap(0.6538, 0.375, -0.2788), 'comparison', 90),
      'Your competition win rate (37.5%) is 27.9 points lower than your sparring win rate (65.4%).',
    )
    assert.equal(
      insightSentence(gap(0.4, 0.75, 0.35), 'comparison', 90),
      'Your competition win rate (75.0%) is 35.0 points higher than your sparring win rate (40.0%).',
    )
  })
})

const side = (status: 'Ok' | 'InsufficientData', samples: number, minSamples: number, items: InsightDto[] = []): SideInsightsDto => ({
  status,
  samples,
  minSamples,
  items,
})

describe('groupInsights', () => {
  test('both sides with too few samples give only the missing lines', () => {
    const groups = groupInsights({ training: side('InsufficientData', 6, 10), competition: side('InsufficientData', 3, 5), comparison: [] }, 30)
    assert.deepEqual(groups, {
      missing: [
        { side: 'training', text: 'Sparring insights need at least 10 rounds in the selected period. You have 6.' },
        {
          side: 'competition',
          text: 'Competition insights need at least 5 fights in the selected period. You have 3. Add fights or choose a longer period.',
        },
      ],
      anyOk: false,
      strengths: [],
      weaknesses: [],
      trends: [],
      info: [],
    })
  })

  test('a minimum of one uses the singular', () => {
    const groups = groupInsights({ training: side('InsufficientData', 0, 1), competition: side('InsufficientData', 0, 1), comparison: [] }, 30)
    assert.deepEqual(
      groups.missing.map((line) => line.text),
      [
        'Sparring insights need at least 1 round in the selected period. You have 0.',
        'Competition insights need at least 1 fight in the selected period. You have 0. Add fights or choose a longer period.',
      ],
    )
  })

  test('a side that is Ok without items adds nothing', () => {
    const groups = groupInsights({ training: side('Ok', 40, 10), competition: side('InsufficientData', 3, 5), comparison: [] }, 30)
    assert.equal(groups.anyOk, true)
    assert.deepEqual(groups.missing.map((line) => line.side), ['competition'])
    assert.deepEqual([groups.strengths, groups.weaknesses, groups.trends, groups.info], [[], [], [], []])
  })

  test('without the comparison item there is no info line', () => {
    const groups = groupInsights(
      { training: side('Ok', 208, 10, [improving]), competition: side('Ok', 8, 5, [declining]), comparison: [] },
      90,
    )
    assert.deepEqual(groups.info, [])
    assert.equal(groups.trends.length, 2)
  })

  test('groups by type with training first, then competition, then the comparison', () => {
    const insights: InsightsDto = {
      training: side('Ok', 208, 10, [
        finish('DominantFinisherTechnique', rnc),
        finish('DominantFinisherCategory', choke),
        finish('RecurringLossTechnique', heelHook),
        finish('StrongPosition', { id: 15, name: 'Back Control', count: 52, share: 0.6341 }),
        improving,
      ]),
      competition: side('Ok', 8, 5, [finish('DominantFinisherTechnique', rnc), finish('RecurringLossCategory', legLock), declining]),
      comparison: [gap(0.6538, 0.375, -0.2788)],
    }
    const groups = groupInsights(insights, 90)
    assert.deepEqual(groups.missing, [])
    assert.deepEqual(
      groups.strengths.map((line) => line.key),
      ['training-0', 'training-1', 'training-3', 'competition-0'],
    )
    assert.deepEqual(
      groups.weaknesses.map((line) => line.key),
      ['training-2', 'competition-1'],
    )
    assert.deepEqual(
      groups.trends.map((line) => line.key),
      ['training-4', 'competition-2'],
    )
    assert.deepEqual(groups.info, [
      { key: 'comparison-0', text: 'Your competition win rate (37.5%) is 27.9 points lower than your sparring win rate (65.4%).' },
    ])
    assert.match(groups.strengths[3].text, /of your competition finishes/)
  })
})

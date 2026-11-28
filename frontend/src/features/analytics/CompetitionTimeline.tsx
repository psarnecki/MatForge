import { Link } from 'react-router'
import { PlaceText } from '../../components/PlaceText'
import { parseIsoDate } from '../../lib/dates'
import { texts } from '../../texts'
import type { TimelineItemDto } from '../../types'
import { timelineDraws } from './competitionData'

// Table on larger screens and stacked rows on phone, oldest first as returned
export function CompetitionTimeline({ timeline }: { timeline: TimelineItemDto[] }) {
  const date = (iso: string) => texts.competitions.shortDate(parseIsoDate(iso)!)
  const record = (item: TimelineItemDto) =>
    item.fights > 0 && (
      <span
        className="analytics-timeline-record"
        aria-label={texts.competitions.recordLabel(item.wins, item.losses, timelineDraws(item))}
      >
        {texts.competitions.recordText(item.wins, item.losses, timelineDraws(item))}
      </span>
    )

  return (
    <>
      <table className="analytics-timeline">
        <thead>
          <tr>
            <th scope="col">{texts.competitions.competition}</th>
            <th scope="col">{texts.competitions.date}</th>
            <th scope="col">{texts.competitions.place}</th>
            <th scope="col">{texts.dashboard.fights}</th>
            <th scope="col">{texts.competitions.record}</th>
          </tr>
        </thead>
        <tbody>
          {timeline.map((item) => (
            <tr key={item.competitionId}>
              <td>
                <Link to={`/competitions/${item.competitionId}`} className="analytics-timeline-name">
                  {item.name}
                </Link>
              </td>
              <td className="analytics-timeline-date">{date(item.date)}</td>
              <td>
                <PlaceText place={item.place} />
              </td>
              <td>{texts.dashboard.number(item.fights)}</td>
              <td>{record(item)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="analytics-timeline-list">
        {timeline.map((item) => (
          <li key={item.competitionId}>
            <Link to={`/competitions/${item.competitionId}`} className="analytics-timeline-item">
              <span>
                <strong>{item.name}</strong>
                <span className="analytics-timeline-meta">{`${date(item.date)}, ${texts.dashboard.fightCount(item.fights)}`}</span>
              </span>
              <span className="analytics-timeline-result">
                <PlaceText place={item.place} />
                {record(item)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
